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


def test_identity_verifier_anaphoric_excerpt_and_outgoing_keyword():
    # Tier 2 reputable news where the short quote says "the private sector lender"
    # and the article headline explicitly names IDFC FIRST Bank -> Partially Verified
    st_partial, conf_partial = verify_decision_maker_identity(
        full_name="Pankaj Singh",
        current_title="Chief Human Resources Officer",
        company_name="IDFC FIRST Bank",
        expected_company="IDFC FIRST Bank",
        source_category="reputable_news",
        evidence_excerpt="The private sector lender has promoted long-time HR leader Pankaj Singh to Chief Human Resources Officer",
        source_title="IDFC FIRST Bank bets on internal talent, elevates Pankaj Singh as CHRO",
    )
    assert st_partial == "Partially Verified"
    assert conf_partial == 0.75

    # Tier 3 secondary source stays Unverified even with title match
    st_unv, conf_unv = verify_decision_maker_identity(
        full_name="Mini Mahindru Kathuria",
        current_title="Vice President – Human Resources",
        company_name="IDFC FIRST Bank",
        expected_company="IDFC FIRST Bank",
        source_category="secondary_source",
        evidence_excerpt="Mini Mahindru Kathuria to Vice President – Human Resources",
        source_title="IDFC FIRST Bank promotes Pankaj Singh",
    )
    assert st_unv == "Unverified"
    assert conf_unv is None

    # Deterministic "outgoing " keyword catches historical role even without LLM flag
    st_hist, _ = verify_decision_maker_identity(
        full_name="Adrian Andrade",
        current_title="Chief Human Resources Officer",
        company_name="IDFC FIRST Bank",
        expected_company="IDFC FIRST Bank",
        source_category="reputable_news",
        evidence_excerpt="Adrian Andrade, the bank's outgoing CHRO, moves into a strategic role",
        source_title="IDFC FIRST Bank elevates Pankaj Singh as CHRO",
        is_historical_role=False,
    )
    assert st_hist == "Historical Role"


def test_draft_validator_flags_real_your_name_placeholder():
    st, warns = validate_outreach_draft(
        channel="email",
        subject="Enhance campus recruiting",
        body=(
            "Hello Chief Human Resources Officer,\n\n"
            "I noticed IDFC FIRST Bank is recruiting from campus. Our high-volume hiring solution "
            "delivers role-mapped assessments and a mobile-first candidate experience that can "
            "streamline screening for your hiring team. Would you be open to a brief 15-minute call "
            "next week to explore how this could support your goals?\n\n"
            "Best regards,\n[Your Name]"
        ),
        company_name="IDFC FIRST Bank",
        evidence_references=["https://careers.idfcfirst.bank.in/in/en/faq"],
    )
    assert st == "needs_review"
    assert "Draft contains unresolved placeholder brackets." in warns


def test_agent_orchestrator_end_to_end_reuses_evidence_and_skips_duplicate_draft(db_session):
    from datetime import datetime, timezone
    from app.models import Account, Lead, Product
    from app.models.agent import AgentRun
    from app.models.phase6 import DecisionMaker, OutreachDraft
    from app.services.agent.orchestrator import run_agent_orchestrator
    from app.services.research.base_provider import BaseSearchProvider, SearchResult

    class EmptySearch(BaseSearchProvider):
        def is_configured(self) -> bool:
            return True

        def search(self, query: str, max_results: int = 3) -> list[SearchResult]:
            return []

    db_session.add(Product(product_id="P01", product_name="High-volume hiring", description="Bulk hiring"))
    db_session.add(
        Account(
            account_id="A04",
            company_name="IDFC FIRST Bank",
            target_role="Head of Talent Acquisition",
            research_angles="campus hiring",
            official_career_url="https://careers.idfcfirst.bank.in",
        )
    )
    db_session.add(
        Lead(
            lead_id="L006",
            account_id="A04",
            company_name="IDFC FIRST Bank",
            product_id="P01",
            event_summary="Official campus hiring FAQ",
            published_date="2026-12-10",
            exact_source_url="https://careers.idfcfirst.bank.in/in/en/faq",
            intent_label="Warm",
            reason="Verified",
            classification_eligible=True,
            date_verified=True,
            event_fingerprint="fp-l006-test",
        )
    )
    db_session.add(
        DecisionMaker(
            account_id="A04",
            full_name="Pankaj Singh",
            normalized_name="pankaj singh",
            current_title="Chief Human Resources Officer",
            company_name="IDFC FIRST Bank",
            identity_verification_status="Partially Verified",
            contact_verification_status="public_profile_only",
        )
    )
    run = AgentRun(
        product_id="P01",
        status="pending",
        selected_accounts_json='["A04"]',
        total_accounts=1,
        max_research_rounds=1,
        max_queries_per_account=1,
        started_at=datetime.now(timezone.utc),
    )
    db_session.add(run)
    db_session.commit()

    # First run generates 1 email draft via deterministic fallback (use_llm_planner=False)
    done1 = run_agent_orchestrator(
        db_session,
        run.id,
        search_provider=EmptySearch(),
        use_llm_planner=False,
        include_decision_makers=True,
        include_outreach=True,
    )
    assert done1.status == "completed"
    assert db_session.query(OutreachDraft).filter_by(lead_id="L006", channel="email").count() == 1

    # Second run skips duplicate draft
    run2 = AgentRun(
        product_id="P01",
        status="pending",
        selected_accounts_json='["A04"]',
        total_accounts=1,
        max_research_rounds=1,
        max_queries_per_account=1,
        started_at=datetime.now(timezone.utc),
    )
    db_session.add(run2)
    db_session.commit()
    done2 = run_agent_orchestrator(
        db_session,
        run2.id,
        search_provider=EmptySearch(),
        use_llm_planner=False,
        include_decision_makers=True,
        include_outreach=True,
    )
    assert done2.status == "completed"
    assert db_session.query(OutreachDraft).filter_by(lead_id="L006", channel="email").count() == 1
