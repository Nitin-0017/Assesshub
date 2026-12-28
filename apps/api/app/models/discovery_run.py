from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class DiscoveryRun(Base):
    __tablename__ = "discovery_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("products.product_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="queued")
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    companies_processed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    queries_executed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    sources_found: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    sources_verified: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    verified_dates_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    signals_found: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    relevant_signals: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    classification_eligible_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duplicates_skipped: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rejected_signals: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rate_limited_requests: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    permanent_provider_errors: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    account_ids_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    errors_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    logs_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
