"""
Deterministic mock providers for automated TESTING ONLY.

These classes must never be wired into production discovery endpoints
or presented as live public-source research.
"""

from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import (
    BaseRelevanceFilter,
    BaseSearchProvider,
    ExtractedEvidence,
    FetchedSource,
    RelevanceAssessment,
    SearchResult,
)


class MockSearchProvider(BaseSearchProvider):
    provider_name = "mock-search-test-only"

    def __init__(
        self,
        hits_by_query: dict[str, list[SearchResult]] | None = None,
        fail_on_substring: str | None = None,
    ) -> None:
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


class MockPageFetcher:
    def __init__(self, pages: dict[str, FetchedSource] | None = None) -> None:
        self.pages = pages or {}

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
            error="Not found in mock fetcher",
        )


class MockRelevanceFilter(BaseRelevanceFilter):
    provider_name = "mock-llm-test-only"

    def __init__(self, relevant: bool = True, confidence: float = 0.88) -> None:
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
            relevance_reason="Mock test assessment grounded in provided fixture extract.",
            confidence=self.confidence,
            missing_evidence=[],
            suggested_buyer_role=default_buyer_role,
        )
