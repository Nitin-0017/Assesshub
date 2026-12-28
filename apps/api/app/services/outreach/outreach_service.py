from datetime import datetime, timezone
import json
import re
import httpx
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import Account, Lead, Product
from app.models.phase6 import DecisionMaker, OutreachDraft
from app.services.outreach.draft_validator import validate_outreach_draft
from app.services.outreach.prompts import OUTREACH_SYSTEM_PROMPT
from app.services.outreach.schemas import GeneratedDraftPayload, OutreachChannel
from app.services.research.relevance_filter import _extract_json_object


def check_outreach_eligibility(
    *,
    intent_label: str,
    classification_eligible: bool,
    allow_low_intent: bool = False,
) -> tuple[bool, str]:
    label = (intent_label or "").strip().lower()
    if label in ("hot", "warm") and classification_eligible:
        return True, f"Eligible ({intent_label} + qualified evidence)."
    if label in ("low", "low intent") and allow_low_intent:
        return True, "Manually requested for Low intent lead — limited evidence warning attached."
    if label == "excluded":
        return False, "Cannot generate outreach from Excluded evidence."
    if label == "needs review":
        return False, "Evidence requires human review (missing verified date or source) before outreach."
    if label in ("low", "low intent"):
        return False, "Low intent leads are not automatically eligible for outreach."
    return False, "Lead does not satisfy outreach eligibility rules."


_TRAILING_GREETING_PUNCT_RE = re.compile(r"[\s,.;:!?]+$")


def format_greeting(
    name: str | None = None,
    *,
    fallback_role: str = "Talent Acquisition Team",
    salutation: str = "Hello",
) -> str:
    """
    Build a greeting with exactly one trailing comma.
    Strips whitespace and repeated trailing punctuation while preserving internal
    hyphens, apostrophes, initials, and spaces inside names.
    """
    cleaned_salutation = re.sub(r"[\s,.;:!?]+$", "", (salutation or "Hello").strip()) or "Hello"
    raw = (name or "").strip()
    cleaned = _TRAILING_GREETING_PUNCT_RE.sub("", raw)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        fallback_clean = _TRAILING_GREETING_PUNCT_RE.sub("", (fallback_role or "Talent Acquisition Team").strip())
        cleaned = re.sub(r"\s+", " ", fallback_clean).strip() or "Talent Acquisition Team"
    return f"{cleaned_salutation} {cleaned},"


def _fallback_draft(
    *,
    channel: OutreachChannel,
    company_name: str,
    product_name: str,
    signal_summary: str,
    source_url: str | None,
    dm_name: str | None,
    dm_title: str | None,
) -> GeneratedDraftPayload:
    greeting = format_greeting(dm_name, fallback_role="Talent Acquisition Team")
    refs = [source_url] if source_url else []
    role_ctx = f" given your role as {dm_title}" if dm_title else ""

    if channel == "linkedin_note":
        body = (
            f"{greeting} I noticed {company_name}'s publicly shared update related to hiring. "
            f"At AssessHub we support {product_name.lower()} teams with role-based screening. "
            f"Would you be open to connecting?"
        )
        subject = None
    else:
        subject = f"Relevance of {product_name.lower()} for {company_name}"
        body = (
            f"{greeting}\n\n"
            f"Based on your publicly shared update — {signal_summary} — I thought this might be "
            f"relevant to your team at {company_name}{role_ctx}.\n\n"
            f"AssessHub supports enterprise teams with {product_name.lower()}, helping streamline "
            f"structured candidate assessments without adding manual recruiter overhead.\n\n"
            f"Would you be open to a brief, low-pressure conversation or a short overview?\n\n"
            f"Best regards,\nAssessHub Team"
        )

    return GeneratedDraftPayload(
        channel=channel,
        subject=subject,
        greeting=greeting,
        opening=f"Based on {company_name}'s publicly shared hiring update.",
        personalization=dm_title or "Role-aligned banking HR context.",
        value_proposition=f"AssessHub {product_name} support.",
        call_to_action="Open to a brief, low-pressure overview?",
        body=body,
        evidence_references=refs,
        warnings=["Generated via deterministic template (LLM unavailable)."],
    )


def generate_outreach_draft_for_lead(
    db: Session,
    *,
    lead_id: str,
    decision_maker_id: int | None = None,
    channel: OutreachChannel = "email",
    allow_low_intent: bool = False,
    use_llm: bool = True,
) -> OutreachDraft:
    lead = db.scalar(select(Lead).where(Lead.lead_id == lead_id))
    if lead is None:
        raise ValueError(f"Lead not found: {lead_id}")

    eligible, elig_reason = check_outreach_eligibility(
        intent_label=lead.intent_label,
        classification_eligible=lead.classification_eligible,
        allow_low_intent=allow_low_intent,
    )
    if not eligible:
        raise PermissionError(elig_reason)

    account = db.scalar(select(Account).where(Account.account_id == lead.account_id)) if lead.account_id else None
    product = db.scalar(select(Product).where(Product.product_id == lead.product_id)) if lead.product_id else None
    dm = db.get(DecisionMaker, decision_maker_id) if decision_maker_id else None

    product_name = product.product_name if product else "High-volume hiring"
    product_desc = product.description if product else "Online skill assessments and hiring automation."
    dm_name = dm.full_name if dm and dm.identity_verification_status in ("Verified", "Partially Verified") else None
    dm_title = dm.current_title if dm else lead.buyer_role

    payload: GeneratedDraftPayload | None = None
    model_used = "deterministic-template"

    if use_llm and settings.effective_llm_api_key:
        endpoint = (
            "https://api.groq.com/openai/v1/chat/completions"
            if settings.llm_provider.strip().lower() == "groq"
            else "https://api.openai.com/v1/chat/completions"
        )
        req_body = {
            "model": settings.effective_llm_model,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": OUTREACH_SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": json.dumps(
                        {
                            "channel": channel,
                            "company_name": lead.company_name,
                            "product_name": product_name,
                            "product_description": product_desc,
                            "verified_signal": lead.event_summary,
                            "supporting_evidence": lead.supporting_evidence_extract,
                            "source_url": lead.exact_source_url,
                            "published_date": lead.published_date,
                            "intent_label": lead.intent_label,
                            "decision_maker_name": dm_name,
                            "decision_maker_title": dm_title,
                        },
                        ensure_ascii=False,
                    ),
                },
            ],
        }
        headers = {"Authorization": f"Bearer {settings.effective_llm_api_key}"}
        try:
            with httpx.Client(timeout=settings.research_timeout_seconds) as client:
                resp = client.post(endpoint, json=req_body, headers=headers)
                if resp.status_code < 400:
                    content = resp.json()["choices"][0]["message"]["content"]
                    payload = GeneratedDraftPayload.model_validate(
                        json.loads(_extract_json_object(content))
                    )
                    model_used = settings.effective_llm_model
        except (json.JSONDecodeError, ValidationError, httpx.HTTPError, KeyError, IndexError):
            payload = None

    if payload is None:
        payload = _fallback_draft(
            channel=channel,
            company_name=lead.company_name,
            product_name=product_name,
            signal_summary=lead.event_summary,
            source_url=lead.exact_source_url,
            dm_name=dm_name,
            dm_title=dm_title,
        )

    evidence_refs = list(dict.fromkeys([r for r in payload.evidence_references if r] + ([lead.exact_source_url] if lead.exact_source_url else [])))
    allowed_emails = {dm.business_email} if dm and dm.business_email else set()
    val_status, val_warnings = validate_outreach_draft(
        channel=channel,
        subject=payload.subject,
        body=payload.body,
        company_name=lead.company_name,
        evidence_references=evidence_refs,
        allowed_emails=allowed_emails,
    )
    all_warnings = list(dict.fromkeys(list(payload.warnings) + val_warnings))
    draft_status = "Generated" if val_status == "valid" else "Needs Review"

    draft = OutreachDraft(
        account_id=account.account_id if account else (lead.account_id or "A01"),
        lead_id=lead.lead_id,
        decision_maker_id=dm.id if dm else None,
        product_id=product.product_id if product else (lead.product_id or "P01"),
        channel=channel,
        subject=payload.subject,
        body=payload.body,
        personalization_summary=payload.personalization,
        evidence_references_json=json.dumps(evidence_refs),
        warnings_json=json.dumps(all_warnings),
        validation_status=val_status,
        draft_status=draft_status,
        generated_by_model=model_used,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    db.add(draft)
    db.commit()
    db.refresh(draft)
    return draft
