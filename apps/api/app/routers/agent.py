import json
from datetime import datetime, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, get_db
from app.models import Account, Product
from app.models.agent import AgentAccountRun, AgentRun, AgentStep
from app.services.agent.orchestrator import run_agent_orchestrator
from app.services.agent.schemas import (
    AgentAccountRunOut,
    AgentRunCreate,
    AgentRunOut,
    AgentStepOut,
)


router = APIRouter(prefix="/api/agent", tags=["Agent"])


def _serialize_run(r: AgentRun) -> AgentRunOut:
    return AgentRunOut(
        id=r.id,
        product_id=r.product_id,
        status=r.status,
        selected_accounts=json.loads(r.selected_accounts_json or "[]"),
        max_research_rounds=r.max_research_rounds,
        max_queries_per_account=r.max_queries_per_account,
        started_at=r.started_at,
        completed_at=r.completed_at,
        total_accounts=r.total_accounts,
        completed_accounts=r.completed_accounts,
        total_search_calls=r.total_search_calls,
        total_llm_calls=r.total_llm_calls,
        total_evidence_discovered=r.total_evidence_discovered,
        total_eligible_evidence=r.total_eligible_evidence,
        total_duplicates_skipped=r.total_duplicates_skipped,
        total_errors=r.total_errors,
        current_account_id=r.current_account_id,
        current_action=r.current_action,
        stop_reason=r.stop_reason,
    )


def _run_in_background(run_id: int) -> None:
    """
    MVP execution via FastAPI BackgroundTasks.
    Limitation: single-process in-memory execution; not a durable distributed job queue.
    """
    db = SessionLocal()
    try:
        run_agent_orchestrator(db, run_id)
    finally:
        db.close()


@router.post("/runs", response_model=AgentRunOut, status_code=status.HTTP_201_CREATED)
def start_agent_run(
    payload: AgentRunCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    product = db.scalar(select(Product).where(Product.product_id == payload.product_id))
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown product_id: {payload.product_id}",
        )

    unique_account_ids = list(dict.fromkeys(payload.account_ids))
    found_accounts = list(
        db.scalars(select(Account).where(Account.account_id.in_(unique_account_ids))).all()
    )
    found_ids = {a.account_id for a in found_accounts}
    missing = [aid for aid in unique_account_ids if aid not in found_ids]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown account_ids: {', '.join(missing)}",
        )

    # Prevent accidental concurrent duplicate runs for identical scope
    active_states = ("pending", "planning", "researching", "validating", "classifying", "aggregating")
    existing_active = list(
        db.scalars(
            select(AgentRun).where(
                AgentRun.product_id == payload.product_id,
                AgentRun.status.in_(active_states),
            )
        ).all()
    )
    for other in existing_active:
        if set(json.loads(other.selected_accounts_json or "[]")) == set(unique_account_ids):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Active agent run #{other.id} already running for the same scope.",
            )

    run = AgentRun(
        product_id=payload.product_id,
        status="pending",
        selected_accounts_json=json.dumps(unique_account_ids),
        max_research_rounds=payload.max_research_rounds,
        max_queries_per_account=payload.max_queries_per_account,
        total_accounts=len(unique_account_ids),
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    background_tasks.add_task(_run_in_background, run.id)
    return _serialize_run(run)


@router.get("/runs", response_model=list[AgentRunOut])
def list_agent_runs(db: Session = Depends(get_db)):
    rows = list(db.scalars(select(AgentRun).order_by(desc(AgentRun.started_at), desc(AgentRun.id))).all())
    return [_serialize_run(r) for r in rows]


@router.get("/runs/{run_id}", response_model=AgentRunOut)
def get_agent_run(run_id: int, db: Session = Depends(get_db)):
    row = db.get(AgentRun, run_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent run not found")
    return _serialize_run(row)


@router.get("/runs/{run_id}/steps", response_model=list[AgentStepOut])
def get_agent_run_steps(run_id: int, db: Session = Depends(get_db)):
    row = db.get(AgentRun, run_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent run not found")
    steps = list(
        db.scalars(
            select(AgentStep)
            .where(AgentStep.agent_run_id == run_id)
            .order_by(AgentStep.step_number)
        ).all()
    )
    return steps


@router.get("/runs/{run_id}/accounts", response_model=list[AgentAccountRunOut])
def get_agent_run_accounts(run_id: int, db: Session = Depends(get_db)):
    row = db.get(AgentRun, run_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent run not found")
    acc_runs = list(
        db.scalars(
            select(AgentAccountRun)
            .where(AgentAccountRun.agent_run_id == run_id)
            .order_by(AgentAccountRun.id)
        ).all()
    )
    return acc_runs


@router.post("/runs/{run_id}/cancel", response_model=AgentRunOut)
def cancel_agent_run(run_id: int, db: Session = Depends(get_db)):
    row = db.get(AgentRun, run_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent run not found")
    if row.status not in ("completed", "partial", "failed", "cancelled"):
        row.status = "cancelled"
        row.completed_at = datetime.now(timezone.utc)
        row.stop_reason = "Cancellation requested by user."
        db.commit()
        db.refresh(row)
    return _serialize_run(row)
