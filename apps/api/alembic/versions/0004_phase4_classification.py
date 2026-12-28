"""Phase 4 classification, history, and benchmark evaluation tables

Revision ID: 0004_phase4_classification
Revises: 0003_phase36_reliability
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0004_phase4_classification"
down_revision: Union[str, None] = "0003_phase36_reliability"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "signal_classifications",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("lead_id", sa.String(length=48), sa.ForeignKey("leads.lead_id", ondelete="CASCADE"), nullable=False),
        sa.Column("intent_label", sa.String(length=40), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False, server_default="0"),
        sa.Column("eligibility_status", sa.String(length=32), nullable=False),
        sa.Column("eligibility_reasons_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("source_category", sa.String(length=64), nullable=False, server_default="secondary_source"),
        sa.Column("reporting_period", sa.String(length=64), nullable=True),
        sa.Column("date_verification_method", sa.String(length=64), nullable=False, server_default="unverified"),
        sa.Column("matched_rules_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("reasoning", sa.Text(), nullable=False),
        sa.Column("ai_reasoning", sa.Text(), nullable=True),
        sa.Column("missing_evidence_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("risk_flags_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("recommended_next_action", sa.Text(), nullable=False),
        sa.Column("used_llm", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("llm_error", sa.Text(), nullable=True),
        sa.Column("classification_version", sa.String(length=40), nullable=False, server_default="phase4-v1"),
        sa.Column("classified_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_signal_classifications_lead_id", "signal_classifications", ["lead_id"])
    op.create_index("ix_signal_classifications_intent_label", "signal_classifications", ["intent_label"])

    op.create_table(
        "account_classifications",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="CASCADE"), nullable=False),
        sa.Column("product_id", sa.String(length=32), nullable=False, server_default="P01"),
        sa.Column("intent_label", sa.String(length=40), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False, server_default="0"),
        sa.Column("supporting_signal_ids_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("matched_rules_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("missing_evidence_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("reasoning", sa.Text(), nullable=False),
        sa.Column("classification_version", sa.String(length=40), nullable=False, server_default="phase4-v1"),
        sa.Column("classified_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_account_classifications_account_id", "account_classifications", ["account_id"])
    op.create_index("ix_account_classifications_intent_label", "account_classifications", ["intent_label"])

    op.create_table(
        "benchmark_runs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("total_cases", sa.Integer(), nullable=False),
        sa.Column("correct", sa.Integer(), nullable=False),
        sa.Column("incorrect", sa.Integer(), nullable=False),
        sa.Column("needs_review_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("excluded_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("accuracy", sa.Float(), nullable=False),
        sa.Column("macro_precision", sa.Float(), nullable=False),
        sa.Column("macro_recall", sa.Float(), nullable=False),
        sa.Column("macro_f1", sa.Float(), nullable=False),
        sa.Column("weighted_f1", sa.Float(), nullable=False),
        sa.Column("per_class_json", sa.Text(), nullable=False),
        sa.Column("labels_json", sa.Text(), nullable=False),
        sa.Column("confusion_matrix_json", sa.Text(), nullable=False),
        sa.Column("classification_version", sa.String(length=40), nullable=False, server_default="phase4-v1"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "benchmark_case_results",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("run_id", sa.Integer(), sa.ForeignKey("benchmark_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("fixture_id", sa.String(length=32), nullable=False),
        sa.Column("fictional_account", sa.String(length=200), nullable=False),
        sa.Column("expected_label", sa.String(length=40), nullable=False),
        sa.Column("predicted_label", sa.String(length=40), nullable=False),
        sa.Column("correct", sa.Boolean(), nullable=False),
        sa.Column("matched_rules_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("reasoning", sa.Text(), nullable=False),
        sa.Column("age_days", sa.Integer(), nullable=True),
        sa.Column("evidence_quality", sa.String(length=80), nullable=False, server_default=""),
    )
    op.create_index("ix_benchmark_case_results_run_id", "benchmark_case_results", ["run_id"])


def downgrade() -> None:
    op.drop_index("ix_benchmark_case_results_run_id", table_name="benchmark_case_results")
    op.drop_table("benchmark_case_results")
    op.drop_table("benchmark_runs")
    op.drop_index("ix_account_classifications_intent_label", table_name="account_classifications")
    op.drop_index("ix_account_classifications_account_id", table_name="account_classifications")
    op.drop_table("account_classifications")
    op.drop_index("ix_signal_classifications_intent_label", table_name="signal_classifications")
    op.drop_index("ix_signal_classifications_lead_id", table_name="signal_classifications")
    op.drop_table("signal_classifications")
