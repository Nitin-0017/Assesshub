from sqlalchemy import Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class TestSignal(Base):
    """
    Synthetic benchmark fixtures from the workbook's 'Test Signals' sheet.
    Strictly isolated from the live 'leads' table.
    """

    __tablename__ = "test_signals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    fixture_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    fictional_account: Mapped[str] = mapped_column(String(200), nullable=False)
    age_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    simulated_evidence_text: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_quality: Mapped[str] = mapped_column(String(80), nullable=False)
    expected_label: Mapped[str] = mapped_column(String(40), nullable=False)
    expected_reason: Mapped[str] = mapped_column(Text, nullable=False)
