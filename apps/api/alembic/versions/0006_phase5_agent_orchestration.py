"""Phase 5 autonomous AI lead intelligence agent orchestration tables

Revision ID: 0006_phase5_agent_orchestration
Revises: 0005_phase4_5_evidence_audit
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0006_phase5_agent_orchestration"
down_revision: Union[str, None] = "0005_phase4_5_evidence_audit"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "agent_runs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("product_id", sa.String(length=32), sa.ForeignKey("products.product_id", ondelete="RESTRICT"), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
        sa.Column("selected_accounts_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("max_research_rounds", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("max_queries_per_account", sa.Integer(), nullable=False, server_default="5"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("total_accounts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("completed_accounts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_search_calls", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_llm_calls", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_evidence_discovered", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_eligible_evidence", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_duplicates_skipped", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_errors", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("current_account_id", sa.String(length=32), nullable=True),
        sa.Column("current_action", sa.String(length=120), nullable=True),
        sa.Column("stop_reason", sa.Text(), nullable=True),
    )
    op.create_index("ix_agent_runs_product_id", "agent_runs", ["product_id"])
    op.create_index("ix_agent_runs_status", "agent_runs", ["status"])

    op.create_table(
        "agent_account_runs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("agent_run_id", sa.Integer(), sa.ForeignKey("agent_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="CASCADE"), nullable=False),
        sa.Column("research_rounds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("queries_executed", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("search_calls", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("llm_calls", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("evidence_discovered", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("duplicates_skipped", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("final_intent", sa.String(length=40), nullable=True),
        sa.Column("final_evidence_status", sa.String(length=48), nullable=True),
        sa.Column("stop_reason", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
    )
    op.create_index("ix_agent_account_runs_run_id", "agent_account_runs", ["agent_run_id"])
    op.create_index("ix_agent_account_runs_account_id", "agent_account_runs", ["account_id"])

    op.create_table(
        "agent_steps",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("agent_run_id", sa.Integer(), sa.ForeignKey("agent_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("account_id", sa.String(length=32), nullable=True),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=64), nullable=False),
        sa.Column("tool_name", sa.String(length=64), nullable=True),
        sa.Column("decision_reason", sa.Text(), nullable=False),
        sa.Column("input_summary", sa.Text(), nullable=True),
        sa.Column("output_summary", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False, default="completed"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
    )
    op.create_index("ix_agent_steps_run_id", "agent_steps", ["agent_run_id"])
    op.create_index("ix_agent_steps_account_id", "agent_steps", ["account_id"])


def downgrade() -> None:
    op.drop_index("ix_agent_steps_account_id", table_name="agent_steps")
    op.drop_index("ix_agent_steps_run_id", table_name="agent_steps")
    op.drop_table("agent_steps")
    op.drop_index("ix_agent_account_runs_account_id", table_name="agent_account_runs")
    op.drop_index("ix_agent_account_runs_run_id", table_name="agent_account_runs")
    op.drop_table("agent_account_runs")
    op.drop_index("ix_agent_runs_status", table_name="agent_runs")
    op.drop_index("ix_agent_runs_product_id", table_name="agent_runs")
    op.drop_table("agent_runs")
