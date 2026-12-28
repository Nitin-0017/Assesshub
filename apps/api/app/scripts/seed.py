"""
Idempotent seed script for docs/AssessHub_Project_1_Starter_Data_Pack.xlsx.

Reads:
- Products sheet (6 products: P01-P06)
- Targets sheet (10 accounts: A01-A10)
- Test Signals sheet (12 synthetic fixtures: T01-T12)

IMPORTANT:
Synthetic fixtures are NEVER inserted into the live 'leads' table.
"""

from pathlib import Path
from openpyxl import load_workbook
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import ROOT_DIR, settings
from app.core.database import SessionLocal
from app.models import Account, Product, TestSignal


def _clean_str(value: object) -> str:
    return str(value).strip() if value is not None else ""


def _parse_int_or_none(value: object) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(float(str(value).strip()))
    except ValueError:
        return None


def seed_workbook(db: Session, workbook_path: str | Path | None = None) -> dict[str, int]:
    path = Path(workbook_path or settings.workbook_path)
    if not path.is_absolute() and not path.exists():
        candidate = ROOT_DIR / path
        if candidate.exists():
            path = candidate
    if not path.exists():
        raise FileNotFoundError(f"Starter workbook not found at: {path}")

    wb = load_workbook(path, data_only=True)
    counts = {"products": 0, "accounts": 0, "test_signals": 0}

    # 1. Seed Products (headers row 5, data from row 6, columns B..G)
    ws_products = wb["Products"]
    for row in ws_products.iter_rows(min_row=6, values_only=True):
        product_id = _clean_str(row[1]) if len(row) > 1 else ""
        if not product_id:
            continue
        product_name = _clean_str(row[2])
        customer_challenge = _clean_str(row[3]) or None
        description = _clean_str(row[4])
        likely_buyer = _clean_str(row[5]) or None
        source_url = _clean_str(row[6]) or None

        existing = db.scalar(select(Product).where(Product.product_id == product_id))
        if existing is None:
            db.add(
                Product(
                    product_id=product_id,
                    product_name=product_name,
                    description=description,
                    customer_challenge=customer_challenge,
                    likely_buyer=likely_buyer,
                    source_url=source_url,
                )
            )
            counts["products"] += 1
        else:
            existing.product_name = product_name
            existing.description = description
            existing.customer_challenge = customer_challenge
            existing.likely_buyer = likely_buyer
            existing.source_url = source_url

    # 2. Seed Accounts (Targets sheet: headers row 5, data from row 6, columns B..G)
    ws_targets = wb["Targets"]
    for row in ws_targets.iter_rows(min_row=6, values_only=True):
        account_id = _clean_str(row[1]) if len(row) > 1 else ""
        if not account_id:
            continue
        company_name = _clean_str(row[2])
        sector = _clean_str(row[3]) or "Banking"
        target_role = _clean_str(row[4])
        research_angles = _clean_str(row[5]) or None
        official_career_url = _clean_str(row[6]) or None

        existing = db.scalar(select(Account).where(Account.account_id == account_id))
        if existing is None:
            db.add(
                Account(
                    account_id=account_id,
                    company_name=company_name,
                    sector=sector,
                    target_role=target_role,
                    research_angles=research_angles,
                    official_career_url=official_career_url,
                )
            )
            counts["accounts"] += 1
        else:
            existing.company_name = company_name
            existing.sector = sector
            existing.target_role = target_role
            existing.research_angles = research_angles
            existing.official_career_url = official_career_url

    # 3. Seed Test Signals (headers row 5, data from row 6, columns B..H)
    ws_signals = wb["Test Signals"]
    for row in ws_signals.iter_rows(min_row=6, values_only=True):
        fixture_id = _clean_str(row[1]) if len(row) > 1 else ""
        if not fixture_id:
            continue
        fictional_account = _clean_str(row[2])
        age_days = _parse_int_or_none(row[3])
        simulated_evidence_text = _clean_str(row[4])
        evidence_quality = _clean_str(row[5])
        expected_label = _clean_str(row[6])
        expected_reason = _clean_str(row[7])

        existing = db.scalar(select(TestSignal).where(TestSignal.fixture_id == fixture_id))
        if existing is None:
            db.add(
                TestSignal(
                    fixture_id=fixture_id,
                    fictional_account=fictional_account,
                    age_days=age_days,
                    simulated_evidence_text=simulated_evidence_text,
                    evidence_quality=evidence_quality,
                    expected_label=expected_label,
                    expected_reason=expected_reason,
                )
            )
            counts["test_signals"] += 1
        else:
            existing.fictional_account = fictional_account
            existing.age_days = age_days
            existing.simulated_evidence_text = simulated_evidence_text
            existing.evidence_quality = evidence_quality
            existing.expected_label = expected_label
            existing.expected_reason = expected_reason

    db.commit()
    return counts


def main() -> None:
    db = SessionLocal()
    try:
        inserted = seed_workbook(db)
        print(
            f"Seed complete. Newly inserted -> "
            f"products: {inserted['products']}, "
            f"accounts: {inserted['accounts']}, "
            f"test_signals: {inserted['test_signals']}"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
