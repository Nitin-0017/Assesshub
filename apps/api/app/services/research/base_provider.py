from abc import ABC, abstractmethod
from pydantic import BaseModel, Field


class ProviderConfigError(RuntimeError):
    """Raised when a required search or LLM provider credential is missing."""


class SearchResult(BaseModel):
    title: str
    url: str
    snippet: str = ""
    published_date: str | None = None
    domain: str = ""


class FetchedSource(BaseModel):
    original_url: str
    canonical_url: str
    domain: str
    title: str
    text: str
    published_date: str | None = None
    retrieved_date: str
    accessible: bool = True
    error: str | None = None


class ExtractedEvidence(BaseModel):
    company_name: str
    source_title: str
    original_url: str
    canonical_url: str
    source_domain: str
    published_date: str | None = None
    retrieved_date: str
    supporting_evidence_extract: str
    event_summary_hint: str
    source_tier: str = "approved_public"


class RelevanceAssessment(BaseModel):
    """Strict Pydantic contract for the Phase 3 AI relevance filter (no Hot/Warm/Low yet)."""

    is_relevant: bool
    event_summary: str = Field(min_length=3, max_length=1200)
    relevance_reason: str = Field(min_length=3, max_length=1200)
    confidence: float = Field(ge=0.0, le=1.0)
    missing_evidence: list[str] = Field(default_factory=list)
    suggested_buyer_role: str | None = Field(default=None, max_length=160)


class BaseSearchProvider(ABC):
    provider_name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required credentials are present."""

    @abstractmethod
    def search(self, query: str, max_results: int = 5) -> list[SearchResult]:
        """Run a public web search query and return candidate results."""


class BaseRelevanceFilter(ABC):
    provider_name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required credentials are present."""

    @abstractmethod
    def evaluate(
        self,
        *,
        product_name: str,
        product_description: str,
        evidence: ExtractedEvidence,
        default_buyer_role: str,
    ) -> RelevanceAssessment:
        """Evaluate whether extracted evidence is relevant to the selected product."""
