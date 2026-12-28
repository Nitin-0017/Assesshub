from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class SignalClassification(Base):
    __tablename__ = "signal_classifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    lead_id: Mapped[str] = mapped_column(
        String(48),
        ForeignKey("leads.lead_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    intent_label: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    eligibility_status: Mapped[str] = mapped_column(String(32), nullable=False)
    eligibility_reasons_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    source_category: Mapped[str] = mapped_column(String(64), nullable=False, default="secondary_source")
    reporting_period: Mapped[str | None] = mapped_column(String(64), nullable=True)
    date_verification_method: Mapped[str] = mapped_column(String(64), nullable=False, default="unverified")
    date_verification_status: Mapped[str | None] = mapped_column(String(40), nullable=True)
    signal_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    matched_rules_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    ai_reasoning: Mapped[str | None] = mapped_column(Text, nullable=True)
    missing_evidence_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    risk_flags_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    recommended_next_action: Mapped[str] = mapped_column(Text, nullable=False)
    used_llm: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    llm_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    classification_version: Mapped[str] = mapped_column(String(40), nullable=False, default="phase4-v1")
    classified_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class AccountClassification(Base):
    __tablename__ = "account_classifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    account_id: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("accounts.account_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[str] = mapped_column(String(32), nullable=False, default="P01")
    intent_label: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    evidence_status: Mapped[str | None] = mapped_column(String(48), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    supporting_signal_ids_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    matched_rules_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    missing_evidence_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    classification_version: Mapped[str] = mapped_column(String(40), nullable=False, default="phase4-v1")
    classified_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class BenchmarkRun(Base):
    __tablename__ = "benchmark_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    total_cases: Mapped[int] = mapped_column(Integer, nullable=False)
    correct: Mapped[int] = mapped_column(Integer, nullable=False)
    incorrect: Mapped[int] = mapped_column(Integer, nullable=False)
    needs_review_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    excluded_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    accuracy: Mapped[float] = mapped_column(Float, nullable=False)
    macro_precision: Mapped[float] = mapped_column(Float, nullable=False)
    macro_recall: Mapped[float] = mapped_column(Float, nullable=False)
    macro_f1: Mapped[float] = mapped_column(Float, nullable=False)
    weighted_f1: Mapped[float] = mapped_column(Float, nullable=False)
    per_class_json: Mapped[str] = mapped_column(Text, nullable=False)
    labels_json: Mapped[str] = mapped_column(Text, nullable=False)
    confusion_matrix_json: Mapped[str] = mapped_column(Text, nullable=False)
    classification_version: Mapped[str] = mapped_column(String(40), nullable=False, default="phase4-v1")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class BenchmarkCaseResult(Base):
    __tablename__ = "benchmark_case_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    run_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("benchmark_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    fixture_id: Mapped[str] = mapped_column(String(32), nullable=False)
    fictional_account: Mapped[str] = mapped_column(String(200), nullable=False)
    expected_label: Mapped[str] = mapped_column(String(40), nullable=False)
    predicted_label: Mapped[str] = mapped_column(String(40), nullable=False)
    correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    matched_rules_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    age_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    evidence_quality: Mapped[str] = mapped_column(String(80), nullable=False, default="")
