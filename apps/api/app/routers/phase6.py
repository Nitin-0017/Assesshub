from datetime import datetime, timezone
import json
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Account, Lead, Product
from app.models.phase6 import DecisionMaker, DecisionMakerEvidence, OutreachDraft
from app.services.decision_makers.discovery_service import discover_decision_makers_for_account
from app.services.decision_makers.schemas import DecisionMakerDiscoverRequest
from app.services.outreach.outreach_service import generate_outreach_draft_for_lead
from app.services.outreach.schemas import OutreachDraftUpdate, OutreachGenerateRequest


router = APIRouter(prefix="/api")


def _parse_list(raw: str | None) -> list:
    if not raw:
        return []
    try:
        val = json.loads(raw)
        return val if isinstance(val, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def _serialize_dm(dm: DecisionMaker, evidence_count: int = 0) -> dict:
    return {
        "id": dm.id,
        "account_id": dm.account_id,
        "full_name": dm.full_name,
        "current_title": dm.current_title,
        "role_category": dm.role_category,
        "seniority_level": dm.seniority_level,
        "company_name": dm.company_name,
        "professional_profile_url": dm.professional_profile_url,
        "business_email": dm.business_email,
        "contact_verification_status": dm.contact_verification_status,
        "identity_verification_status": dm.identity_verification_status,
        "verification_confidence": dm.verification_confidence,
        "evidence_count": evidence_count,
        "created_at": dm.created_at,
        "updated_at": dm.updated_at,
    }


def _serialize_draft(d: OutreachDraft) -> dict:
    return {
        "id": d.id,
        "account_id": d.account_id,
        "lead_id": d.lead_id,
        "decision_maker_id": d.decision_maker_id,
        "product_id": d.product_id,
        "channel": d.channel,
        "subject": d.subject,
        "body": d.body,
        "personalization_summary": d.personalization_summary,
        "evidence_references": _parse_list(d.evidence_references_json),
        "warnings": _parse_list(d.warnings_json),
        "validation_status": d.validation_status,
        "draft_status": d.draft_status,
        "generated_by_model": d.generated_by_model,
        "created_at": d.created_at,
        "updated_at": d.updated_at,
        "approved_at": d.approved_at,
    }


# ---------- Decision-Makers ----------

@router.post("/decision-makers/discover", tags=["Decision-Makers"])
def discover_decision_makers(
    payload: DecisionMakerDiscoverRequest,
    db: Session = Depends(get_db),
):
    if db.scalar(select(Account).where(Account.account_id == payload.account_id)) is None:
        raise HTTPException(status_code=404, detail=f"Unknown account_id: {payload.account_id}")
    if db.scalar(select(Product).where(Product.product_id == payload.product_id)) is None:
        raise HTTPException(status_code=404, detail=f"Unknown product_id: {payload.product_id}")

    try:
        run = discover_decision_makers_for_account(
            db,
            account_id=payload.account_id,
            product_id=payload.product_id,
            max_queries=payload.max_queries,
            max_results_per_query=payload.max_results_per_query,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return {
        "id": run.id,
        "account_id": run.account_id,
        "product_id": run.product_id,
        "status": run.status,
        "search_calls": run.search_calls,
        "discovered_count": run.discovered_count,
        "verified_count": run.verified_count,
        "stop_reason": run.stop_reason,
        "started_at": run.started_at,
        "completed_at": run.completed_at,
    }


@router.get("/decision-makers", tags=["Decision-Makers"])
def list_decision_makers(
    account_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = select(DecisionMaker).order_by(desc(DecisionMaker.updated_at), desc(DecisionMaker.id))
    if account_id:
        stmt = stmt.where(DecisionMaker.account_id == account_id)
    rows = list(db.scalars(stmt).all())
    out = []
    for dm in rows:
        ev_count = len(
            list(
                db.scalars(
                    select(DecisionMakerEvidence.id).where(
                        DecisionMakerEvidence.decision_maker_id == dm.id
                    )
                ).all()
            )
        )
        out.append(_serialize_dm(dm, ev_count))
    return out


@router.get("/decision-makers/{dm_id}", tags=["Decision-Makers"])
def get_decision_maker(dm_id: int, db: Session = Depends(get_db)):
    dm = db.get(DecisionMaker, dm_id)
    if dm is None:
        raise HTTPException(status_code=404, detail="Decision-maker not found")
    ev_count = len(
        list(
            db.scalars(
                select(DecisionMakerEvidence.id).where(
                    DecisionMakerEvidence.decision_maker_id == dm.id
                )
            ).all()
        )
    )
    return _serialize_dm(dm, ev_count)


@router.get("/decision-makers/{dm_id}/evidence", tags=["Decision-Makers"])
def get_decision_maker_evidence(dm_id: int, db: Session = Depends(get_db)):
    dm = db.get(DecisionMaker, dm_id)
    if dm is None:
        raise HTTPException(status_code=404, detail="Decision-maker not found")
    rows = list(
        db.scalars(
            select(DecisionMakerEvidence)
            .where(DecisionMakerEvidence.decision_maker_id == dm_id)
            .order_by(desc(DecisionMakerEvidence.discovered_at))
        ).all()
    )
    return [
        {
            "id": r.id,
            "decision_maker_id": r.decision_maker_id,
            "source_url": r.source_url,
            "source_domain": r.source_domain,
            "source_tier": r.source_tier,
            "evidence_excerpt": r.evidence_excerpt,
            "publication_date": r.publication_date,
            "date_verification_status": r.date_verification_status,
            "supports_current_role": r.supports_current_role,
            "discovered_at": r.discovered_at,
        }
        for r in rows
    ]


# ---------- Outreach Drafts (NO sending endpoints) ----------

@router.post("/outreach/generate", status_code=status.HTTP_201_CREATED, tags=["Outreach"])
def generate_outreach(payload: OutreachGenerateRequest, db: Session = Depends(get_db)):
    if payload.lead_id.upper().startswith("T") and payload.lead_id[1:].isdigit():
        raise HTTPException(
            status_code=400,
            detail="Synthetic benchmark fixtures cannot be used for outreach generation.",
        )
    lead = db.scalar(select(Lead).where(Lead.lead_id == payload.lead_id))
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")

    try:
        draft = generate_outreach_draft_for_lead(
            db,
            lead_id=payload.lead_id,
            decision_maker_id=payload.decision_maker_id,
            channel=payload.channel,
            allow_low_intent=payload.allow_low_intent,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _serialize_draft(draft)


@router.get("/outreach/drafts", tags=["Outreach"])
def list_outreach_drafts(
    lead_id: str | None = Query(default=None),
    account_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = select(OutreachDraft).order_by(desc(OutreachDraft.updated_at), desc(OutreachDraft.id))
    if lead_id:
        stmt = stmt.where(OutreachDraft.lead_id == lead_id)
    if account_id:
        stmt = stmt.where(OutreachDraft.account_id == account_id)
    return [_serialize_draft(d) for d in db.scalars(stmt).all()]


@router.get("/outreach/drafts/{draft_id}", tags=["Outreach"])
def get_outreach_draft(draft_id: int, db: Session = Depends(get_db)):
    d = db.get(OutreachDraft, draft_id)
    if d is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    return _serialize_draft(d)


@router.patch("/outreach/drafts/{draft_id}", tags=["Outreach"])
def update_outreach_draft(
    draft_id: int,
    payload: OutreachDraftUpdate,
    db: Session = Depends(get_db),
):
    d = db.get(OutreachDraft, draft_id)
    if d is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    d.subject = payload.subject
    d.body = payload.body
    d.draft_status = "Edited"
    d.updated_at = datetime.now(timezone.utc)
    db.add(d)
    db.commit()
    db.refresh(d)
    return _serialize_draft(d)


@router.post("/outreach/drafts/{draft_id}/approve", tags=["Outreach"])
def approve_outreach_draft(draft_id: int, db: Session = Depends(get_db)):
    d = db.get(OutreachDraft, draft_id)
    if d is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    d.draft_status = "Approved"
    d.approved_at = datetime.now(timezone.utc)
    d.updated_at = datetime.now(timezone.utc)
    db.add(d)
    db.commit()
    db.refresh(d)
    return _serialize_draft(d)


@router.post("/outreach/drafts/{draft_id}/reject", tags=["Outreach"])
def reject_outreach_draft(draft_id: int, db: Session = Depends(get_db)):
    d = db.get(OutreachDraft, draft_id)
    if d is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    d.draft_status = "Rejected"
    d.updated_at = datetime.now(timezone.utc)
    db.add(d)
    db.commit()
    db.refresh(d)
    return _serialize_draft(d)
