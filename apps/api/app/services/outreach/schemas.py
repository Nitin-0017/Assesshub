from typing import Literal
from pydantic import BaseModel, Field


OutreachChannel = Literal["email", "linkedin_note", "linkedin_followup"]
DraftStatus = Literal["Generated", "Needs Review", "Edited", "Approved", "Rejected", "Archived"]


class GeneratedDraftPayload(BaseModel):
    channel: OutreachChannel
    subject: str | None = Field(default=None, max_length=300)
    greeting: str = Field(min_length=2, max_length=120)
    opening: str = Field(min_length=5, max_length=500)
    personalization: str = Field(min_length=5, max_length=500)
    value_proposition: str = Field(min_length=5, max_length=600)
    call_to_action: str = Field(min_length=5, max_length=300)
    body: str = Field(min_length=20, max_length=3000)
    evidence_references: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class OutreachGenerateRequest(BaseModel):
    lead_id: str = Field(min_length=1, max_length=48)
    decision_maker_id: int | None = None
    channel: OutreachChannel = "email"
    allow_low_intent: bool = False


class OutreachDraftUpdate(BaseModel):
    subject: str | None = Field(default=None, max_length=300)
    body: str = Field(min_length=10, max_length=4000)
