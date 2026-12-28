"""Phase 6 decision makers, evidence, discovery runs, and outreach drafts

Revision ID: 0007_phase6_decision_makers_outreach
Revises: 0006_phase5_agent_orchestration
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0007_phase6_dm_outreach"
down_revision: Union[str, None] = "0006_phase5_agent_orchestration"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "decision_makers",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="CASCADE"), nullable=False),
        sa.Column("full_name", sa.String(length=200), nullable=False),
        sa.Column("normalized_name", sa.String(length=200), nullable=False),
        sa.Column("current_title", sa.String(length=200), nullable=True),
        sa.Column("role_category", sa.String(length=80), nullable=False, server_default="primary"),
        sa.Column("seniority_level", sa.String(length=80), nullable=True),
        sa.Column("company_name", sa.String(length=200), nullable=False),
        sa.Column("professional_profile_url", sa.String(length=500), nullable=True),
        sa.Column("business_email", sa.String(length=255), nullable=True),
        sa.Column("contact_verification_status", sa.String(length=48), nullable=False, server_default="no_public_email"),
        sa.Column("identity_verification_status", sa.String(length=48), nullable=False, server_default="Unverified"),
        sa.Column("verification_confidence", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("account_id", "normalized_name", name="uq_dm_account_normalized_name"),
    )
    op.create_index("ix_decision_makers_account_id", "decision_makers", ["account_id"])
    op.create_index("ix_decision_makers_normalized_name", "decision_makers", ["normalized_name"])
    op.create_index("ix_decision_makers_verification", "decision_makers", ["identity_verification_status"])

    op.create_table(
        "decision_maker_evidence",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("decision_maker_id", sa.Integer(), sa.ForeignKey("decision_makers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("source_url", sa.String(length=1000), nullable=False),
        sa.Column("normalized_url", sa.String(length=1000), nullable=False),
        sa.Column("source_domain", sa.String(length=200), nullable=False),
        sa.Column("source_tier", sa.String(length=64), nullable=False, server_default="secondary_source"),
        sa.Column("evidence_excerpt", sa.Text(), nullable=False),
        sa.Column("publication_date", sa.String(length=64), nullable=True),
        sa.Column("date_verification_status", sa.String(length=40), nullable=False, server_default="missing"),
        sa.Column("supports_current_role", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("discovered_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_dm_evidence_dm_id", "decision_maker_evidence", ["decision_maker_id"])
    op.create_index("ix_dm_evidence_norm_url", "decision_maker_evidence", ["normalized_url"])

    op.create_table(
        "decision_maker_discovery_runs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("agent_run_id", sa.Integer(), sa.ForeignKey("agent_runs.id", ondelete="SET NULL"), nullable=True),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="CASCADE"), nullable=False),
        sa.Column("product_id", sa.String(length=32), nullable=False, server_default="P01"),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="completed"),
        sa.Column("search_calls", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("discovered_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("verified_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("stop_reason", sa.Text(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_dm_disc_runs_account_id", "decision_maker_discovery_runs", ["account_id"])

    op.create_table(
        "outreach_drafts",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="CASCADE"), nullable=False),
        sa.Column("lead_id", sa.String(length=48), sa.ForeignKey("leads.lead_id", ondelete="SET NULL"), nullable=True),
        sa.Column("decision_maker_id", sa.Integer(), sa.ForeignKey("decision_makers.id", ondelete="SET NULL"), nullable=True),
        sa.Column("product_id", sa.String(length=32), nullable=False, server_default="P01"),
        sa.Column("channel", sa.String(length=32), nullable=False, server_default="email"),
        sa.Column("subject", sa.String(length=300), nullable=True),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("personalization_summary", sa.Text(), nullable=False, server_default=""),
        sa.Column("evidence_references_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("warnings_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("validation_status", sa.String(length=32), nullable=False, server_default="valid"),
        sa.Column("draft_status", sa.String(length=32), nullable=False, server_default="Generated"),
        sa.Column("generated_by_model", sa.String(length=120), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_outreach_drafts_account_id", "outreach_drafts", ["account_id"])
    op.create_index("ix_outreach_drafts_lead_id", "outreach_drafts", ["lead_id"])
    op.create_index("ix_outreach_drafts_status", "outreach_drafts", ["draft_status"])


def downgrade() -> None:
    op.drop_index("ix_outreach_drafts_status", table_name="outreach_drafts")
    op.drop_index("ix_outreach_drafts_lead_id", table_name="outreach_drafts")
    op.drop_index("ix_outreach_drafts_account_id", table_name="outreach_drafts")
    op.drop_table("outreach_drafts")
    op.drop_index("ix_dm_disc_runs_account_id", table_name="decision_maker_discovery_runs")
    op.drop_table("decision_maker_discovery_runs")
    op.drop_index("ix_dm_evidence_norm_url", table_name="decision_maker_evidence")
    op.drop_index("ix_dm_evidence_dm_id", table_name="decision_maker_evidence")
    op.drop_table("decision_maker_evidence")
    op.drop_index("ix_decision_makers_verification", table_name="decision_makers")
    op.drop_index("ix_decision_makers_normalized_name", table_name="decision_makers")
    op.drop_index("ix_decision_makers_account_id", table_name="decision_makers")
    op.drop_table("decision_makers")
