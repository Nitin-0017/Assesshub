from typing import Literal
from pydantic import BaseModel, Field


VerificationStatus = Literal[
    "Verified",
    "Partially Verified",
    "Unverified",
    "Conflicting Evidence",
    "Historical Role",
]

ContactStatus = Literal[
    "verified_public_email",
    "public_profile_only",
    "no_public_email",
    "rejected_private_contact",
]


class ExtractedCandidate(BaseModel):
    full_name: str = Field(min_length=2, max_length=200)
    current_title: str | None = Field(default=None, max_length=200)
    company_name: str = Field(min_length=2, max_length=200)
    evidence_excerpt: str = Field(min_length=5, max_length=800)
    is_historical_role: bool = False
    public_business_email: str | None = None


class CandidateExtractionResponse(BaseModel):
    candidates: list[ExtractedCandidate] = Field(default_factory=list)


class DecisionMakerDiscoverRequest(BaseModel):
    account_id: str = Field(min_length=1, max_length=32)
    product_id: str = Field(default="P01", min_length=1, max_length=32)
    max_queries: int = Field(default=2, ge=1, le=5)
    max_results_per_query: int = Field(default=3, ge=1, le=5)
