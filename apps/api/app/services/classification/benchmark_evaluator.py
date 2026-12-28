from app.services.classification.classification_engine import classify_signal
from app.services.classification.schemas import (
    BenchmarkCaseOut,
    BenchmarkSummaryMetrics,
    ClassMetrics,
)


_LABEL_NORMALIZATION = {
    "hot": "Hot",
    "warm": "Warm",
    "low": "Low",
    "low intent": "Low",
    "needs review": "Needs Review",
    "duplicate": "Excluded",
    "excluded": "Excluded",
}

BENCHMARK_LABELS = ["Hot", "Warm", "Low", "Needs Review", "Excluded"]


def normalize_expected_label(raw: str) -> str:
    return _LABEL_NORMALIZATION.get(raw.strip().lower(), "Needs Review")


def run_benchmark_evaluation(fixtures: list[dict]) -> BenchmarkSummaryMetrics:
    """
    Deterministic, reproducible evaluation over the workbook's T01-T12 synthetic fixtures.
    Never writes to live 'leads'. Does not count 'Needs Review' as correct unless expected.
    """
    cases: list[BenchmarkCaseOut] = []
    idx_map = {label: i for i, label in enumerate(BENCHMARK_LABELS)}
    matrix = [[0 for _ in BENCHMARK_LABELS] for _ in BENCHMARK_LABELS]

    correct_count = 0
    needs_review_count = 0
    excluded_count = 0

    for fx in fixtures:
        expected = normalize_expected_label(fx["expected_label"])
        result = classify_signal(
            lead_id=fx["fixture_id"],
            company_name=fx["fictional_account"],
            product_name="High-volume hiring",
            event_summary=fx["simulated_evidence_text"],
            evidence_text=fx["simulated_evidence_text"],
            source_url=None,
            published_date=None,
            age_days_override=fx.get("age_days"),
            evidence_quality=fx.get("evidence_quality"),
            use_llm=False,  # Deterministic reproducible benchmark
        )
        predicted = result.intent_label
        is_correct = predicted == expected

        if is_correct:
            correct_count += 1
        if predicted == "Needs Review":
            needs_review_count += 1
        if predicted == "Excluded":
            excluded_count += 1

        matrix[idx_map[expected]][idx_map[predicted]] += 1
        cases.append(
            BenchmarkCaseOut(
                fixture_id=fx["fixture_id"],
                fictional_account=fx["fictional_account"],
                expected_label=expected,
                predicted_label=predicted,
                correct=is_correct,
                matched_rules=result.rule_evaluation.matched_rules,
                reasoning=result.reasoning,
                age_days=fx.get("age_days"),
                evidence_quality=fx.get("evidence_quality", ""),
            )
        )

    total = len(cases)
    accuracy = round(correct_count / total, 4) if total else 0.0

    per_class: list[ClassMetrics] = []
    weighted_f1_sum = 0.0
    for i, label in enumerate(BENCHMARK_LABELS):
        tp = matrix[i][i]
        fp = sum(matrix[r][i] for r in range(len(BENCHMARK_LABELS)) if r != i)
        fn = sum(matrix[i][c] for c in range(len(BENCHMARK_LABELS)) if c != i)
        support = tp + fn
        precision = tp / (tp + fp) if (tp + fp) else 0.0
        recall = tp / (tp + fn) if (tp + fn) else 0.0
        f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
        weighted_f1_sum += f1 * support
        per_class.append(
            ClassMetrics(
                label=label,
                support=support,
                precision=round(precision, 4),
                recall=round(recall, 4),
                f1=round(f1, 4),
            )
        )

    present = [c for c in per_class if c.support > 0]
    macro_p = round(sum(c.precision for c in present) / len(present), 4) if present else 0.0
    macro_r = round(sum(c.recall for c in present) / len(present), 4) if present else 0.0
    macro_f1 = round(sum(c.f1 for c in present) / len(present), 4) if present else 0.0
    weighted_f1 = round(weighted_f1_sum / total, 4) if total else 0.0

    return BenchmarkSummaryMetrics(
        total_cases=total,
        correct=correct_count,
        incorrect=total - correct_count,
        needs_review_count=needs_review_count,
        excluded_count=excluded_count,
        accuracy=accuracy,
        per_class=per_class,
        macro_precision=macro_p,
        macro_recall=macro_r,
        macro_f1=macro_f1,
        weighted_f1=weighted_f1,
        labels=BENCHMARK_LABELS,
        confusion_matrix=matrix,
        cases=cases,
    )
