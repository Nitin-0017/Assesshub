from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class DecisionMaker(Base):
    __tablename__ = "decision_makers"
    __table_args__ = (
        UniqueConstraint("account_id", "normalized_name", name="uq_dm_account_normalized_name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    account_id: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("accounts.account_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    normalized_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    current_title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    role_category: Mapped[str] = mapped_column(String(80), nullable=False, default="primary")
    seniority_level: Mapped[str | None] = mapped_column(String(80), nullable=True)
    company_name: Mapped[str] = mapped_column(String(200), nullable=False)
    professional_profile_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Never guessed or pattern-generated — remains NULL unless publicly verified
    business_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_verification_status: Mapped[str] = mapped_column(
        String(48), nullable=False, default="no_public_email"
    )
    identity_verification_status: Mapped[str] = mapped_column(
        String(48), nullable=False, default="Unverified", index=True
    )
    verification_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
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


class DecisionMakerEvidence(Base):
    __tablename__ = "decision_maker_evidence"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    decision_maker_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("decision_makers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    source_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    normalized_url: Mapped[str] = mapped_column(String(1000), nullable=False, index=True)
    source_domain: Mapped[str] = mapped_column(String(200), nullable=False)
    source_tier: Mapped[str] = mapped_column(String(64), nullable=False, default="secondary_source")
    evidence_excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    publication_date: Mapped[str | None] = mapped_column(String(64), nullable=True)
    date_verification_status: Mapped[str] = mapped_column(
        String(40), nullable=False, default="missing"
    )
    supports_current_role: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    discovered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class DecisionMakerDiscoveryRun(Base):
    __tablename__ = "decision_maker_discovery_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    agent_run_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("agent_runs.id", ondelete="SET NULL"),
        nullable=True,
    )
    account_id: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("accounts.account_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[str] = mapped_column(String(32), nullable=False, default="P01")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="completed")
    search_calls: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    discovered_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    verified_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    stop_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class OutreachDraft(Base):
    __tablename__ = "outreach_drafts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    account_id: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("accounts.account_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    lead_id: Mapped[str | None] = mapped_column(
        String(48),
        ForeignKey("leads.lead_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    decision_maker_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("decision_makers.id", ondelete="SET NULL"),
        nullable=True,
    )
    product_id: Mapped[str] = mapped_column(String(32), nullable=False, default="P01")
    channel: Mapped[str] = mapped_column(String(32), nullable=False, default="email")
    subject: Mapped[str | None] = mapped_column(String(300), nullable=True)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    personalization_summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    evidence_references_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    warnings_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    validation_status: Mapped[str] = mapped_column(String(32), nullable=False, default="valid")
    # Never includes 'Sent' — no automatic sending exists in AssessHub
    draft_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="Generated", index=True
    )
    generated_by_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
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
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
