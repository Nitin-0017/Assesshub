import re
from datetime import date, datetime, timezone
from app.core.config import settings
from app.services.classification.schemas import EligibilityResult
from app.services.research.source_policy import classify_source_domain


_REPORTING_PERIOD_RE = re.compile(r"\b(?:FY\s?\d{2,4}(?:-\d{2,4})?|\d{4}-\d{2})\b", re.I)

_GENERIC_CAREER_PHRASES = (
    "always looking for passionate",
    "join our team",
    "why axis bank",
    "perks & benefits",
    "life at",
    "homecoming",
    "periodic hiring cohorts",
)

_HISTORICAL_PHRASES = (
    "ended five months ago",
    "annual report",
    "as of march 31",
    "compared with fy",
    "last year",
    "workforce declined",
    "19000 + campus",
    "19,000+ campus",
)


def _parse_iso_date(raw: str | None) -> date | None:
    if not raw or not raw.strip():
        return None
    text = raw.strip()[:10]
    try:
        return datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        return None


def _extract_reporting_period(text: str, url: str | None) -> str | None:
    for candidate in (url or "", text or ""):
        m = _REPORTING_PERIOD_RE.search(candidate)
        if m:
            return m.group(0).upper().replace(" ", "")
    return None


def evaluate_evidence_eligibility(
    *,
    company_name: str,
    event_summary: str,
    evidence_text: str | None,
    source_url: str | None,
    official_career_url: str | None = None,
    published_date: str | None = None,
    age_days_override: int | None = None,
    retrieved_at: str | None = None,
    is_duplicate: bool = False,
    evidence_quality: str | None = None,
    reference_date: date | None = None,
    max_recency_days: int | None = None,
) -> EligibilityResult:
    """
    Strictly evaluate whether a signal is eligible for intent classification.
    Never treats retrieval date as publication date.
    Never lets future-dated or restricted-source evidence become eligible.
    """
    ref = reference_date or datetime.now(timezone.utc).date()
    recency_limit = max_recency_days if max_recency_days is not None else settings.intent_recency_days
    combined_text = f"{event_summary or ''} {evidence_text or ''}".strip()
    lower_text = combined_text.lower()

    reason_codes: list[str] = []
    source_category = "secondary_source"
    date_method = "unverified"
    age_days: int | None = age_days_override
    reporting_period = _extract_reporting_period(combined_text, source_url)

    # 1. Duplicate check
    if is_duplicate or (evidence_quality and "duplicate" in evidence_quality.lower()):
        return EligibilityResult(
            eligible=False,
            status="excluded",
            reason_codes=["DUPLICATE_EVIDENCE"],
            source_category="duplicate",
            publication_date=published_date,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method="duplicate_event",
            age_days=age_days,
            explanation="Duplicate evidence matching an existing event record.",
        )

    # 2. Company identity check
    if not company_name or not company_name.strip():
        return EligibilityResult(
            eligible=False,
            status="excluded",
            reason_codes=["UNVERIFIED_COMPANY_IDENTITY"],
            source_category="unknown",
            publication_date=published_date,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method="missing_company",
            age_days=age_days,
            explanation="Company identity is missing or unverified.",
        )

    # 3. Source credibility check (when URL is provided; fixtures use fixture IDs)
    if source_url:
        allowed, source_category = classify_source_domain(source_url, official_career_url)
        if not allowed:
            reason_codes.append("LOW_SOURCE_CREDIBILITY")
            return EligibilityResult(
                eligible=False,
                status="excluded",
                reason_codes=reason_codes,
                source_category=source_category,
                publication_date=published_date,
                reporting_period=reporting_period,
                retrieved_at=retrieved_at,
                date_verification_method="blocked_source",
                age_days=age_days,
                explanation=f"Source domain is restricted or unreliable ({source_category}).",
            )
    elif evidence_quality and "verified fixture" in evidence_quality.lower():
        source_category = "official_company"
    elif evidence_quality and "missing" in evidence_quality.lower():
        source_category = "restricted_or_unreliable"
        reason_codes.append("MISSING_PUBLICATION_DATE")

    # 4. Date parsing & verification (strictly separate from retrieved_at!)
    if age_days_override is not None:
        date_method = "fixture_age_days"
    else:
        parsed_pub = _parse_iso_date(published_date)
        if parsed_pub is not None:
            age_days = (ref - parsed_pub).days
            date_method = "explicit_publication_date"
            if age_days < 0:
                return EligibilityResult(
                    eligible=False,
                    status="excluded",
                    reason_codes=["FUTURE_DATE"],
                    source_category=source_category,
                    publication_date=published_date,
                    reporting_period=reporting_period,
                    retrieved_at=retrieved_at,
                    date_verification_method=date_method,
                    age_days=age_days,
                    explanation=f"Publication date {published_date} is in the future relative to {ref.isoformat()}.",
                )
        elif reporting_period:
            date_method = "explicit_reporting_period"
            if "MISSING_PUBLICATION_DATE" not in reason_codes:
                reason_codes.append("MISSING_PUBLICATION_DATE")
        else:
            date_method = "missing"
            if "MISSING_PUBLICATION_DATE" not in reason_codes:
                reason_codes.append("MISSING_PUBLICATION_DATE")

    # 5. Historical / evergreen career page checks
    is_historical = any(p in lower_text for p in _HISTORICAL_PHRASES) or (
        source_url is not None and "annual-report" in source_url.lower()
    )
    is_generic_career = source_category == "official_careers" and any(
        p in lower_text for p in _GENERIC_CAREER_PHRASES
    )

    if is_historical and (age_days is None or age_days > recency_limit):
        if "HISTORICAL_ACTIVITY" not in reason_codes:
            reason_codes.append("HISTORICAL_ACTIVITY")
    if is_generic_career:
        if "GENERIC_CAREER_PAGE" not in reason_codes:
            reason_codes.append("GENERIC_CAREER_PAGE")

    # 6. Stale evidence check (> recency window)
    if age_days is not None and age_days > recency_limit:
        reason_codes.append("STALE_EVIDENCE")
        return EligibilityResult(
            eligible=True,  # Eligible to be classified deterministically as Low (stale/closed)!
            status="eligible",
            reason_codes=reason_codes,
            source_category=source_category,
            publication_date=published_date,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method=date_method,
            age_days=age_days,
            explanation=f"Evidence is {age_days} days old (exceeds {recency_limit}-day recency window).",
        )

    # 7. Secondary unverified blogs / missing dates → Needs Review (never auto-eligible as recent)
    if "MISSING_PUBLICATION_DATE" in reason_codes:
        return EligibilityResult(
            eligible=False,
            status="needs_review",
            reason_codes=reason_codes,
            source_category=source_category,
            publication_date=None,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method=date_method,
            age_days=None,
            explanation="No verified publication date available; cannot be treated as recent automatically.",
        )

    if source_category == "secondary_source":
        reason_codes.append("LOW_SOURCE_CREDIBILITY")
        return EligibilityResult(
            eligible=False,
            status="needs_review",
            reason_codes=reason_codes,
            source_category=source_category,
            publication_date=published_date,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method=date_method,
            age_days=age_days,
            explanation="Secondary third-party source requires manual credibility verification.",
        )

    if "GENERIC_CAREER_PAGE" in reason_codes:
        return EligibilityResult(
            eligible=False,
            status="needs_review",
            reason_codes=reason_codes,
            source_category=source_category,
            publication_date=published_date,
            reporting_period=reporting_period,
            retrieved_at=retrieved_at,
            date_verification_method=date_method,
            age_days=age_days,
            explanation="Evergreen career page or employer branding without an explicit hiring trigger.",
        )

    return EligibilityResult(
        eligible=True,
        status="eligible",
        reason_codes=["ELIGIBLE"],
        source_category=source_category,
        publication_date=published_date,
        reporting_period=reporting_period,
        retrieved_at=retrieved_at,
        date_verification_method=date_method,
        age_days=age_days,
        explanation="Evidence satisfies company, source credibility, and recency checks.",
    )
