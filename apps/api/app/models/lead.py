from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class Lead(Base):
    __tablename__ = "leads"
    __table_args__ = (
        Index("ix_leads_intent_status", "intent_label", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    lead_id: Mapped[str] = mapped_column(String(48), unique=True, nullable=False, index=True)
    account_id: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("accounts.account_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    company_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    product_id: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("products.product_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    event_summary: Mapped[str] = mapped_column(Text, nullable=False)
    published_date: Mapped[str | None] = mapped_column(String(64), nullable=True)
    exact_source_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    intent_label: Mapped[str] = mapped_column(String(40), nullable=False, default="Needs review", index=True)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    buyer_role: Mapped[str | None] = mapped_column(String(160), nullable=True)
    verified_contact: Mapped[str | None] = mapped_column(String(255), nullable=True)
    outreach_draft: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="New", index=True)
    supporting_evidence_extract: Mapped[str | None] = mapped_column(Text, nullable=True)
    retrieved_date: Mapped[str | None] = mapped_column(String(64), nullable=True)
    # Deterministic SHA-256 deduplication fingerprint (company + canonical URL + normalized event)
    event_fingerprint: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
