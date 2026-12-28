import json
import pytest
from app.models.agent import AgentRun
from app.services.agent.evidence_evaluator import evaluate_account_evidence_sufficiency
from app.services.agent.orchestrator import run_agent_orchestrator
from app.services.agent.planner import plan_next_action
from app.services.agent.tool_registry import DisallowedToolError, ToolRegistry
from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import FetchedSource, SearchResult
from app.services.research.mock_providers import MockPageFetcher, MockSearchProvider


def test_tool_registry_blocks_unapproved_tools():
    reg = ToolRegistry()
    with pytest.raises(DisallowedToolError):
        reg.register("shell_exec", lambda: None)
    with pytest.raises(DisallowedToolError):
        reg.invoke("drop_database")


def test_evidence_sufficiency_reuses_qualified_evidence():
    suff = evaluate_account_evidence_sufficiency(
        [{"intent_label": "Warm", "classification_eligible": True, "published_date": "2026-12-10"}]
    )
    assert suff.is_sufficient is True

    suff_missing = evaluate_account_evidence_sufficiency(
        [{"intent_label": "Needs Review", "classification_eligible": False, "published_date": None}]
    )
    assert suff_missing.is_sufficient is False
    assert "verified_publication_date" in suff_missing.missing_gaps


def test_deterministic_fallback_planner_avoids_repeats():
    d1, used_llm = plan_next_action(
        company_name="Axis Bank",
        product_name="High-volume hiring",
        missing_gaps=["verified_publication_date"],
        executed_queries=[],
        round_num=1,
        use_llm=False,
    )
    assert used_llm is False
    assert d1.action == "search_public_signals"
    assert d1.search_query is not None

    d2, _ = plan_next_action(
        company_name="Axis Bank",
        product_name="High-volume hiring",
        missing_gaps=["verified_publication_date"],
        executed_queries=[d1.search_query],
        round_num=2,
        use_llm=False,
    )
    assert d2.search_query != d1.search_query


def test_orchestrator_bounded_run_and_existing_evidence_reuse(seeded_client, db_session):
    # Pre-insert a qualified Warm lead for A04
    r = seeded_client.post(
        "/api/leads",
        json={
            "account_id": "A04",
            "company_name": "IDFC FIRST Bank",
            "product_id": "P01",
            "event_summary": "Official campus recruitment drive announced",
            "published_date": "2026-12-10",
            "exact_source_url": "https://careers.idfcfirst.bank.in/in/en/faq",
            "intent_label": "Warm",
            "reason": "Verified",
        },
    )
    assert r.status_code == 201
    # Mark eligible directly for reuse test
    from app.models import Lead
    lead = db_session.query(Lead).filter_by(account_id="A04").first()
    lead.classification_eligible = True
    lead.date_verified = True
    db_session.commit()

    run = AgentRun(
        product_id="P01",
        status="pending",
        selected_accounts_json=json.dumps(["A04"]),
        max_research_rounds=2,
        max_queries_per_account=3,
        total_accounts=1,
    )
    db_session.add(run)
    db_session.commit()

    fake_search = MockSearchProvider(hits_by_query={})
    run_agent_orchestrator(
        db_session,
        run.id,
        search_provider=fake_search,
        page_fetcher=MockPageFetcher({}),
        use_llm_planner=False,
    )
    assert run.status == "completed"
    assert run.total_search_calls == 0  # Reused qualified evidence!


def test_orchestrator_discovers_and_stops_within_budget(seeded_client, db_session):
    url = "https://www.axis.bank.in/careers/drive-2026"
    search = MockSearchProvider(
        hits_by_query={
            "Axis Bank": [SearchResult(title="Drive", url=url, snippet="Bulk hiring.")]
        }
    )
    fetcher = MockPageFetcher(
        pages={
            url: FetchedSource(
                original_url=url,
                canonical_url=canonicalize_url(url),
                domain="axis.bank.in",
                title="Axis Bulk Hiring Drive",
                text="Axis Bank announced a mass recruitment drive for branch sales roles.",
                published_date="2026-12-20",
                retrieved_date="2026-12-28",
                accessible=True,
            )
        }
    )
    run = AgentRun(
        product_id="P01",
        status="pending",
        selected_accounts_json=json.dumps(["A01"]),
        max_research_rounds=3,
        max_queries_per_account=3,
        total_accounts=1,
    )
    db_session.add(run)
    db_session.commit()

    run_agent_orchestrator(
        db_session,
        run.id,
        search_provider=search,
        page_fetcher=fetcher,
        use_llm_planner=False,
    )
    assert run.status == "completed"
    assert run.total_search_calls == 1
    assert run.total_evidence_discovered == 1
    assert run.total_eligible_evidence == 1


def test_agent_api_validation_and_cancel(seeded_client):
    bad_prod = seeded_client.post(
        "/api/agent/runs",
        json={"product_id": "NOPE", "account_ids": ["A01"]},
    )
    assert bad_prod.status_code == 404

    bad_acc = seeded_client.post(
        "/api/agent/runs",
        json={"product_id": "P01", "account_ids": ["BAD"]},
    )
    assert bad_acc.status_code == 404

    missing = seeded_client.get("/api/agent/runs/99999")
    assert missing.status_code == 404
