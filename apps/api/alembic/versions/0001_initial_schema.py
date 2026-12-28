"""Initial schema for AssessHub Intelligence Phase 2

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "accounts",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("account_id", sa.String(length=32), nullable=False),
        sa.Column("company_name", sa.String(length=200), nullable=False),
        sa.Column("sector", sa.String(length=120), nullable=False, server_default="Banking"),
        sa.Column("target_role", sa.String(length=160), nullable=False),
        sa.Column("research_angles", sa.Text(), nullable=True),
        sa.Column("official_career_url", sa.String(length=500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("account_id", name="uq_accounts_account_id"),
    )
    op.create_index("ix_accounts_id", "accounts", ["id"])
    op.create_index("ix_accounts_account_id", "accounts", ["account_id"])
    op.create_index("ix_accounts_company_name", "accounts", ["company_name"])

    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("product_id", sa.String(length=32), nullable=False),
        sa.Column("product_name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("customer_challenge", sa.Text(), nullable=True),
        sa.Column("likely_buyer", sa.String(length=160), nullable=True),
        sa.Column("source_url", sa.String(length=500), nullable=True),
        sa.UniqueConstraint("product_id", name="uq_products_product_id"),
    )
    op.create_index("ix_products_id", "products", ["id"])
    op.create_index("ix_products_product_id", "products", ["product_id"])

    op.create_table(
        "leads",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("lead_id", sa.String(length=48), nullable=False),
        sa.Column("account_id", sa.String(length=32), sa.ForeignKey("accounts.account_id", ondelete="SET NULL"), nullable=True),
        sa.Column("company_name", sa.String(length=200), nullable=False),
        sa.Column("product_id", sa.String(length=32), sa.ForeignKey("products.product_id", ondelete="SET NULL"), nullable=True),
        sa.Column("event_summary", sa.Text(), nullable=False),
        sa.Column("published_date", sa.String(length=64), nullable=True),
        sa.Column("exact_source_url", sa.String(length=1000), nullable=True),
        sa.Column("intent_label", sa.String(length=40), nullable=False, server_default="Needs review"),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("buyer_role", sa.String(length=160), nullable=True),
        sa.Column("verified_contact", sa.String(length=255), nullable=True),
        sa.Column("outreach_draft", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=40), nullable=False, server_default="New"),
        sa.Column("supporting_evidence_extract", sa.Text(), nullable=True),
        sa.Column("retrieved_date", sa.String(length=64), nullable=True),
        sa.Column("event_fingerprint", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("lead_id", name="uq_leads_lead_id"),
        sa.UniqueConstraint("event_fingerprint", name="uq_leads_event_fingerprint"),
    )
    op.create_index("ix_leads_id", "leads", ["id"])
    op.create_index("ix_leads_lead_id", "leads", ["lead_id"])
    op.create_index("ix_leads_company_name", "leads", ["company_name"])
    op.create_index("ix_leads_intent_label", "leads", ["intent_label"])
    op.create_index("ix_leads_status", "leads", ["status"])
    op.create_index("ix_leads_event_fingerprint", "leads", ["event_fingerprint"])
    op.create_index("ix_leads_intent_status", "leads", ["intent_label", "status"])

    op.create_table(
        "discovery_runs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("product_id", sa.String(length=32), sa.ForeignKey("products.product_id", ondelete="SET NULL"), nullable=True),
        sa.Column("status", sa.String(length=40), nullable=False, server_default="pending_ai_backend"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("companies_processed", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("signals_found", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("duplicates_skipped", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("note", sa.Text(), nullable=True),
    )
    op.create_index("ix_discovery_runs_id", "discovery_runs", ["id"])
    op.create_index("ix_discovery_runs_product_id", "discovery_runs", ["product_id"])

    op.create_table(
        "test_signals",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("fixture_id", sa.String(length=32), nullable=False),
        sa.Column("fictional_account", sa.String(length=200), nullable=False),
        sa.Column("age_days", sa.Integer(), nullable=True),
        sa.Column("simulated_evidence_text", sa.Text(), nullable=False),
        sa.Column("evidence_quality", sa.String(length=80), nullable=False),
        sa.Column("expected_label", sa.String(length=40), nullable=False),
        sa.Column("expected_reason", sa.Text(), nullable=False),
        sa.UniqueConstraint("fixture_id", name="uq_test_signals_fixture_id"),
    )
    op.create_index("ix_test_signals_id", "test_signals", ["id"])
    op.create_index("ix_test_signals_fixture_id", "test_signals", ["fixture_id"])


def downgrade() -> None:
    op.drop_table("test_signals")
    op.drop_table("discovery_runs")
    op.drop_table("leads")
    op.drop_table("products")
    op.drop_table("accounts")
