from typing import Literal
from pydantic import BaseModel, Field


ClassificationLabel = Literal["Hot", "Warm", "Low", "Needs Review", "Excluded"]

EligibilityReasonCode = Literal[
    "ELIGIBLE",
    "MISSING_PUBLICATION_DATE",
    "STALE_EVIDENCE",
    "FUTURE_DATE",
    "LOW_SOURCE_CREDIBILITY",
    "GENERIC_CAREER_PAGE",
    "HISTORICAL_ACTIVITY",
    "DUPLICATE_EVIDENCE",
    "UNVERIFIED_COMPANY_IDENTITY",
    "INSUFFICIENT_RELEVANCE",
]


class EligibilityResult(BaseModel):
    eligible: bool
    status: Literal["eligible", "needs_review", "excluded"]
    reason_codes: list[str]
    source_category: str
    publication_date: str | None = None
    reporting_period: str | None = None
    retrieved_at: str | None = None
    date_verification_method: str
    age_days: int | None = None
    explanation: str


class RuleEvaluationResult(BaseModel):
    proposed_label: ClassificationLabel
    matched_rules: list[str]
    unmatched_rules: list[str]
    evidence_strength: Literal["strong", "moderate", "weak", "none"]
    eligibility_status: str
    eligibility_reasons: list[str]
    missing_evidence: list[str]
    reasoning: str


class LLMClassificationProposal(BaseModel):
    proposed_intent_label: ClassificationLabel
    confidence: float = Field(ge=0.0, le=1.0)
    reasoning: str = Field(min_length=3, max_length=1500)
    evidence_references: list[str] = Field(default_factory=list)
    missing_evidence: list[str] = Field(default_factory=list)
    risk_flags: list[str] = Field(default_factory=list)
    recommended_next_action: str = Field(min_length=3, max_length=500)


class SignalClassificationResult(BaseModel):
    lead_id: str | None = None
    intent_label: ClassificationLabel
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    date_verification_status: str = "unverified"
    signal_type: str = "unknown"
    eligibility: EligibilityResult
    rule_evaluation: RuleEvaluationResult
    reasoning: str
    ai_reasoning: str | None = None
    evidence_references: list[str] = Field(default_factory=list)
    missing_evidence: list[str] = Field(default_factory=list)
    risk_flags: list[str] = Field(default_factory=list)
    recommended_next_action: str
    used_llm: bool = False
    llm_error: str | None = None
    classification_version: str


class ClassMetrics(BaseModel):
    label: str
    support: int
    precision: float
    recall: float
    f1: float


class BenchmarkCaseOut(BaseModel):
    fixture_id: str
    fictional_account: str
    expected_label: str
    predicted_label: str
    correct: bool
    matched_rules: list[str]
    reasoning: str
    age_days: int | None = None
    evidence_quality: str


class BenchmarkSummaryMetrics(BaseModel):
    total_cases: int
    correct: int
    incorrect: int
    needs_review_count: int
    excluded_count: int
    accuracy: float
    per_class: list[ClassMetrics]
    macro_precision: float
    macro_recall: float
    macro_f1: float
    weighted_f1: float
    labels: list[str]
    confusion_matrix: list[list[int]]
    cases: list[BenchmarkCaseOut]
