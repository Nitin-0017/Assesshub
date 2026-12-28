from app.services.classification.schemas import ClassificationLabel


_PRIORITY_ORDER: dict[str, int] = {
    "Hot": 0,
    "Warm": 1,
    "Low": 2,
    "Needs Review": 3,
    "Excluded": 4,
}


def aggregate_account_intent(signal_records: list[dict]) -> dict:
    """
    Aggregate multiple signal classifications for a single account.

    Separates Account Intelligence Status (`evidence_status`) from Intent Label:
      - No signals -> intent_label="Not classified", evidence_status="No Signals Discovered", confidence=None
      - Only excluded signals -> intent_label="Not classified", evidence_status="All Evidence Excluded", confidence=None
      - Only Needs Review signals -> intent_label="Needs Review", evidence_status="Insufficient Evidence", confidence=None
      - Verified stale/low signals -> intent_label="Low", evidence_status="Classified"
      - Verified Warm/Hot signals -> intent_label="Warm"/"Hot", evidence_status="Qualified"
    """
    if not signal_records:
        return {
            "intent_label": "Not classified",
            "evidence_status": "No Signals Discovered",
            "confidence": None,
            "supporting_signal_ids": [],
            "matched_rules": [],
            "missing_evidence": ["verified_public_evidence"],
            "reasoning": "No signals discovered for this account.",
        }

    active = [s for s in signal_records if s.get("intent_label") != "Excluded"]
    if not active:
        return {
            "intent_label": "Not classified",
            "evidence_status": "All Evidence Excluded",
            "confidence": None,
            "supporting_signal_ids": [],
            "matched_rules": [],
            "missing_evidence": ["credible_verified_source"],
            "reasoning": (
                f"{len(signal_records)} signal(s) were discovered, "
                "but none passed the source credibility or date validity policy."
            ),
        }

    decided = [s for s in active if s.get("intent_label") in ("Hot", "Warm", "Low")]
    pool = decided if decided else active

    best = sorted(
        pool,
        key=lambda s: (
            _PRIORITY_ORDER.get(s.get("intent_label", "Needs Review"), 9),
            -(s.get("confidence") if s.get("confidence") is not None else -1.0),
        ),
    )[0]

    best_label: ClassificationLabel | str = best["intent_label"]
    labels_seen = {s["intent_label"] for s in pool}
    has_conflict = ("Hot" in labels_seen or "Warm" in labels_seen) and "Low" in labels_seen

    if best_label in ("Hot", "Warm"):
        evidence_status = "Qualified"
    elif best_label == "Low":
        evidence_status = "Classified"
    else:
        evidence_status = "Insufficient Evidence"

    supporting_ids = [s["lead_id"] for s in pool if s.get("lead_id")]
    matched_rules: list[str] = []
    missing_evidence: list[str] = []
    for s in pool:
        for r in s.get("matched_rules", []):
            if r not in matched_rules:
                matched_rules.append(r)
        for m in s.get("missing_evidence", []):
            if m not in missing_evidence:
                missing_evidence.append(m)

    reasoning = (
        f"Aggregated from {len(pool)} non-excluded signal(s); "
        f"primary signal {best.get('lead_id')} → {best_label} ({evidence_status})."
    )
    if has_conflict:
        reasoning += " Conflicting lower-intent evidence also exists and is preserved for review."

    return {
        "intent_label": best_label,
        "evidence_status": evidence_status,
        "confidence": best.get("confidence"),
        "supporting_signal_ids": supporting_ids,
        "matched_rules": matched_rules,
        "missing_evidence": missing_evidence,
        "reasoning": reasoning,
    }
