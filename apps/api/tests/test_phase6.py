from app.services.decision_makers.contact_policy import validate_public_business_email
from app.services.decision_makers.deduplication import normalize_person_name
from app.services.decision_makers.identity_verifier import verify_decision_maker_identity
from app.services.decision_makers.role_targeting import get_target_roles
from app.services.outreach.draft_validator import validate_outreach_draft
from app.services.outreach.outreach_service import check_outreach_eligibility


def test_role_targeting_uses_product_mapping():
    p01 = get_target_roles("P01")
    p04 = get_target_roles("P04")
    p06 = get_target_roles("P06")
    assert "Head of Talent Acquisition" in p01["primary"]
    assert "Campus Hiring Head" in p04["primary"]
    assert "Head of Learning and Development" in p06["primary"]
    assert get_target_roles("UNKNOWN")["primary"] == []


def test_contact_policy_rejects_guessed_and_personal_emails():
    # Guessed email not in source text -> rejected
    email, status = validate_public_business_email(
        "john.doe@axisbank.com",
        source_text="Official press release announcing branch expansion.",
    )
    assert email is None
    assert status == "rejected_private_contact"

    # Personal email domain -> rejected
    email_p, status_p = validate_public_business_email(
        "hr.lead@gmail.com",
        source_text="Contact hr.lead@gmail.com",
    )
    assert email_p is None
    assert status_p == "rejected_private_contact"

    # Verbatim business email in source text -> accepted
    email_ok, status_ok = validate_public_business_email(
        "careers@idfcfirst.bank.in",
        source_text="Reach our recruitment desk at careers@idfcfirst.bank.in for details.",
    )
    assert email_ok == "careers@idfcfirst.bank.in"
    assert status_ok == "verified_public_email"


def test_identity_verification_statuses():
    assert normalize_person_name("Mr. Rajesh Kumar") == "rajesh kumar"

    s_ver, c_ver = verify_decision_maker_identity(
        full_name="Priya Nair",
        current_title="Head of Talent Acquisition",
        company_name="IDFC FIRST Bank",
        expected_company="IDFC FIRST Bank",
        source_category="official_company",
        evidence_excerpt="Priya Nair serves as Head of Talent Acquisition at IDFC FIRST Bank.",
    )
    assert s_ver == "Verified"
    assert c_ver == 0.9

    s_hist, c_hist = verify_decision_maker_identity(
        full_name="Amit Sharma",
        current_title="Head of HR",
        company_name="Axis Bank",
        expected_company="Axis Bank",
        source_category="reputable_news",
        evidence_excerpt="Amit Sharma, former Head of HR at Axis Bank, stepped down.",
    )
    assert s_hist == "Historical Role"
    assert c_hist is None


def test_outreach_eligibility_and_validator():
    ok_warm, _ = check_outreach_eligibility(intent_label="Warm", classification_eligible=True)
    assert ok_warm is True
    ok_excl, _ = check_outreach_eligibility(intent_label="Excluded", classification_eligible=False)
    assert ok_excl is False
    ok_low, _ = check_outreach_eligibility(intent_label="Low", classification_eligible=True)
    assert ok_low is False
    ok_low_override, _ = check_outreach_eligibility(
        intent_label="Low", classification_eligible=True, allow_low_intent=True
    )
    assert ok_low_override is True

    # Invalid unverified email inside draft
    st_bad, warn_bad = validate_outreach_draft(
        channel="email",
        subject="Hello",
        body="Hello, reach me or guessed@bank.com regarding IDFC FIRST hiring.",
        company_name="IDFC FIRST Bank",
        evidence_references=["https://careers.idfcfirst.bank.in/in/en/faq"],
    )
    assert st_bad == "invalid"
    assert any("Unverified email" in w for w in warn_bad)

    # Placeholder leakage flagged
    st_ph, _ = validate_outreach_draft(
        channel="linkedin_note",
        subject=None,
        body="Hi [Name], noticed IDFC FIRST update. Open to connecting?",
        company_name="IDFC FIRST Bank",
        evidence_references=["https://careers.idfcfirst.bank.in/in/en/faq"],
    )
    assert st_ph == "needs_review"


def test_outreach_api_rejects_synthetic_fixtures_and_supports_review_flow(seeded_client, db_session):
    # Reject synthetic fixture IDs
    bad = seeded_client.post("/api/outreach/generate", json={"lead_id": "T01", "channel": "email"})
    assert bad.status_code == 400

    # Create eligible Warm lead
    r = seeded_client.post(
        "/api/leads",
        json={
            "account_id": "A04",
            "company_name": "IDFC FIRST Bank",
            "product_id": "P01",
            "event_summary": "Official campus recruitment update",
            "published_date": "2026-12-10",
            "exact_source_url": "https://careers.idfcfirst.bank.in/in/en/faq",
            "intent_label": "Warm",
            "reason": "Verified",
        },
    )
    lead_id = r.json()["lead_id"]
    from app.models import Lead
    row = db_session.query(Lead).filter_by(lead_id=lead_id).first()
    row.classification_eligible = True
    db_session.commit()

    # Generate via deterministic fallback (disable LLM key via monkeypatch in real CI; here test approve/reject)
    gen = seeded_client.post(
        "/api/outreach/generate",
        json={"lead_id": lead_id, "channel": "email"},
    )
    assert gen.status_code == 201
    draft_id = gen.json()["id"]
    assert gen.json()["draft_status"] in ("Generated", "Needs Review")

    # Edit, approve, reject
    edited = seeded_client.patch(
        f"/api/outreach/drafts/{draft_id}",
        json={"subject": "Updated subject", "body": "Hello team at IDFC FIRST, quick updated draft body for review."},
    )
    assert edited.status_code == 200
    assert edited.json()["draft_status"] == "Edited"

    approved = seeded_client.post(f"/api/outreach/drafts/{draft_id}/approve")
    assert approved.status_code == 200
    assert approved.json()["draft_status"] == "Approved"
    assert approved.json()["approved_at"] is not None

    rejected = seeded_client.post(f"/api/outreach/drafts/{draft_id}/reject")
    assert rejected.status_code == 200
    assert rejected.json()["draft_status"] == "Rejected"
