from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.agent import AgentStep


def record_agent_step(
    db: Session,
    *,
    agent_run_id: int,
    step_number: int,
    action: str,
    decision_reason: str,
    account_id: str | None = None,
    tool_name: str | None = None,
    input_summary: str | None = None,
    output_summary: str | None = None,
    status: str = "completed",
    error_message: str | None = None,
) -> AgentStep:
    now = datetime.now(timezone.utc)
    step = AgentStep(
        agent_run_id=agent_run_id,
        account_id=account_id,
        step_number=step_number,
        action=action,
        tool_name=tool_name,
        decision_reason=decision_reason[:500],
        input_summary=(input_summary or "")[:600] or None,
        output_summary=(output_summary or "")[:600] or None,
        status=status,
        started_at=now,
        completed_at=now,
        error_message=(error_message or "")[:500] or None,
    )
    db.add(step)
    db.commit()
    db.refresh(step)
    return step
