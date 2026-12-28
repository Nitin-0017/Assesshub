from app.services.classification.schemas import EligibilityResult, RuleEvaluationResult


def build_classification_explanation(
    *,
    eligibility: EligibilityResult,
    rules: RuleEvaluationResult,
    ai_reasoning: str | None = None,
) -> str:
    parts = [rules.reasoning]
    if eligibility.publication_date:
        parts.append(
            f"Publication date: {eligibility.publication_date} (method: {eligibility.date_verification_method})."
        )
    elif eligibility.reporting_period:
        parts.append(f"Reporting period noted: {eligibility.reporting_period} (no exact publication date).")
    else:
        parts.append("No verified publication date available.")

    if ai_reasoning:
        parts.append(f"AI assessment: {ai_reasoning}")

    if rules.matched_rules:
        parts.append(f"Matched rules: {', '.join(rules.matched_rules)}.")

    return " ".join(parts)


def recommended_action_for_label(label: str) -> str:
    mapping = {
        "Hot": "Verify requirement deadline, research buyer role, and prepare tailored draft for approval.",
        "Warm": "Monitor hiring scale and prepare low-pressure outreach draft for human approval.",
        "Low": "Archive or monitor; do not generate outreach draft.",
        "Needs Review": "Verify source credibility and publication date manually before scoring.",
        "Excluded": "Exclude from active pipeline; keep record for audit trail.",
    }
    return mapping.get(label, "Review manually.")
