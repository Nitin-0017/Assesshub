"""Phase 3.6 reliability, evidence eligibility, and observability counters

Revision ID: 0003_phase36_reliability
Revises: 0002_phase3_research_engine
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0003_phase36_reliability"
down_revision: Union[str, None] = "0002_phase3_research_engine"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("leads", sa.Column("date_verified", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column(
        "leads",
        sa.Column("classification_eligible", sa.Boolean(), nullable=False, server_default=sa.false()),
    )

    op.add_column(
        "discovery_runs",
        sa.Column("verified_dates_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "discovery_runs",
        sa.Column("classification_eligible_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "discovery_runs",
        sa.Column("rate_limited_requests", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "discovery_runs",
        sa.Column("permanent_provider_errors", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("discovery_runs", "permanent_provider_errors")
    op.drop_column("discovery_runs", "rate_limited_requests")
    op.drop_column("discovery_runs", "classification_eligible_count")
    op.drop_column("discovery_runs", "verified_dates_count")

    op.drop_column("leads", "classification_eligible")
    op.drop_column("leads", "date_verified")
