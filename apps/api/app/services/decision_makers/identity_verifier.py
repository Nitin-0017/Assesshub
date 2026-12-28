from app.services.decision_makers.schemas import VerificationStatus


def verify_decision_maker_identity(
    *,
    full_name: str,
    current_title: str | None,
    company_name: str,
    expected_company: str,
    source_category: str,
    evidence_excerpt: str,
    is_historical_role: bool = False,
) -> tuple[VerificationStatus, float | None]:
    """
    Deterministic identity verification based on source credibility and explicit text match.
    Never treats a bare search snippet or historical role as a Verified current decision-maker.
    """
    lower_excerpt = (evidence_excerpt or "").lower()
    expected_short = expected_company.lower().replace(" small finance bank", "").replace(" bank", "").strip()
    company_match = expected_short in company_name.lower() and expected_short in lower_excerpt
    name_match = full_name.lower().split()[-1] in lower_excerpt if full_name.strip() else False

    if is_historical_role or any(
        k in lower_excerpt for k in ("former ", "previously served", "ex-", "stepped down", "retired")
    ):
        return "Historical Role", None

    if not company_match or not name_match or not current_title:
        return "Unverified", None

    if source_category in ("official_company", "official_publication", "official_careers"):
        return "Verified", 0.9

    if source_category in ("reputable_news", "public_procurement"):
        return "Partially Verified", 0.75

    return "Unverified", None
