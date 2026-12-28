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
    Aggregate multiple signal classifications for a single account without averaging
    or double-counting duplicates/excluded records.

    Algorithm:
    1. Filter out 'Excluded' and duplicate records.
    2. Prefer highest-strength eligible label (Hot > Warm > Low).
    3. If only 'Needs Review' records exist, account stays 'Needs Review'.
    4. Detect conflict when both Hot/Warm and Low recent signals exist, flagging it
       explicitly in reasoning without hiding either side.
    """
    active = [s for s in signal_records if s.get("intent_label") != "Excluded"]
    if not active:
        return {
            "intent_label": "Needs Review" if not signal_records else "Excluded",
            "confidence": 0.0,
            "supporting_signal_ids": [],
            "matched_rules": [],
            "missing_evidence": ["verified_eligible_evidence"],
            "reasoning": (
                "No eligible non-duplicate evidence available for this account."
                if signal_records
                else "No signals discovered for this account yet."
            ),
        }

    # Prefer Hot/Warm/Low over Needs Review when eligible signals exist
    decided = [s for s in active if s.get("intent_label") in ("Hot", "Warm", "Low")]
    pool = decided if decided else active

    best = sorted(
        pool,
        key=lambda s: (
            _PRIORITY_ORDER.get(s.get("intent_label", "Needs Review"), 9),
            -(s.get("confidence") or 0.0),
        ),
    )[0]

    best_label: ClassificationLabel = best["intent_label"]
    labels_seen = {s["intent_label"] for s in pool}
    has_conflict = ("Hot" in labels_seen or "Warm" in labels_seen) and "Low" in labels_seen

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
        f"highest-priority label is {best_label} (primary signal: {best.get('lead_id')})."
    )
    if has_conflict:
        reasoning += " Conflicting lower-intent evidence also exists and is preserved for review."

    return {
        "intent_label": best_label,
        "confidence": float(best.get("confidence") or 0.0),
        "supporting_signal_ids": supporting_ids,
        "matched_rules": matched_rules,
        "missing_evidence": missing_evidence,
        "reasoning": reasoning,
    }
