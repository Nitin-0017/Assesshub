from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


IntentLabel = Literal[
    "Hot",
    "Warm",
    "Low",
    "Low intent",
    "Needs Review",
    "Needs review",
    "Excluded",
]
LeadStatus = Literal["New", "Reviewed", "Outreach Ready", "Contacted", "Archived"]


class HealthResponse(BaseModel):
    status: str
    database: str
    service: str
    version: str
    phase: str


class AccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    account_id: str
    company_name: str
    sector: str
    target_role: str
    research_angles: str | None = None
    official_career_url: str | None = None
    created_at: datetime


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: str
    product_name: str
    description: str
    customer_challenge: str | None = None
    likely_buyer: str | None = None
    source_url: str | None = None


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    lead_id: str
    account_id: str | None = None
    discovery_run_id: int | None = None
    company_name: str
    product_id: str | None = None
    event_summary: str
    published_date: str | None = None
    date_verified: bool = False
    classification_eligible: bool = False
    source_title: str | None = None
    source_domain: str | None = None
    exact_source_url: str | None = None
    canonical_url: str | None = None
    intent_label: str
    reason: str
    confidence: float | None = None
    missing_evidence: list[str] = Field(default_factory=list)
    buyer_role: str | None = None
    verified_contact: str | None = None
    outreach_draft: str | None = None
    status: str
    supporting_evidence_extract: str | None = None
    retrieved_date: str | None = None
    event_fingerprint: str
    created_at: datetime
    updated_at: datetime


class LeadCreate(BaseModel):
    account_id: str | None = Field(default=None, max_length=32)
    company_name: str = Field(min_length=1, max_length=200)
    product_id: str | None = Field(default=None, max_length=32)
    event_summary: str = Field(min_length=3, max_length=2000)
    published_date: str | None = Field(default=None, max_length=64)
    exact_source_url: str | None = Field(default=None, max_length=1000)
    intent_label: IntentLabel = "Needs review"
    reason: str = Field(min_length=3, max_length=2000)
    buyer_role: str | None = Field(default=None, max_length=160)
    verified_contact: str | None = Field(default=None, max_length=255)
    outreach_draft: str | None = Field(default=None, max_length=5000)
    status: LeadStatus = "New"
    supporting_evidence_extract: str | None = Field(default=None, max_length=2000)
    retrieved_date: str | None = Field(default=None, max_length=64)


class LeadStatusUpdate(BaseModel):
    status: LeadStatus


class PaginatedLeadsResponse(BaseModel):
    items: list[LeadOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class IntentBreakdownItem(BaseModel):
    name: str
    count: int


class DiscoveryRunCreate(BaseModel):
    product_id: str | None = Field(default="P01", max_length=32)
    account_ids: list[str] | None = None
    note: str | None = Field(default=None, max_length=500)


class DiscoveryLogEntry(BaseModel):
    timestamp: str
    level: str
    account_id: str | None = None
    message: str


class DiscoveryRunOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: str | None = None
    status: str
    started_at: datetime
    completed_at: datetime | None = None
    companies_processed: int
    queries_executed: int = 0
    sources_found: int = 0
    sources_verified: int = 0
    verified_dates_count: int = 0
    signals_found: int
    relevant_signals: int = 0
    classification_eligible_count: int = 0
    duplicates_skipped: int
    rejected_signals: int = 0
    rate_limited_requests: int = 0
    permanent_provider_errors: int = 0
    errors: list[str] = Field(default_factory=list)
    note: str | None = None


class ProviderStatusOut(BaseModel):
    search_provider: str
    search_configured: bool
    llm_provider: str
    llm_model: str
    llm_configured: bool
    max_results_per_query: int
    ready_for_live_research: bool
    message: str


class DashboardSummaryOut(BaseModel):
    accounts_total: int
    products_total: int
    leads_total: int
    qualified_leads: int
    hot_leads: int
    warm_leads: int
    low_intent_leads: int
    needs_review_leads: int
    evaluation_fixtures_total: int
    discovery_runs_total: int
    intent_breakdown: list[IntentBreakdownItem]
    recent_runs: list[DiscoveryRunOut]
    phase_notice: str


class TestSignalClassifierInput(BaseModel):
    """Input-only view — excludes expected_label & expected_reason to prevent leakage."""

    model_config = ConfigDict(from_attributes=True)

    fixture_id: str
    fictional_account: str
    age_days: int | None = None
    simulated_evidence_text: str
    evidence_quality: str


class TestSignalFixtureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fixture_id: str
    fictional_account: str
    age_days: int | None = None
    simulated_evidence_text: str
    evidence_quality: str
    expected_label: str
    expected_reason: str
