import json
from math import ceil
from datetime import datetime, timezone
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.models import Account, DiscoveryRun, Lead, Product, TestSignal
from app.schemas import LeadCreate
from app.services.dedupe import canonicalize_url, compute_event_fingerprint


def _parse_json_list(raw: str | None) -> list:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def serialize_lead(lead: Lead) -> dict:
    return {
        "id": lead.id,
        "lead_id": lead.lead_id,
        "account_id": lead.account_id,
        "discovery_run_id": lead.discovery_run_id,
        "company_name": lead.company_name,
        "product_id": lead.product_id,
        "event_summary": lead.event_summary,
        "published_date": lead.published_date,
        "date_verified": lead.date_verified,
        "classification_eligible": lead.classification_eligible,
        "source_title": lead.source_title,
        "source_domain": lead.source_domain,
        "exact_source_url": lead.exact_source_url,
        "canonical_url": lead.canonical_url,
        "intent_label": lead.intent_label,
        "reason": lead.reason,
        "confidence": lead.confidence,
        "missing_evidence": _parse_json_list(lead.missing_evidence_json),
        "buyer_role": lead.buyer_role,
        "verified_contact": lead.verified_contact,
        "outreach_draft": lead.outreach_draft,
        "status": lead.status,
        "supporting_evidence_extract": lead.supporting_evidence_extract,
        "retrieved_date": lead.retrieved_date,
        "event_fingerprint": lead.event_fingerprint,
        "created_at": lead.created_at,
        "updated_at": lead.updated_at,
    }


def serialize_run(run: DiscoveryRun) -> dict:
    return {
        "id": run.id,
        "product_id": run.product_id,
        "status": run.status,
        "started_at": run.started_at,
        "completed_at": run.completed_at,
        "companies_processed": run.companies_processed,
        "queries_executed": run.queries_executed,
        "sources_found": run.sources_found,
        "sources_verified": run.sources_verified,
        "verified_dates_count": run.verified_dates_count,
        "signals_found": run.signals_found,
        "relevant_signals": run.relevant_signals,
        "classification_eligible_count": run.classification_eligible_count,
        "duplicates_skipped": run.duplicates_skipped,
        "rejected_signals": run.rejected_signals,
        "rate_limited_requests": run.rate_limited_requests,
        "permanent_provider_errors": run.permanent_provider_errors,
        "errors": _parse_json_list(run.errors_json),
        "note": run.note,
    }


def serialize_run_logs(run: DiscoveryRun) -> list[dict]:
    return _parse_json_list(run.logs_json)


def list_accounts(db: Session) -> list[Account]:
    return list(db.scalars(select(Account).order_by(asc(Account.account_id))).all())


def list_products(db: Session) -> list[Product]:
    return list(db.scalars(select(Product).order_by(asc(Product.product_id))).all())


def list_evaluation_fixtures(db: Session) -> list[TestSignal]:
    return list(db.scalars(select(TestSignal).order_by(asc(TestSignal.fixture_id))).all())


def list_leads(
    db: Session,
    *,
    search: str | None = None,
    intent: str | None = None,
    status: str | None = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Lead], int, int]:
    stmt = select(Lead)
    count_stmt = select(func.count(Lead.id))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        cond = or_(
            Lead.company_name.ilike(pattern),
            Lead.event_summary.ilike(pattern),
            Lead.buyer_role.ilike(pattern),
            Lead.reason.ilike(pattern),
        )
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    if intent and intent.strip() and intent.lower() != "all":
        stmt = stmt.where(func.lower(Lead.intent_label) == intent.strip().lower())
        count_stmt = count_stmt.where(func.lower(Lead.intent_label) == intent.strip().lower())

    if status and status.strip() and status.lower() != "all":
        stmt = stmt.where(func.lower(Lead.status) == status.strip().lower())
        count_stmt = count_stmt.where(func.lower(Lead.status) == status.strip().lower())

    sort_map = {
        "company_name": Lead.company_name,
        "intent_label": Lead.intent_label,
        "status": Lead.status,
        "published_date": Lead.published_date,
        "updated_at": Lead.updated_at,
        "created_at": Lead.created_at,
    }
    col = sort_map.get(sort_by, Lead.created_at)
    order = asc(col) if sort_dir.lower() == "asc" else desc(col)

    total = int(db.scalar(count_stmt) or 0)
    total_pages = max(ceil(total / page_size), 1) if page_size > 0 else 1
    offset = max(page - 1, 0) * page_size

    items = list(db.scalars(stmt.order_by(order).offset(offset).limit(page_size)).all())
    return items, total, total_pages


def list_leads_by_run(db: Session, run_id: int) -> list[Lead]:
    return list(
        db.scalars(
            select(Lead).where(Lead.discovery_run_id == run_id).order_by(desc(Lead.created_at))
        ).all()
    )


def get_lead_by_identifier(db: Session, lead_id: str) -> Lead | None:
    lead = db.scalar(select(Lead).where(Lead.lead_id == lead_id))
    if lead is not None:
        return lead
    if lead_id.isdigit():
        return db.scalar(select(Lead).where(Lead.id == int(lead_id)))
    return None


def create_lead_with_dedupe(db: Session, payload: LeadCreate) -> tuple[Lead, bool]:
    fingerprint = compute_event_fingerprint(
        company_name=payload.company_name,
        source_url=payload.exact_source_url,
        event_identifier_or_summary=payload.event_summary,
    )

    existing = db.scalar(select(Lead).where(Lead.event_fingerprint == fingerprint))
    if existing is not None:
        return existing, False

    count = int(db.scalar(select(func.count(Lead.id))) or 0)
    lead_code = f"L{count + 1:03d}"
    while db.scalar(select(Lead.id).where(Lead.lead_id == lead_code)) is not None:
        count += 1
        lead_code = f"L{count + 1:03d}"

    lead = Lead(
        lead_id=lead_code,
        account_id=payload.account_id,
        company_name=payload.company_name.strip(),
        product_id=payload.product_id,
        event_summary=payload.event_summary.strip(),
        published_date=payload.published_date,
        exact_source_url=payload.exact_source_url,
        canonical_url=canonicalize_url(payload.exact_source_url) or None,
        intent_label=payload.intent_label,
        reason=payload.reason.strip(),
        buyer_role=payload.buyer_role,
        verified_contact=payload.verified_contact,
        outreach_draft=payload.outreach_draft,
        status=payload.status,
        supporting_evidence_extract=payload.supporting_evidence_extract,
        retrieved_date=payload.retrieved_date,
        event_fingerprint=fingerprint,
    )
    db.add(lead)
    try:
        db.commit()
        db.refresh(lead)
        return lead, True
    except IntegrityError:
        db.rollback()
        existing = db.scalar(select(Lead).where(Lead.event_fingerprint == fingerprint))
        if existing is not None:
            return existing, False
        raise


def update_lead_status(db: Session, lead: Lead, status: str) -> Lead:
    lead.status = status
    lead.updated_at = datetime.now(timezone.utc)
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


def list_discovery_runs(db: Session, limit: int = 20) -> list[DiscoveryRun]:
    return list(
        db.scalars(select(DiscoveryRun).order_by(desc(DiscoveryRun.started_at)).limit(limit)).all()
    )


def get_discovery_run(db: Session, run_id: int) -> DiscoveryRun | None:
    return db.scalar(select(DiscoveryRun).where(DiscoveryRun.id == run_id))


def create_discovery_run(db: Session, product_id: str | None, note: str | None) -> DiscoveryRun:
    now = datetime.now(timezone.utc)
    run = DiscoveryRun(
        product_id=product_id,
        status="queued",
        started_at=now,
        completed_at=None,
        note=note,
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


def get_dashboard_summary(db: Session) -> dict:
    accounts_total = int(db.scalar(select(func.count(Account.id))) or 0)
    products_total = int(db.scalar(select(func.count(Product.id))) or 0)
    leads_total = int(db.scalar(select(func.count(Lead.id))) or 0)
    eval_total = int(db.scalar(select(func.count(TestSignal.id))) or 0)
    runs_total = int(db.scalar(select(func.count(DiscoveryRun.id))) or 0)

    def _count_intent(label: str) -> int:
        return int(
            db.scalar(
                select(func.count(Lead.id)).where(func.lower(Lead.intent_label) == label.lower())
            )
            or 0
        )

    hot = _count_intent("Hot")
    warm = _count_intent("Warm")
    low = _count_intent("Low intent")
    review = _count_intent("Needs review")

    recent_runs = [serialize_run(r) for r in list_discovery_runs(db, limit=5)]
    breakdown = [
        {"name": "Hot", "count": hot},
        {"name": "Warm", "count": warm},
        {"name": "Low intent", "count": low},
        {"name": "Needs review", "count": review},
    ]

    return {
        "accounts_total": accounts_total,
        "products_total": products_total,
        "leads_total": leads_total,
        "qualified_leads": hot + warm,
        "hot_leads": hot,
        "warm_leads": warm,
        "low_intent_leads": low,
        "needs_review_leads": review,
        "evaluation_fixtures_total": eval_total,
        "discovery_runs_total": runs_total,
        "intent_breakdown": breakdown,
        "recent_runs": recent_runs,
        "phase_notice": (
            "Phase 3 AI research engine ready. Discovered leads receive provisional "
            "'Needs review' label until Phase 4 intent classification."
        ),
    }
