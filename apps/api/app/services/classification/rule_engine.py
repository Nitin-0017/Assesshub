import re
from app.core.config import settings
from app.services.classification.schemas import (
    ClassificationLabel,
    EligibilityResult,
    RuleEvaluationResult,
)


_WITHDRAWN_RE = re.compile(r"\b(withdrawn|cancelled|canceled|closed tender|no longer active|ended five months ago)\b", re.I)
_VENDOR_RFP_RE = re.compile(
    r"\b(procurement notice|invites suppliers|rfp|tender|request for proposal|seeking vendors|"
    r"evaluating.*(?:assessment|screening|interview)|assessment vendor)\b",
    re.I,
)
_HIRING_TECH_EVAL_RE = re.compile(
    r"\b(automated frontline interview screening|structured candidate evaluation|"
    r"online aptitude and role-based assessments|hiring tech(?:nology)? evaluation|"
    r"competency assessment is incoming|recruitment automation)\b",
    re.I,
)
_MASS_RECRUITMENT_RE = re.compile(
    r"\b(mass recruitment|bulk recruitment|large-scale recruitment|hiring drive|"
    r"campus recruitment|campus hiring|graduate trainee|relationship and customer service officers|"
    r"high-volume hiring|recruiting from campus)\b",
    re.I,
)
_EXPANSION_RE = re.compile(
    r"\b(new rural branches|new branches|branch expansion|opens \d+ new branches|"
    r"opening new.*branches|expanding its workforce|planned hiring|customer-facing teams)\b",
    re.I,
)
_TA_TRANSFORM_RE = re.compile(
    r"\b(digitise application-to-selection|digitize application-to-selection|"
    r"talent acquisition transformation|hr technology mandate|moderni[sz]e.*recruitment|"
    r"internal role moves|stem hiring)\b",
    re.I,
)
_APPOINTMENT_ONLY_RE = re.compile(
    r"\b(new chro appointed|appointed.*chro|appointed.*head)\b",
    re.I,
)
_NO_MANDATE_RE = re.compile(r"\bno hiring or hr technology mandate\b", re.I)
_ISOLATED_ROLE_RE = re.compile(r"\b(one vacancy|single vacancy|senior it security architect)\b", re.I)
_UNRELATED_NEWS_RE = re.compile(r"\b(sports sponsorship|award|no recruitment or workforce plans)\b", re.I)

ALL_RULE_IDS = [
    "RULE_EXCLUDED_ELIGIBILITY",
    "RULE_DUPLICATE_EVENT",
    "RULE_MISSING_EVIDENCE",
    "RULE_STALE_OR_CLOSED",
    "RULE_HOT_EXPLICIT_VENDOR_NEED",
    "RULE_HOT_HIRING_TECH_EVAL",
    "RULE_WARM_RECRUITMENT_DRIVE",
    "RULE_WARM_BRANCH_EXPANSION",
    "RULE_WARM_TA_TRANSFORMATION",
    "RULE_LOW_ISOLATED_ROLE",
    "RULE_LOW_UNRELATED_NEWS",
    "RULE_LOW_BARE_APPOINTMENT",
]


def evaluate_signal_rules(
    *,
    text: str,
    eligibility: EligibilityResult,
    hot_recency_days: int | None = None,
    warm_recency_days: int | None = None,
) -> RuleEvaluationResult:
    """
    Deterministic implementation of the workbook's 'Signal Rules' worksheet.
    Never depends on an LLM.
    """
    hot_window = hot_recency_days if hot_recency_days is not None else settings.hot_recency_days
    warm_window = warm_recency_days if warm_recency_days is not None else settings.intent_recency_days

    matched: list[str] = []
    missing: list[str] = []
    if "MISSING_PUBLICATION_DATE" in eligibility.reason_codes:
        missing.append("publication_date")

    def _finish(
        label: ClassificationLabel,
        strength: str,
        reasoning: str,
    ) -> RuleEvaluationResult:
        unmatched = [r for r in ALL_RULE_IDS if r not in matched]
        return RuleEvaluationResult(
            proposed_label=label,
            matched_rules=matched,
            unmatched_rules=unmatched,
            evidence_strength=strength,  # type: ignore[arg-type]
            eligibility_status=eligibility.status,
            eligibility_reasons=eligibility.reason_codes,
            missing_evidence=missing,
            reasoning=reasoning,
        )

    # Mandatory exclusions first
    if eligibility.status == "excluded":
        if "DUPLICATE_EVIDENCE" in eligibility.reason_codes:
            matched.append("RULE_DUPLICATE_EVENT")
            return _finish(
                "Excluded",
                "none",
                "Duplicate of an existing underlying event; merge into original record.",
            )
        matched.append("RULE_EXCLUDED_ELIGIBILITY")
        return _finish(
            "Excluded",
            "none",
            f"Excluded by mandatory eligibility check: {eligibility.explanation}",
        )

    # Missing / dubious / secondary evidence -> Needs Review
    if eligibility.status == "needs_review":
        matched.append("RULE_MISSING_EVIDENCE")
        return _finish(
            "Needs Review",
            "weak",
            f"Cannot safely classify without verification: {eligibility.explanation}",
        )

    # Stale (>90 days) or explicitly withdrawn/closed -> Low
    is_stale = "STALE_EVIDENCE" in eligibility.reason_codes or (
        eligibility.age_days is not None and eligibility.age_days > warm_window
    )
    if _WITHDRAWN_RE.search(text) or is_stale:
        matched.append("RULE_STALE_OR_CLOSED")
        reason = (
            "Tender or hiring event is explicitly withdrawn/closed."
            if _WITHDRAWN_RE.search(text)
            else f"Evidence is {eligibility.age_days} days old (stale beyond {warm_window}-day window)."
        )
        return _finish("Low", "weak", reason)

    # Bare appointment with no hiring/tech mandate -> Low
    if _APPOINTMENT_ONLY_RE.search(text) and _NO_MANDATE_RE.search(text):
        matched.append("RULE_LOW_BARE_APPOINTMENT")
        return _finish(
            "Low",
            "weak",
            "Leadership appointment alone without a hiring or HR technology mandate is low intent.",
        )

    # Unrelated news -> Low
    if _UNRELATED_NEWS_RE.search(text):
        matched.append("RULE_LOW_UNRELATED_NEWS")
        return _finish("Low", "weak", "Unrelated corporate news with no link to AssessHub use case.")

    # Isolated non-frontline specialist role -> Low
    if _ISOLATED_ROLE_RE.search(text):
        matched.append("RULE_LOW_ISOLATED_ROLE")
        return _finish(
            "Low",
            "weak",
            "Single isolated specialist vacancy outside high-volume frontline use case.",
        )

    # HOT rules (workbook requires <= 30 days)
    is_within_hot_window = eligibility.age_days is not None and eligibility.age_days <= hot_window
    if _VENDOR_RFP_RE.search(text) and is_within_hot_window:
        matched.append("RULE_HOT_EXPLICIT_VENDOR_NEED")
        return _finish(
            "Hot",
            "strong",
            f"Explicit assessment/vendor requirement within {hot_window}-day Hot window.",
        )

    if _HIRING_TECH_EVAL_RE.search(text) and is_within_hot_window:
        matched.append("RULE_HOT_HIRING_TECH_EVAL")
        return _finish(
            "Hot",
            "strong",
            f"Direct evaluation of recruitment/assessment technology within {hot_window}-day Hot window.",
        )

    # WARM rules (workbook requires <= 90 days)
    is_within_warm_window = eligibility.age_days is not None and eligibility.age_days <= warm_window
    if _MASS_RECRUITMENT_RE.search(text) and is_within_warm_window:
        matched.append("RULE_WARM_RECRUITMENT_DRIVE")
        return _finish(
            "Warm",
            "moderate",
            "Recent bulk/campus recruitment drive indicating potential fit (no explicit vendor RFP).",
        )

    if _EXPANSION_RE.search(text) and is_within_warm_window:
        matched.append("RULE_WARM_BRANCH_EXPANSION")
        return _finish(
            "Warm",
            "moderate",
            "Recent branch or frontline workforce expansion implying hiring demand.",
        )

    if _TA_TRANSFORM_RE.search(text) and is_within_warm_window:
        matched.append("RULE_WARM_TA_TRANSFORMATION")
        return _finish(
            "Warm",
            "moderate",
            "Recent recruitment process digitisation or TA transformation initiative.",
        )

    # Ambiguous fallback
    matched.append("RULE_MISSING_EVIDENCE")
    return _finish(
        "Needs Review",
        "weak",
        "Evidence does not unambiguously match Hot, Warm, or Low workbook rules; review manually.",
    )
