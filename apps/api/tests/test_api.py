from app.scripts.seed import seed_workbook
from app.services.dedupe import compute_event_fingerprint


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["phase"] == "phase-3-ai-research-engine"


def test_workbook_seed_counts_and_idempotency(seeded_client, db_session):
    accounts = seeded_client.get("/api/accounts").json()
    products = seeded_client.get("/api/products").json()
    fixtures = seeded_client.get("/api/evaluation/fixtures").json()
    leads_resp = seeded_client.get("/api/leads").json()

    assert len(accounts) == 10
    assert len(products) == 6
    assert len(fixtures) == 12
    assert {f["fixture_id"] for f in fixtures} == {f"T{i:02d}" for i in range(1, 13)}
    # Synthetic fixtures must never be seeded into live leads
    assert leads_resp["total"] == 0
    assert leads_resp["items"] == []

    # Re-running seed must be idempotent
    inserted_again = seed_workbook(db_session)
    assert inserted_again == {"products": 0, "accounts": 0, "test_signals": 0}


def test_classifier_input_endpoint_excludes_expected_labels(seeded_client):
    res = seeded_client.get("/api/evaluation/fixtures/inputs")
    assert res.status_code == 200
    rows = res.json()
    assert len(rows) == 12
    for row in rows:
        assert "expected_label" not in row
        assert "expected_reason" not in row
        assert "fixture_id" in row
        assert "simulated_evidence_text" in row


def test_empty_leads_and_dashboard_summary(seeded_client):
    summary = seeded_client.get("/api/dashboard/summary").json()
    assert summary["accounts_total"] == 10
    assert summary["products_total"] == 6
    assert summary["leads_total"] == 0
    assert summary["qualified_leads"] == 0
    assert summary["evaluation_fixtures_total"] == 12


def test_lead_create_retrieve_status_search_and_filter(seeded_client):
    payload_a = {
        "account_id": "A01",
        "company_name": "Axis Bank",
        "product_id": "P01",
        "event_summary": "Public notice seeking online assessment platform for branch sales",
        "published_date": "2026-12-20",
        "exact_source_url": "https://www.axis.bank.in/careers",
        "intent_label": "Hot",
        "reason": "Direct assessment platform requirement",
        "buyer_role": "TA Head",
        "status": "New",
    }
    payload_b = {
        "account_id": "A02",
        "company_name": "ICICI Bank",
        "product_id": "P04",
        "event_summary": "Campus recruitment cohort announced for graduate trainees",
        "published_date": "2026-12-18",
        "exact_source_url": "https://careers.icici.bank.in/campus",
        "intent_label": "Warm",
        "reason": "Relevant campus drive without explicit vendor tender",
        "buyer_role": "Campus Hiring Head",
        "status": "Reviewed",
    }

    r1 = seeded_client.post("/api/leads", json=payload_a)
    r2 = seeded_client.post("/api/leads", json=payload_b)
    assert r1.status_code == 201
    assert r2.status_code == 201

    lead_id = r1.json()["lead_id"]
    fetched = seeded_client.get(f"/api/leads/{lead_id}")
    assert fetched.status_code == 200
    assert fetched.json()["company_name"] == "Axis Bank"

    # Update status
    patched = seeded_client.patch(f"/api/leads/{lead_id}/status", json={"status": "Outreach Ready"})
    assert patched.status_code == 200
    assert patched.json()["status"] == "Outreach Ready"

    # Filter by intent
    hot = seeded_client.get("/api/leads?intent=Hot").json()
    assert hot["total"] == 1
    assert hot["items"][0]["company_name"] == "Axis Bank"

    # Search
    searched = seeded_client.get("/api/leads?search=graduate").json()
    assert searched["total"] == 1
    assert searched["items"][0]["company_name"] == "ICICI Bank"


def test_deterministic_duplicate_prevention(seeded_client):
    fp1 = compute_event_fingerprint(
        "Axis Bank",
        "https://www.axis.bank.in/careers/?utm_source=linkedin",
        "Branch sales hiring drive!",
    )
    fp2 = compute_event_fingerprint(
        "  axis   bank ",
        "https://axis.bank.in/careers",
        "branch sales hiring drive",
    )
    assert fp1 == fp2

    body = {
        "company_name": "Axis Bank",
        "event_summary": "Branch sales hiring drive",
        "exact_source_url": "https://www.axis.bank.in/careers/?utm_source=newsletter",
        "intent_label": "Warm",
        "reason": "Test deduplication",
    }
    first = seeded_client.post("/api/leads", json=body)
    assert first.status_code == 201

    dup = seeded_client.post(
        "/api/leads",
        json={
            **body,
            "company_name": "  axis bank ",
            "exact_source_url": "https://axis.bank.in/careers",
        },
    )
    assert dup.status_code == 409
    assert dup.json()["detail"]["existing_lead_id"] == first.json()["lead_id"]

    # Only 1 record exists
    assert seeded_client.get("/api/leads").json()["total"] == 1


def test_discovery_run_fails_honestly_without_credentials(seeded_client, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "tavily_api_key", "")
    monkeypatch.setattr(settings, "search_api_key", "")
    monkeypatch.setattr(settings, "groq_api_key", "")
    monkeypatch.setattr(settings, "llm_api_key", "")

    res = seeded_client.post(
        "/api/discovery/runs",
        json={"product_id": "P01", "note": "Verify missing credential error"},
    )
    assert res.status_code == 503
    detail = res.json()["detail"]
    assert detail["status"] == "failed"
    assert "SEARCH_API_KEY" in detail["message"]

    run_id = detail["run_id"]
    run = seeded_client.get(f"/api/discovery/runs/{run_id}").json()
    assert run["status"] == "failed"
    assert run["companies_processed"] == 0
    assert run["signals_found"] == 0

    logs = seeded_client.get(f"/api/discovery/runs/{run_id}/logs").json()
    assert len(logs) >= 1
    assert logs[0]["level"] == "error"


def test_invalid_request_validation(seeded_client):
    bad_lead = seeded_client.post("/api/leads", json={"company_name": "", "reason": "x"})
    assert bad_lead.status_code == 422

    missing = seeded_client.get("/api/leads/NO-SUCH-ID")
    assert missing.status_code == 404

    bad_status = seeded_client.patch(
        "/api/leads/L001/status",
        json={"status": "InvalidStatus"},
    )
    assert bad_status.status_code == 422
