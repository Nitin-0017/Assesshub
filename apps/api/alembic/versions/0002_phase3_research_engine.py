"""Phase 3 research engine fields for discovery_runs and leads

Revision ID: 0002_phase3_research_engine
Revises: 0001_initial_schema
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0002_phase3_research_engine"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # discovery_runs extensions
    op.add_column("discovery_runs", sa.Column("queries_executed", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("discovery_runs", sa.Column("sources_found", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("discovery_runs", sa.Column("sources_verified", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("discovery_runs", sa.Column("relevant_signals", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("discovery_runs", sa.Column("rejected_signals", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("discovery_runs", sa.Column("account_ids_json", sa.Text(), nullable=True))
    op.add_column("discovery_runs", sa.Column("errors_json", sa.Text(), nullable=True))
    op.add_column("discovery_runs", sa.Column("logs_json", sa.Text(), nullable=True))

    # leads extensions
    op.add_column("leads", sa.Column("discovery_run_id", sa.Integer(), nullable=True))
    op.add_column("leads", sa.Column("source_title", sa.String(length=400), nullable=True))
    op.add_column("leads", sa.Column("source_domain", sa.String(length=200), nullable=True))
    op.add_column("leads", sa.Column("canonical_url", sa.String(length=1000), nullable=True))
    op.add_column("leads", sa.Column("confidence", sa.Float(), nullable=True))
    op.add_column("leads", sa.Column("missing_evidence_json", sa.Text(), nullable=True))
    op.create_index("ix_leads_discovery_run_id", "leads", ["discovery_run_id"])


def downgrade() -> None:
    op.drop_index("ix_leads_discovery_run_id", table_name="leads")
    op.drop_column("leads", "missing_evidence_json")
    op.drop_column("leads", "confidence")
    op.drop_column("leads", "canonical_url")
    op.drop_column("leads", "source_domain")
    op.drop_column("leads", "source_title")
    op.drop_column("leads", "discovery_run_id")

    op.drop_column("discovery_runs", "logs_json")
    op.drop_column("discovery_runs", "errors_json")
    op.drop_column("discovery_runs", "account_ids_json")
    op.drop_column("discovery_runs", "rejected_signals")
    op.drop_column("discovery_runs", "relevant_signals")
    op.drop_column("discovery_runs", "sources_verified")
    op.drop_column("discovery_runs", "sources_found")
    op.drop_column("discovery_runs", "queries_executed")
