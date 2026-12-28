from datetime import date
from app.services.classification.aggregation import aggregate_account_intent
from app.services.classification.benchmark_evaluator import run_benchmark_evaluation
from app.services.classification.classification_engine import classify_signal
from app.services.classification.eligibility_engine import evaluate_evidence_eligibility
from app.services.research.source_policy import classify_source_domain


def test_source_policy_blocks_phase37_questionable_domains():
    for bad_url in (
        "https://www.placement-officer.com/2026/06/idfc.html",
        "https://www.jobshint.in/2026/02/federal-bank.html",
        "https://resumegyani.com/company-resume/bandhan-bank",
        "https://technicalgovernmentjobstudy.com/bandhan",
        "https://getmereferred.com/job-listing/yes-bank",
        "https://www.scribd.com/document/123/federal",
        "https://studyfordreams.in/axis-bank",
        "https://freejobalertt.com/axis-bank",
    ):
        allowed, category = classify_source_domain(bad_url)
        assert allowed is False, f"Expected blocked: {bad_url}"
        assert category == "restricted_or_unreliable"

    ok_official, cat_official = classify_source_domain(
        "https://www.ujjivansfb.bank.in/press-release/new-branches",
        "https://www.ujjivansfb.bank.in/careers-home",
    )
    assert ok_official is True
    assert cat_official == "official_publication"

    ok_news, cat_news = classify_source_domain("https://bfsi.economictimes.indiatimes.com/news/1")
    assert ok_news is True
    assert cat_news == "reputable_news"


def test_eligibility_engine_checks():
    ref = date(2026, 12, 28)

    # Valid recent official evidence
    elig_ok = evaluate_evidence_eligibility(
        company_name="Axis Bank",
        event_summary="Mass recruitment drive announced",
        evidence_text="Official announcement of branch hiring drive.",
        source_url="https://www.axis.bank.in/careers/drive",
        official_career_url="https://www.axis.bank.in/careers",
        published_date="2026-12-20",
        retrieved_at="2026-12-28",
        reference_date=ref,
    )
    assert elig_ok.eligible is True
    assert elig_ok.reason_codes == ["ELIGIBLE"]

    # Future date excluded
    elig_future = evaluate_evidence_eligibility(
        company_name="RBL Bank",
        event_summary="Hiring signal",
        evidence_text="RBL hiring.",
        source_url="https://www.reveliolabs.com/companies/rbl-bank",
        published_date="2026-12-31",
        reference_date=ref,
    )
    assert elig_future.eligible is False
    assert elig_future.status == "excluded"
    assert "FUTURE_DATE" in elig_future.reason_codes

    # Missing date -> needs_review (never uses retrieved_at!)
    elig_missing = evaluate_evidence_eligibility(
        company_name="Axis Bank",
        event_summary="Campus stats",
        evidence_text="19000 + Campus & Academia hires",
        source_url="https://www.axis.bank.in/careers",
        official_career_url="https://www.axis.bank.in/careers",
        published_date=None,
        retrieved_at="2026-12-28",
        reference_date=ref,
    )
    assert elig_missing.eligible is False
    assert elig_missing.status == "needs_review"
    assert elig_missing.publication_date is None
    assert "MISSING_PUBLICATION_DATE" in elig_missing.reason_codes

    # Duplicate excluded
    elig_dup = evaluate_evidence_eligibility(
        company_name="Axis Bank",
        event_summary="Duplicate",
        evidence_text="Same event",
        source_url="https://www.axis.bank.in/careers",
        is_duplicate=True,
    )
    assert elig_dup.status == "excluded"
    assert "DUPLICATE_EVIDENCE" in elig_dup.reason_codes


def test_stale_evidence_classified_low_not_hot():
    res = classify_signal(
        lead_id="L-OLD",
        company_name="IndusInd Bank",
        event_summary="Old recruitment drive announcement",
        evidence_text="IndusInd Bank mass recruitment notice.",
        source_url="https://www.affairscloud.com/jobs/indusind-bank",
        published_date="2020-05-06",
        use_llm=False,
    )
    assert res.intent_label == "Low"
    assert "RULE_STALE_OR_CLOSED" in res.rule_evaluation.matched_rules


def test_account_aggregation_ignores_excluded_and_flags_conflict():
    agg = aggregate_account_intent(
        [
            {"lead_id": "L1", "intent_label": "Excluded", "confidence": None, "matched_rules": [], "missing_evidence": []},
            {"lead_id": "L2", "intent_label": "Warm", "confidence": 0.75, "matched_rules": ["RULE_WARM_BRANCH_EXPANSION"], "missing_evidence": []},
            {"lead_id": "L3", "intent_label": "Low", "confidence": 0.6, "matched_rules": ["RULE_STALE_OR_CLOSED"], "missing_evidence": []},
        ]
    )
    assert agg["intent_label"] == "Warm"
    assert agg["evidence_status"] == "Qualified"
    assert "L1" not in agg["supporting_signal_ids"]
    assert "Conflicting" in agg["reasoning"]

    # No signals discovered -> Not classified, confidence=None
    agg_empty = aggregate_account_intent([])
    assert agg_empty["intent_label"] == "Not classified"
    assert agg_empty["evidence_status"] == "No Signals Discovered"
    assert agg_empty["confidence"] is None

    # All signals excluded -> Not classified, All Evidence Excluded, confidence=None
    agg_excl = aggregate_account_intent(
        [{"lead_id": "LX", "intent_label": "Excluded", "confidence": None, "matched_rules": [], "missing_evidence": []}]
    )
    assert agg_excl["intent_label"] == "Not classified"
    assert agg_excl["evidence_status"] == "All Evidence Excluded"
    assert agg_excl["confidence"] is None


def test_benchmark_t01_to_t12_and_api(seeded_client):
    res = seeded_client.post("/api/evaluation/benchmark-runs")
    assert res.status_code == 201
    run = res.json()
    assert run["total_cases"] == 12
    assert run["accuracy"] >= 0.9
    assert len(run["confusion_matrix"]) == 5
    assert len(run["per_class"]) == 5

    cases = seeded_client.get(f"/api/evaluation/benchmark-runs/{run['id']}/cases").json()
    assert len(cases) == 12
    by_id = {c["fixture_id"]: c for c in cases}
    assert by_id["T01"]["predicted_label"] == "Hot"
    assert by_id["T02"]["predicted_label"] == "Hot"
    assert by_id["T09"]["predicted_label"] == "Needs Review"
    assert by_id["T10"]["predicted_label"] == "Excluded"
    assert by_id["T11"]["predicted_label"] == "Low"
    assert by_id["T12"]["predicted_label"] == "Low"


def test_classification_endpoints_on_live_lead_shape(seeded_client):
    created = seeded_client.post(
        "/api/leads",
        json={
            "account_id": "A01",
            "company_name": "Axis Bank",
            "product_id": "P01",
            "event_summary": "Official RFP seeking assessment vendor for branch sales hiring",
            "published_date": "2026-12-20",
            "exact_source_url": "https://www.axis.bank.in/careers/rfp",
            "intent_label": "Needs review",
            "reason": "Provisional",
        },
    )
    assert created.status_code == 201
    lead_id = created.json()["lead_id"]

    elig = seeded_client.get(f"/api/classification/eligibility/{lead_id}")
    assert elig.status_code == 200
    assert elig.json()["status"] == "eligible"

    cls_res = seeded_client.post(f"/api/classification/leads/{lead_id}?use_llm=false")
    assert cls_res.status_code == 200
    assert cls_res.json()["intent_label"] == "Hot"

    acc_res = seeded_client.post("/api/classification/accounts/A01?product_id=P01&use_llm=false")
    assert acc_res.status_code == 200
    assert acc_res.json()["intent_label"] == "Hot"

    history = seeded_client.get("/api/classification/accounts/A01/history").json()
    assert len(history) == 1
