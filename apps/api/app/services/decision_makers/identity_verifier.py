from app.services.decision_makers.schemas import VerificationStatus


_HISTORICAL_KEYWORDS = (
    "former ",
    "previously served",
    "ex-",
    "stepped down",
    "retired",
    "outgoing ",
    "succeeded by",
    "replaced by",
    "demitted office",
)


def verify_decision_maker_identity(
    *,
    full_name: str,
    current_title: str | None,
    company_name: str,
    expected_company: str,
    source_category: str,
    evidence_excerpt: str,
    source_title: str = "",
    source_text: str = "",
    is_historical_role: bool = False,
) -> tuple[VerificationStatus, float | None]:
    """
    Deterministic identity verification based on source credibility and explicit text match.
    Never treats a bare search snippet, low-tier aggregator, or historical role as a Verified
    current decision-maker.

    Allows matching the expected bank name in the article's verified title/body when the
    short verbatim excerpt uses an anaphoric reference (e.g. "the private sector lender"),
    while still requiring the person's name to appear in the verbatim excerpt.
    """
    lower_excerpt = (evidence_excerpt or "").lower()
    lower_title = (source_title or "").lower()
    lower_text = (source_text or "").lower()
    expected_short = (
        expected_company.lower()
        .replace(" small finance bank", "")
        .replace(" bank", "")
        .strip()
    )

    if is_historical_role or any(k in lower_excerpt for k in _HISTORICAL_KEYWORDS):
        return "Historical Role", None

    # The extracted candidate must claim the expected company, and the source must confirm it.
    candidate_company_ok = expected_short in (company_name or "").lower()
    source_company_ok = (
        expected_short in lower_excerpt
        or expected_short in lower_title
        or (expected_short in lower_text and bool(lower_excerpt))
    )
    name_parts = [p for p in full_name.lower().split() if len(p) >= 2]
    name_match = bool(name_parts) and name_parts[-1] in lower_excerpt

    if not candidate_company_ok or not source_company_ok or not name_match or not current_title:
        return "Unverified", None

    if source_category in ("official_company", "official_publication", "official_careers"):
        return "Verified", 0.9

    if source_category in ("reputable_news", "public_procurement"):
        return "Partially Verified", 0.75

    return "Unverified", None
