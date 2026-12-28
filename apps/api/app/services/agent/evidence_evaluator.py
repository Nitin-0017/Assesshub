from dataclasses import dataclass


@dataclass
class EvidenceSufficiency:
    is_sufficient: bool
    missing_gaps: list[str]
    recommendation: str


def evaluate_account_evidence_sufficiency(
    existing_leads: list[dict],
) -> EvidenceSufficiency:
    """
    Determine whether current persisted evidence for an account is sufficient
    to stop researching, or whether targeted follow-up research is warranted.
    """
    if not existing_leads:
        return EvidenceSufficiency(
            is_sufficient=False,
            missing_gaps=["no_discovered_evidence"],
            recommendation="Run targeted public-source search for recent hiring or assessment signals.",
        )

    qualified = [
        l for l in existing_leads
        if l.get("intent_label") in ("Hot", "Warm") and l.get("classification_eligible") is True
    ]
    if qualified:
        return EvidenceSufficiency(
            is_sufficient=True,
            missing_gaps=[],
            recommendation="Sufficient qualified dated evidence already exists; reuse without redundant searches.",
        )

    missing_gaps: list[str] = []
    has_undated = any(
        l.get("intent_label") == "Needs Review" and not l.get("published_date")
        for l in existing_leads
    )
    has_only_excluded = all(l.get("intent_label") == "Excluded" for l in existing_leads)
    has_stale = all(l.get("intent_label") == "Low" for l in existing_leads if l.get("intent_label") != "Excluded")

    if has_only_excluded:
        missing_gaps.append("credible_approved_source")
    if has_undated:
        missing_gaps.append("verified_publication_date")
    if has_stale and not has_undated and not has_only_excluded:
        missing_gaps.append("recent_hiring_signal")

    return EvidenceSufficiency(
        is_sufficient=False,
        missing_gaps=missing_gaps or ["stronger_recent_evidence"],
        recommendation="Perform a targeted follow-up search for dated official or reputable news signals.",
    )
