import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.models import (
    Account,
    AccountClassification,
    BenchmarkCaseResult,
    BenchmarkRun,
    DiscoveryRun,
    Lead,
    Product,
    SignalClassification,
    TestSignal,
)
from app.repositories import get_lead_by_identifier
from app.services.classification.aggregation import aggregate_account_intent
from app.services.classification.benchmark_evaluator import run_benchmark_evaluation
from app.services.classification.classification_engine import classify_signal
from app.services.classification.eligibility_engine import evaluate_evidence_eligibility


router = APIRouter(prefix="/api")


def _parse_list(raw: str | None) -> list:
    if not raw:
        return []
    try:
        data = json.loads(raw)
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def _classify_and_persist_lead(db: Session, lead: Lead, *, use_llm: bool = False) -> SignalClassification:
    account = (
        db.scalar(select(Account).where(Account.account_id == lead.account_id))
        if lead.account_id
        else None
    )
    product = (
        db.scalar(select(Product).where(Product.product_id == lead.product_id))
        if lead.product_id
        else None
    )
    result = classify_signal(
        lead_id=lead.lead_id,
        company_name=lead.company_name,
        product_name=product.product_name if product else "High-volume hiring",
        event_summary=lead.event_summary,
        evidence_text=lead.supporting_evidence_extract,
        source_url=lead.exact_source_url,
        official_career_url=account.official_career_url if account else None,
        published_date=lead.published_date,
        retrieved_at=lead.retrieved_date,
        use_llm=use_llm,
    )

    record = SignalClassification(
        lead_id=lead.lead_id,
        intent_label=result.intent_label,
        confidence=result.confidence,
        eligibility_status=result.eligibility.status,
        eligibility_reasons_json=json.dumps(result.eligibility.reason_codes),
        source_category=result.eligibility.source_category,
        reporting_period=result.eligibility.reporting_period,
        date_verification_method=result.eligibility.date_verification_method,
        date_verification_status=result.date_verification_status,
        signal_type=result.signal_type,
        matched_rules_json=json.dumps(result.rule_evaluation.matched_rules),
        reasoning=result.reasoning,
        ai_reasoning=result.ai_reasoning,
        missing_evidence_json=json.dumps(result.missing_evidence),
        risk_flags_json=json.dumps(result.risk_flags),
        recommended_next_action=result.recommended_next_action,
        used_llm=result.used_llm,
        llm_error=result.llm_error,
        classification_version=result.classification_version,
        classified_at=datetime.now(timezone.utc),
    )
    db.add(record)

    # Fix Phase 4 bug: future-dated or excluded evidence must NEVER be marked date_verified=True
    lead.intent_label = result.intent_label
    lead.confidence = result.confidence
    lead.reason = result.reasoning
    lead.date_verified = result.date_verification_status == "verified"
    lead.classification_eligible = result.eligibility.eligible
    lead.missing_evidence_json = json.dumps(result.missing_evidence)
    lead.updated_at = datetime.now(timezone.utc)
    db.add(lead)
    db.commit()
    db.refresh(record)
    return record


def _serialize_signal_cls(row: SignalClassification) -> dict:
    return {
        "id": row.id,
        "lead_id": row.lead_id,
        "intent_label": row.intent_label,
        "confidence": row.confidence,
        "eligibility_status": row.eligibility_status,
        "eligibility_reasons": _parse_list(row.eligibility_reasons_json),
        "source_category": row.source_category,
        "reporting_period": row.reporting_period,
        "date_verification_method": row.date_verification_method,
        "date_verification_status": row.date_verification_status,
        "signal_type": row.signal_type,
        "matched_rules": _parse_list(row.matched_rules_json),
        "reasoning": row.reasoning,
        "ai_reasoning": row.ai_reasoning,
        "missing_evidence": _parse_list(row.missing_evidence_json),
        "risk_flags": _parse_list(row.risk_flags_json),
        "recommended_next_action": row.recommended_next_action,
        "used_llm": row.used_llm,
        "llm_error": row.llm_error,
        "classification_version": row.classification_version,
        "classified_at": row.classified_at,
    }


def _serialize_account_cls(row: AccountClassification) -> dict:
    return {
        "id": row.id,
        "account_id": row.account_id,
        "product_id": row.product_id,
        "intent_label": row.intent_label,
        "evidence_status": row.evidence_status,
        "confidence": row.confidence,
        "supporting_signal_ids": _parse_list(row.supporting_signal_ids_json),
        "matched_rules": _parse_list(row.matched_rules_json),
        "missing_evidence": _parse_list(row.missing_evidence_json),
        "reasoning": row.reasoning,
        "classification_version": row.classification_version,
        "classified_at": row.classified_at,
    }


def _serialize_benchmark_run(row: BenchmarkRun) -> dict:
    return {
        "id": row.id,
        "total_cases": row.total_cases,
        "correct": row.correct,
        "incorrect": row.incorrect,
        "needs_review_count": row.needs_review_count,
        "excluded_count": row.excluded_count,
        "accuracy": row.accuracy,
        "macro_precision": row.macro_precision,
        "macro_recall": row.macro_recall,
        "macro_f1": row.macro_f1,
        "weighted_f1": row.weighted_f1,
        "per_class": _parse_list(row.per_class_json),
        "labels": _parse_list(row.labels_json),
        "confusion_matrix": _parse_list(row.confusion_matrix_json),
        "classification_version": row.classification_version,
        "created_at": row.created_at,
    }


@router.get("/classification/eligibility/{lead_id}", tags=["Classification"])
def get_lead_eligibility(lead_id: str, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    account = (
        db.scalar(select(Account).where(Account.account_id == lead.account_id))
        if lead.account_id
        else None
    )
    elig = evaluate_evidence_eligibility(
        company_name=lead.company_name,
        event_summary=lead.event_summary,
        evidence_text=lead.supporting_evidence_extract,
        source_url=lead.exact_source_url,
        official_career_url=account.official_career_url if account else None,
        published_date=lead.published_date,
        retrieved_at=lead.retrieved_date,
    )
    return {"lead_id": lead.lead_id, **elig.model_dump()}


@router.get("/classification/leads/{lead_id}/latest", tags=["Classification"])
def get_latest_lead_classification(lead_id: str, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    row = db.scalar(
        select(SignalClassification)
        .where(SignalClassification.lead_id == lead.lead_id)
        .order_by(desc(SignalClassification.classified_at), desc(SignalClassification.id))
    )
    if row is None:
        return None
    return _serialize_signal_cls(row)


@router.post("/classification/leads/{lead_id}", tags=["Classification"])
def classify_single_lead(
    lead_id: str,
    use_llm: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    rec = _classify_and_persist_lead(db, lead, use_llm=use_llm)
    return _serialize_signal_cls(rec)


@router.post("/classification/accounts/{account_id}", tags=["Classification"])
def classify_account_aggregate(
    account_id: str,
    product_id: str = Query(default="P01"),
    use_llm: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    account = db.scalar(select(Account).where(Account.account_id == account_id))
    if account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")

    leads = list(db.scalars(select(Lead).where(Lead.account_id == account_id)).all())
    signal_dicts = []
    for lead in leads:
        rec = _classify_and_persist_lead(db, lead, use_llm=use_llm)
        signal_dicts.append(_serialize_signal_cls(rec))

    agg = aggregate_account_intent(signal_dicts)
    acc_row = AccountClassification(
        account_id=account_id,
        product_id=product_id,
        intent_label=agg["intent_label"],
        evidence_status=agg["evidence_status"],
        confidence=agg["confidence"],
        supporting_signal_ids_json=json.dumps(agg["supporting_signal_ids"]),
        matched_rules_json=json.dumps(agg["matched_rules"]),
        missing_evidence_json=json.dumps(agg["missing_evidence"]),
        reasoning=agg["reasoning"],
        classification_version=settings.classification_version,
        classified_at=datetime.now(timezone.utc),
    )
    db.add(acc_row)
    db.commit()
    db.refresh(acc_row)
    return _serialize_account_cls(acc_row)


@router.get("/classification/accounts/{account_id}/history", tags=["Classification"])
def get_account_classification_history(account_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(AccountClassification)
            .where(AccountClassification.account_id == account_id)
            .order_by(desc(AccountClassification.classified_at), desc(AccountClassification.id))
        ).all()
    )
    return [_serialize_account_cls(r) for r in rows]


@router.post("/classification/discovery-runs/{run_id}", tags=["Classification"])
def classify_discovery_run(
    run_id: int,
    use_llm: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    run = db.scalar(select(DiscoveryRun).where(DiscoveryRun.id == run_id))
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discovery run not found")
    leads = list(db.scalars(select(Lead).where(Lead.discovery_run_id == run_id)).all())
    results = [_serialize_signal_cls(_classify_and_persist_lead(db, l, use_llm=use_llm)) for l in leads]
    return {"run_id": run_id, "classified_count": len(results), "results": results}


@router.post(
    "/evaluation/benchmark-runs",
    status_code=status.HTTP_201_CREATED,
    tags=["Evaluation"],
)
def trigger_benchmark_run(db: Session = Depends(get_db)):
    fixtures = list(db.scalars(select(TestSignal).order_by(TestSignal.fixture_id)).all())
    if not fixtures:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No synthetic Test Signals found. Seed the starter workbook first.",
        )

    fx_dicts = [
        {
            "fixture_id": f.fixture_id,
            "fictional_account": f.fictional_account,
            "age_days": f.age_days,
            "simulated_evidence_text": f.simulated_evidence_text,
            "evidence_quality": f.evidence_quality,
            "expected_label": f.expected_label,
            "expected_reason": f.expected_reason,
        }
        for f in fixtures
    ]
    metrics = run_benchmark_evaluation(fx_dicts)

    run = BenchmarkRun(
        total_cases=metrics.total_cases,
        correct=metrics.correct,
        incorrect=metrics.incorrect,
        needs_review_count=metrics.needs_review_count,
        excluded_count=metrics.excluded_count,
        accuracy=metrics.accuracy,
        macro_precision=metrics.macro_precision,
        macro_recall=metrics.macro_recall,
        macro_f1=metrics.macro_f1,
        weighted_f1=metrics.weighted_f1,
        per_class_json=json.dumps([c.model_dump() for c in metrics.per_class]),
        labels_json=json.dumps(metrics.labels),
        confusion_matrix_json=json.dumps(metrics.confusion_matrix),
        classification_version=settings.classification_version,
        created_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.flush()

    for case in metrics.cases:
        db.add(
            BenchmarkCaseResult(
                run_id=run.id,
                fixture_id=case.fixture_id,
                fictional_account=case.fictional_account,
                expected_label=case.expected_label,
                predicted_label=case.predicted_label,
                correct=case.correct,
                matched_rules_json=json.dumps(case.matched_rules),
                reasoning=case.reasoning,
                age_days=case.age_days,
                evidence_quality=case.evidence_quality,
            )
        )

    db.commit()
    db.refresh(run)
    return _serialize_benchmark_run(run)


@router.get("/evaluation/benchmark-runs", tags=["Evaluation"])
def list_benchmark_runs(db: Session = Depends(get_db)):
    rows = list(
        db.scalars(select(BenchmarkRun).order_by(desc(BenchmarkRun.created_at), desc(BenchmarkRun.id))).all()
    )
    return [_serialize_benchmark_run(r) for r in rows]


@router.get("/evaluation/benchmark-runs/{run_id}", tags=["Evaluation"])
def get_benchmark_run(run_id: int, db: Session = Depends(get_db)):
    row = db.scalar(select(BenchmarkRun).where(BenchmarkRun.id == run_id))
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Benchmark run not found")
    return _serialize_benchmark_run(row)


@router.get("/evaluation/audit", tags=["Evaluation"])
def get_live_evidence_audit(db: Session = Depends(get_db)):
    """
    Real live evidence audit table strictly separated from synthetic T01-T12 benchmarks.
    Joins each live lead with its latest signal_classification record.
    """
    leads = list(db.scalars(select(Lead).order_by(Lead.account_id, Lead.id)).all())
    rows = []
    for lead in leads:
        latest = db.scalar(
            select(SignalClassification)
            .where(SignalClassification.lead_id == lead.lead_id)
            .order_by(desc(SignalClassification.classified_at), desc(SignalClassification.id))
        )
        rows.append(
            {
                "lead_id": lead.lead_id,
                "account_id": lead.account_id,
                "company_name": lead.company_name,
                "source_domain": lead.source_domain,
                "source_category": latest.source_category if latest else "unknown",
                "published_date": lead.published_date,
                "retrieved_date": lead.retrieved_date,
                "date_verification_status": (
                    latest.date_verification_status
                    if latest and latest.date_verification_status
                    else ("verified" if lead.date_verified else "missing")
                ),
                "signal_type": latest.signal_type if latest else "unknown",
                "eligibility_status": latest.eligibility_status if latest else "needs_review",
                "eligibility_reasons": _parse_list(latest.eligibility_reasons_json) if latest else [],
                "intent_label": latest.intent_label if latest else lead.intent_label,
                "confidence": latest.confidence if latest else lead.confidence,
                "matched_rules": _parse_list(latest.matched_rules_json) if latest else [],
                "reason": latest.reasoning if latest else lead.reason,
                "used_llm": latest.used_llm if latest else False,
                "source_url": lead.exact_source_url,
            }
        )
    return rows


@router.get("/evaluation/benchmark-runs/{run_id}/cases", tags=["Evaluation"])
def get_benchmark_run_cases(run_id: int, db: Session = Depends(get_db)):
    row = db.scalar(select(BenchmarkRun).where(BenchmarkRun.id == run_id))
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Benchmark run not found")
    cases = list(
        db.scalars(
            select(BenchmarkCaseResult)
            .where(BenchmarkCaseResult.run_id == run_id)
            .order_by(BenchmarkCaseResult.fixture_id)
        ).all()
    )
    return [
        {
            "fixture_id": c.fixture_id,
            "fictional_account": c.fictional_account,
            "expected_label": c.expected_label,
            "predicted_label": c.predicted_label,
            "correct": c.correct,
            "matched_rules": _parse_list(c.matched_rules_json),
            "reasoning": c.reasoning,
            "age_days": c.age_days,
            "evidence_quality": c.evidence_quality,
        }
        for c in cases
    ]
