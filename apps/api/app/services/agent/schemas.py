from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


AgentAction = Literal[
    "get_existing_evidence",
    "search_public_signals",
    "validate_evidence",
    "classify_evidence",
    "aggregate_account_intelligence",
    "stop_research",
]

AgentRunStatus = Literal[
    "pending",
    "planning",
    "researching",
    "validating",
    "classifying",
    "aggregating",
    "completed",
    "partial",
    "failed",
    "cancelled",
]


class AgentPlanDecision(BaseModel):
    action: AgentAction
    reason: str = Field(min_length=3, max_length=500)
    search_query: str | None = Field(default=None, max_length=300)
    expected_signal: str | None = Field(default=None, max_length=120)
    should_continue: bool = True


class AgentRunCreate(BaseModel):
    product_id: str = Field(default="P01", min_length=1, max_length=32)
    account_ids: list[str] = Field(min_length=1, max_length=10)
    max_research_rounds: int = Field(default=3, ge=1, le=5)
    max_queries_per_account: int = Field(default=5, ge=1, le=8)


class AgentRunOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: str
    status: str
    selected_accounts: list[str]
    max_research_rounds: int
    max_queries_per_account: int
    started_at: datetime
    completed_at: datetime | None = None
    total_accounts: int
    completed_accounts: int
    total_search_calls: int
    total_llm_calls: int
    total_evidence_discovered: int
    total_eligible_evidence: int
    total_duplicates_skipped: int
    total_errors: int
    current_account_id: str | None = None
    current_action: str | None = None
    stop_reason: str | None = None


class AgentAccountRunOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_run_id: int
    account_id: str
    research_rounds: int
    queries_executed: int
    search_calls: int
    llm_calls: int
    evidence_discovered: int
    duplicates_skipped: int
    final_intent: str | None = None
    final_evidence_status: str | None = None
    stop_reason: str | None = None
    status: str


class AgentStepOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_run_id: int
    account_id: str | None = None
    step_number: int
    action: str
    tool_name: str | None = None
    decision_reason: str
    input_summary: str | None = None
    output_summary: str | None = None
    status: str
    started_at: datetime
    completed_at: datetime | None = None
    error_message: str | None = None
