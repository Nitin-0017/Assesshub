import json
import random
import time
import httpx
from pydantic import ValidationError
from app.core.config import settings
from app.services.classification.eligibility_engine import evaluate_evidence_eligibility
from app.services.classification.explanation_builder import (
    build_classification_explanation,
    recommended_action_for_label,
)
from app.services.classification.rule_engine import evaluate_signal_rules
from app.services.classification.schemas import (
    ClassificationLabel,
    EligibilityResult,
    LLMClassificationProposal,
    RuleEvaluationResult,
    SignalClassificationResult,
)
from app.services.research.relevance_filter import _extract_json_object, _parse_retry_after


_CLASSIFIER_SYSTEM_PROMPT = """You are an evidence-grounded intent classifier for AssessHub B2B sales intelligence.
You receive ONLY verified evidence plus deterministic rule results.

Strict rules:
- NEVER override mandatory exclusions or downgrade missing-evidence flags.
- NEVER invent hiring numbers, dates, contacts, or URLs.
- Use ONLY labels: "Hot", "Warm", "Low", "Needs Review", "Excluded".
- Hot requires explicit recent (<=30d) assessment/vendor need or hiring-tech evaluation.
- Warm requires recent (<=90d) bulk hiring, expansion, or TA transformation.
- Return valid JSON matching:
{
  "proposed_intent_label": "Hot" | "Warm" | "Low" | "Needs Review" | "Excluded",
  "confidence": number between 0 and 1,
  "reasoning": string,
  "evidence_references": string[],
  "missing_evidence": string[],
  "risk_flags": string[],
  "recommended_next_action": string
}"""


def _call_groq_classifier(
    *,
    company_name: str,
    product_name: str,
    evidence_text: str,
    eligibility: EligibilityResult,
    rule_eval: RuleEvaluationResult,
) -> LLMClassificationProposal:
    api_key = settings.effective_llm_api_key
    if not api_key:
        raise RuntimeError("LLM_API_KEY not configured")

    endpoint = (
        "https://api.groq.com/openai/v1/chat/completions"
        if settings.llm_provider.strip().lower() == "groq"
        else "https://api.openai.com/v1/chat/completions"
    )
    payload = {
        "model": settings.effective_llm_model,
        "temperature": 0.0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": _CLASSIFIER_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "company_name": company_name,
                        "product_name": product_name,
                        "evidence_text": evidence_text[:2500],
                        "publication_date": eligibility.publication_date,
                        "reporting_period": eligibility.reporting_period,
                        "source_category": eligibility.source_category,
                        "deterministic_label": rule_eval.proposed_label,
                        "matched_rules": rule_eval.matched_rules,
                        "eligibility_reasons": eligibility.reason_codes,
                    },
                    ensure_ascii=False,
                ),
            },
        ],
    }
    headers = {"Authorization": f"Bearer {api_key}"}

    last_err: Exception | None = None
    with httpx.Client(timeout=settings.research_timeout_seconds) as client:
        for attempt in range(settings.research_max_retries + 1):
            try:
                resp = client.post(endpoint, json=payload, headers=headers)
                if resp.status_code in (400, 401, 403, 404):
                    raise RuntimeError(f"Permanent LLM error (HTTP {resp.status_code})")
                if resp.status_code == 429 and attempt < settings.research_max_retries:
                    delay = _parse_retry_after(resp.headers.get("Retry-After")) or (
                        1.5 ** (attempt + 1) + random.uniform(0.15, 0.5)
                    )
                    time.sleep(min(delay, 12.0))
                    continue
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                parsed = json.loads(_extract_json_object(content))
                return LLMClassificationProposal.model_validate(parsed)
            except (json.JSONDecodeError, ValidationError, KeyError, IndexError) as exc:
                last_err = exc
                if attempt < settings.research_max_retries:
                    time.sleep(0.5)
                    continue
                raise RuntimeError("Invalid structured LLM classification output") from exc
            except httpx.HTTPError as exc:
                last_err = exc
                if attempt < settings.research_max_retries:
                    time.sleep(1.0)
                    continue
                raise RuntimeError(f"LLM network error ({type(exc).__name__})") from exc

    raise RuntimeError(str(last_err or "LLM classification failed"))


def classify_signal(
    *,
    lead_id: str | None = None,
    company_name: str,
    product_name: str = "High-volume hiring",
    event_summary: str,
    evidence_text: str | None,
    source_url: str | None,
    official_career_url: str | None = None,
    published_date: str | None = None,
    age_days_override: int | None = None,
    retrieved_at: str | None = None,
    is_duplicate: bool = False,
    evidence_quality: str | None = None,
    use_llm: bool = False,
) -> SignalClassificationResult:
    """
    Combine strict eligibility engine + deterministic workbook signal rules
    + optional validated Groq reasoning.
    LLM can NEVER override mandatory Excluded/Needs Review eligibility gates
    or promote weak evidence to Hot without deterministic Hot rule support.
    """
    eligibility = evaluate_evidence_eligibility(
        company_name=company_name,
        event_summary=event_summary,
        evidence_text=evidence_text,
        source_url=source_url,
        official_career_url=official_career_url,
        published_date=published_date,
        age_days_override=age_days_override,
        retrieved_at=retrieved_at,
        is_duplicate=is_duplicate,
        evidence_quality=evidence_quality,
    )

    combined_text = f"{event_summary or ''} {evidence_text or ''}".strip()
    rule_eval = evaluate_signal_rules(text=combined_text, eligibility=eligibility)

    final_label: ClassificationLabel = rule_eval.proposed_label
    # Only assign non-null confidence when evidence is actually evaluated (never 0.55 on Excluded/Missing)
    if eligibility.status == "eligible":
        confidence: float | None = (
            0.9 if rule_eval.evidence_strength == "strong" else 0.75
        )
    else:
        confidence = None

    if "FUTURE_DATE" in eligibility.reason_codes:
        date_verification_status = "future_date_invalid"
    elif "MISSING_PUBLICATION_DATE" in eligibility.reason_codes:
        date_verification_status = "missing"
    elif eligibility.date_verification_method in ("explicit_publication_date", "fixture_age_days"):
        date_verification_status = "verified"
    elif eligibility.reporting_period:
        date_verification_status = "reporting_period_only"
    else:
        date_verification_status = "unverified"

    primary_rule = rule_eval.matched_rules[0] if rule_eval.matched_rules else ""
    signal_type_map = {
        "RULE_HOT_EXPLICIT_VENDOR_NEED": "vendor_requirement",
        "RULE_HOT_HIRING_TECH_EVAL": "hiring_tech_eval",
        "RULE_WARM_RECRUITMENT_DRIVE": "recruitment_drive",
        "RULE_WARM_BRANCH_EXPANSION": "branch_expansion",
        "RULE_WARM_TA_TRANSFORMATION": "ta_transformation",
        "RULE_STALE_OR_CLOSED": "stale_or_closed",
        "RULE_LOW_ISOLATED_ROLE": "isolated_role",
        "RULE_LOW_UNRELATED_NEWS": "unrelated_news",
        "RULE_LOW_BARE_APPOINTMENT": "leadership_appointment",
        "RULE_MISSING_EVIDENCE": "missing_evidence",
        "RULE_DUPLICATE_EVENT": "duplicate_evidence",
        "RULE_EXCLUDED_ELIGIBILITY": "excluded_evidence",
    }
    signal_type = signal_type_map.get(primary_rule, "unknown")

    ai_reasoning: str | None = None
    llm_error: str | None = None
    used_llm = False
    risk_flags: list[str] = []
    missing_evidence = list(rule_eval.missing_evidence)
    evidence_refs = [source_url] if source_url else []
    recommended_action = recommended_action_for_label(final_label)

    if "STALE_EVIDENCE" in eligibility.reason_codes:
        risk_flags.append("stale_evidence")
    if "FUTURE_DATE" in eligibility.reason_codes:
        risk_flags.append("future_publication_date")
    if "LOW_SOURCE_CREDIBILITY" in eligibility.reason_codes:
        risk_flags.append("low_source_credibility")
    if "MISSING_PUBLICATION_DATE" in eligibility.reason_codes:
        risk_flags.append("missing_publication_date")

    # Only invoke LLM when evidence passed eligibility & caller requested live reasoning
    if use_llm and eligibility.status == "eligible":
        try:
            proposal = _call_groq_classifier(
                company_name=company_name,
                product_name=product_name,
                evidence_text=combined_text,
                eligibility=eligibility,
                rule_eval=rule_eval,
            )
            used_llm = True
            ai_reasoning = proposal.reasoning
            confidence = proposal.confidence
            risk_flags.extend(r for r in proposal.risk_flags if r not in risk_flags)
            missing_evidence.extend(m for m in proposal.missing_evidence if m not in missing_evidence)
            recommended_action = proposal.recommended_next_action

            # Guardrail: LLM cannot upgrade to Hot without deterministic Hot rule match
            if proposal.proposed_intent_label == "Hot" and final_label != "Hot":
                risk_flags.append("llm_hot_upgrade_blocked_by_rules")
            elif proposal.proposed_intent_label in ("Warm", "Low", "Needs Review"):
                if rule_eval.proposed_label == "Low" and "RULE_STALE_OR_CLOSED" in rule_eval.matched_rules:
                    risk_flags.append("llm_stale_override_blocked_by_rules")
                else:
                    final_label = proposal.proposed_intent_label
        except Exception as exc:
            llm_error = str(exc)
            risk_flags.append("llm_fallback_to_rules")

    explanation = build_classification_explanation(
        eligibility=eligibility,
        rules=rule_eval,
        ai_reasoning=ai_reasoning,
    )

    return SignalClassificationResult(
        lead_id=lead_id,
        intent_label=final_label,
        confidence=confidence,
        date_verification_status=date_verification_status,
        signal_type=signal_type,
        eligibility=eligibility,
        rule_evaluation=rule_eval,
        reasoning=explanation,
        ai_reasoning=ai_reasoning,
        evidence_references=evidence_refs,
        missing_evidence=missing_evidence,
        risk_flags=risk_flags,
        recommended_next_action=recommended_action,
        used_llm=used_llm,
        llm_error=llm_error,
        classification_version=settings.classification_version,
    )
