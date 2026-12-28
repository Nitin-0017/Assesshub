"""Phase 4.5 evidence audit status, signal type, and nullable confidence

Revision ID: 0005_phase4_5_evidence_audit
Revises: 0004_phase4_classification
Create Date: 2026-12-28
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0005_phase4_5_evidence_audit"
down_revision: Union[str, None] = "0004_phase4_classification"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "signal_classifications",
        sa.Column("date_verification_status", sa.String(length=40), nullable=True),
    )
    op.add_column(
        "signal_classifications",
        sa.Column("signal_type", sa.String(length=64), nullable=True),
    )
    op.alter_column(
        "signal_classifications",
        "confidence",
        existing_type=sa.Float(),
        nullable=True,
    )

    op.add_column(
        "account_classifications",
        sa.Column("evidence_status", sa.String(length=48), nullable=True),
    )
    op.alter_column(
        "account_classifications",
        "confidence",
        existing_type=sa.Float(),
        nullable=True,
    )


def downgrade() -> None:
    op.alter_column(
        "account_classifications",
        "confidence",
        existing_type=sa.Float(),
        nullable=False,
        server_default="0",
    )
    op.drop_column("account_classifications", "evidence_status")

    op.alter_column(
        "signal_classifications",
        "confidence",
        existing_type=sa.Float(),
        nullable=False,
        server_default="0",
    )
    op.drop_column("signal_classifications", "signal_type")
    op.drop_column("signal_classifications", "date_verification_status")
