from pydantic import ValidationError
import pytest
from app.repositories import create_discovery_run
from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import (
    BaseRelevanceFilter,
    BaseSearchProvider,
    ExtractedEvidence,
    FetchedSource,
    RelevanceAssessment,
    SearchResult,
)
from app.services.research.discovery_engine import execute_discovery_run
from app.services.research.evidence_extractor import (
    extract_published_date_from_html,
    extract_verbatim_quote,
)
from app.services.research.query_builder import build_research_queries
from app.services.research.source_policy import classify_source_domain


class FakeSearchProvider(BaseSearchProvider):
    provider_name = "fake-search"

    def __init__(self, hits_by_query=None, fail_on_substring: str | None = None):
        self.hits_by_query = hits_by_query or {}
        self.fail_on_substring = fail_on_substring

    def is_configured(self) -> bool:
        return True

    def search(self, query: str, max_results: int = 5) -> list[SearchResult]:
        if self.fail_on_substring and self.fail_on_substring.lower() in query.lower():
            raise RuntimeError("Simulated provider timeout")
        for key, hits in self.hits_by_query.items():
            if key.lower() in query.lower():
                return hits[:max_results]
        return []


class FakeFetcher:
    def __init__(self, pages: dict[str, FetchedSource]):
        self.pages = pages

    def fetch(self, url: str, fallback_title: str = "", known_date: str | None = None) -> FetchedSource:
        if url in self.pages:
            return self.pages[url]
        return FetchedSource(
            original_url=url,
            canonical_url=canonicalize_url(url),
            domain="example.com",
            title=fallback_title or "Untitled",
            text="",
            published_date=known_date,
            retrieved_date="2026-12-28",
            accessible=False,
            error="Not found in fake fetcher",
        )


class FakeRelevanceFilter(BaseRelevanceFilter):
    provider_name = "fake-llm"

    def __init__(self, relevant: bool = True, confidence: float = 0.88):
        self.relevant = relevant
        self.confidence = confidence

    def is_configured(self) -> bool:
        return True

    def evaluate(
        self,
        *,
        product_name: str,
        product_description: str,
        evidence: ExtractedEvidence,
        default_buyer_role: str,
    ) -> RelevanceAssessment:
        return RelevanceAssessment(
            is_relevant=self.relevant,
            event_summary=f"{evidence.company_name} hiring signal from {evidence.source_domain}",
            relevance_reason="Grounded in provided source extract.",
            confidence=self.confidence,
            missing_evidence=[],
            suggested_buyer_role=default_buyer_role,
        )


def test_query_generation_uses_workbook_context():
    queries = build_research_queries(
        company_name="Axis Bank",
        target_role="TA Head / Retail HR",
        research_angles="Frontline sales, service and graduate recruiting",
        product_id="P01",
        product_name="High-volume hiring",
        official_career_url="https://www.axis.bank.in/careers",
        reference_year=2026,
    )
    assert len(queries) >= 3
    assert any("Axis Bank" in q and "2026" in q for q in queries)
    assert any("site:axis.bank.in" in q for q in queries)
    assert any("Frontline sales" in q for q in queries)


def test_approved_source_policy_blocks_restricted_domains():
    ok_official, tier_official = classify_source_domain(
        "https://careers.icici.bank.in/CareerApplicant/career/job-listing/",
        "https://careers.icici.bank.in/CareerApplicant/career/job-listing/",
    )
    assert ok_official is True
    assert tier_official == "official_careers"

    ok_news, tier_news = classify_source_domain("https://economictimes.indiatimes.com/jobs")
    assert ok_news is True
    assert tier_news == "reputable_news"

    blocked_reddit, tier_reddit = classify_source_domain("https://www.reddit.com/r/jobs/post")
    assert blocked_reddit is False
    assert tier_reddit == "restricted_or_unreliable"

    blocked_sfd, _ = classify_source_domain("https://studyfordreams.in/axis-bank-recruitment-2026")
    blocked_fja, _ = classify_source_domain("https://freejobalertt.com/axis-bank-recruitment-2026")
    assert blocked_sfd is False
    assert blocked_fja is False


def test_canonical_url_and_evidence_extraction():
    u1 = canonicalize_url("https://www.axis.bank.in/careers/?utm_source=linkedin&ref=abc#why-axis")
    u2 = canonicalize_url("https://axis.bank.in/careers")
    assert u1 == u2

    html = '<html><head><meta property="article:published_time" content="2026-12-19T08:00:00Z"></head></html>'
    assert extract_published_date_from_html(html) == "2026-12-19"
    assert extract_published_date_from_html('<time datetime="2026-11-04T09:00:00Z">Nov 4</time>') == "2026-11-04"
    assert extract_published_date_from_html("<html><body>No date here</body></html>") is None

    quote = extract_verbatim_quote(
        "Company celebrated its anniversary. The bank announced bulk hiring for 500 branch sales roles."
    )
    assert "bulk hiring for 500 branch sales roles" in quote


def test_relevance_assessment_pydantic_validation():
    with pytest.raises(ValidationError):
        RelevanceAssessment(
            is_relevant=True,
            event_summary="Valid",
            relevance_reason="Valid",
            confidence=1.5,  # invalid > 1.0
        )


def test_provider_status_endpoint_never_leaks_secrets(seeded_client, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "tavily_api_key", "")
    monkeypatch.setattr(settings, "search_api_key", "")
    monkeypatch.setattr(settings, "groq_api_key", "")
    monkeypatch.setattr(settings, "llm_api_key", "")

    res = seeded_client.get("/api/discovery/providers/status")
    assert res.status_code == 200
    body = res.json()
    assert body["ready_for_live_research"] is False
    assert all("key" not in k.lower() and "secret" not in k.lower() for k in body.keys())


def test_full_mocked_discovery_pipeline_dedupe_and_missing_date(seeded_client, db_session):
    url = "https://www.axis.bank.in/careers/branch-drive"
    blocked_url = "https://www.reddit.com/r/india/rumor"

    search = FakeSearchProvider(
        hits_by_query={
            "Axis Bank": [
                SearchResult(title="Axis Bank Careers", url=url, snippet="Bulk hiring notice."),
                SearchResult(title="Rumor", url=blocked_url, snippet="Unverified rumor."),
            ]
        }
    )
    fetcher = FakeFetcher(
        pages={
            url: FetchedSource(
                original_url=url,
                canonical_url=canonicalize_url(url),
                domain="axis.bank.in",
                title="Axis Bank Hiring Drive",
                text="Axis Bank announced a recruitment drive for frontline branch sales roles.",
                published_date=None,  # missing date must NOT be invented
                retrieved_date="2026-12-28",
                accessible=True,
            )
        }
    )
    llm = FakeRelevanceFilter(relevant=True, confidence=0.91)

    run1 = create_discovery_run(db_session, product_id="P01", note="Mocked run 1")
    execute_discovery_run(
        db_session,
        run1,
        account_ids=["A01"],
        search_provider=search,
        relevance_filter=llm,
        page_fetcher=fetcher,
    )
    assert run1.status == "completed"
    assert run1.companies_processed == 1
    assert run1.sources_verified >= 1
    assert run1.relevant_signals == 1
    assert run1.rejected_signals >= 1  # blocked reddit source

    results = seeded_client.get(f"/api/discovery/runs/{run1.id}/results").json()
    assert len(results) == 1
    lead = results[0]
    assert lead["intent_label"] == "Needs review"  # provisional until Phase 4
    assert lead["published_date"] is None  # never invented
    assert lead["date_verified"] is False
    assert lead["classification_eligible"] is False
    assert "publication_date" in lead["missing_evidence"]
    assert lead["exact_source_url"] == url

    # Re-run must deduplicate cleanly
    run2 = create_discovery_run(db_session, product_id="P01", note="Mocked re-run")
    execute_discovery_run(
        db_session,
        run2,
        account_ids=["A01"],
        search_provider=search,
        relevance_filter=llm,
        page_fetcher=fetcher,
    )
    assert run2.relevant_signals == 0
    assert run2.duplicates_skipped >= 1


def test_llm_error_categories_tracked_in_run(seeded_client, db_session):
    from app.services.research.relevance_filter import LLMProviderError

    class FailingLLM(BaseRelevanceFilter):
        provider_name = "failing-llm"

        def __init__(self, category: str):
            self.category = category

        def is_configured(self) -> bool:
            return True

        def evaluate(self, **kwargs):
            raise LLMProviderError(self.category, f"Simulated {self.category}")

    url = "https://www.axis.bank.in/careers/notice"
    search = FakeSearchProvider(
        hits_by_query={"Axis Bank": [SearchResult(title="Notice", url=url, snippet="Hiring")]}
    )
    fetcher = FakeFetcher(
        pages={
            url: FetchedSource(
                original_url=url,
                canonical_url=canonicalize_url(url),
                domain="axis.bank.in",
                title="Axis Notice",
                text="Axis Bank hiring notice for branch sales.",
                published_date="2026-12-20",
                retrieved_date="2026-12-28",
                accessible=True,
            )
        }
    )

    run_rl = create_discovery_run(db_session, product_id="P01", note="Rate limit test")
    execute_discovery_run(
        db_session,
        run_rl,
        account_ids=["A01"],
        search_provider=search,
        relevance_filter=FailingLLM("rate_limited"),
        page_fetcher=fetcher,
    )
    assert run_rl.rate_limited_requests == 1
    assert run_rl.verified_dates_count == 1

    run_perm = create_discovery_run(db_session, product_id="P01", note="Permanent error test")
    execute_discovery_run(
        db_session,
        run_perm,
        account_ids=["A01"],
        search_provider=search,
        relevance_filter=FailingLLM("permanent_error"),
        page_fetcher=fetcher,
    )
    assert run_perm.permanent_provider_errors == 1


def test_discovery_partial_failure_and_empty_results(seeded_client, db_session):
    empty_search = FakeSearchProvider(hits_by_query={})
    run_empty = create_discovery_run(db_session, product_id="P01", note="Empty")
    execute_discovery_run(
        db_session,
        run_empty,
        account_ids=["A01"],
        search_provider=empty_search,
        relevance_filter=FakeRelevanceFilter(),
        page_fetcher=FakeFetcher({}),
    )
    assert run_empty.status == "completed"
    assert run_empty.signals_found == 0
    assert run_empty.relevant_signals == 0

    failing_search = FakeSearchProvider(fail_on_substring="Axis Bank")
    run_fail = create_discovery_run(db_session, product_id="P01", note="Fail")
    execute_discovery_run(
        db_session,
        run_fail,
        account_ids=["A01"],
        search_provider=failing_search,
        relevance_filter=FakeRelevanceFilter(),
        page_fetcher=FakeFetcher({}),
    )
    assert run_fail.status == "failed"
    assert run_fail.queries_executed >= 1


def test_safe_page_fetcher_skips_binary_pdf_and_strips_nul_bytes():
    import httpx
    from app.services.research.page_fetcher import SafePageFetcher

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith(".pdf"):
            return httpx.Response(
                200,
                headers={"content-type": "application/pdf"},
                content=b"%PDF-1.4\x00binary\x00data",
            )
        return httpx.Response(
            200,
            headers={"content-type": "text/html; charset=utf-8"},
            content=b"<html><title>Test\x00Bank</title><body>Hiring\x00now</body></html>",
        )

    client = httpx.Client(transport=httpx.MockTransport(handler))
    fetcher = SafePageFetcher(respect_robots=False, client=client)

    pdf_res = fetcher.fetch("https://example.com/recruitment.pdf")
    assert pdf_res.accessible is False
    assert "binary content-type" in (pdf_res.error or "").lower()

    html_res = fetcher.fetch("https://example.com/careers")
    assert html_res.accessible is True
    assert "\x00" not in html_res.title
    assert "\x00" not in html_res.text
