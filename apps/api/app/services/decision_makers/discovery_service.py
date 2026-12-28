from datetime import datetime, timezone
import json
import httpx
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import Account
from app.models.phase6 import (
    DecisionMaker,
    DecisionMakerDiscoveryRun,
    DecisionMakerEvidence,
)
from app.services.decision_makers.contact_policy import validate_public_business_email
from app.services.decision_makers.deduplication import normalize_person_name
from app.services.decision_makers.identity_verifier import verify_decision_maker_identity
from app.services.decision_makers.prompts import DM_EXTRACTION_SYSTEM_PROMPT
from app.services.decision_makers.role_targeting import classify_role_category, get_target_roles
from app.services.decision_makers.schemas import CandidateExtractionResponse
from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import BaseSearchProvider
from app.services.research.page_fetcher import SafePageFetcher
from app.services.research.relevance_filter import _extract_json_object
from app.services.research.search_provider import get_search_provider
from app.services.research.source_policy import classify_source_domain, extract_domain


def _extract_candidates_with_groq(
    *,
    company_name: str,
    target_roles: list[str],
    source_text: str,
) -> CandidateExtractionResponse:
    api_key = settings.effective_llm_api_key
    if not api_key or not source_text.strip():
        return CandidateExtractionResponse(candidates=[])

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
            {"role": "system", "content": DM_EXTRACTION_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "company_name": company_name,
                        "target_roles": target_roles,
                        "source_text": source_text[:4500],
                    },
                    ensure_ascii=False,
                ),
            },
        ],
    }
    headers = {"Authorization": f"Bearer {api_key}"}

    try:
        with httpx.Client(timeout=settings.research_timeout_seconds) as client:
            resp = client.post(endpoint, json=payload, headers=headers)
            if resp.status_code >= 400:
                return CandidateExtractionResponse(candidates=[])
            content = resp.json()["choices"][0]["message"]["content"]
            return CandidateExtractionResponse.model_validate(
                json.loads(_extract_json_object(content))
            )
    except (json.JSONDecodeError, ValidationError, httpx.HTTPError, KeyError, IndexError):
        return CandidateExtractionResponse(candidates=[])


def discover_decision_makers_for_account(
    db: Session,
    *,
    account_id: str,
    product_id: str = "P01",
    max_queries: int = 2,
    max_results_per_query: int = 3,
    agent_run_id: int | None = None,
    search_provider: BaseSearchProvider | None = None,
    page_fetcher: SafePageFetcher | None = None,
    use_llm: bool = True,
) -> DecisionMakerDiscoveryRun:
    account = db.scalar(select(Account).where(Account.account_id == account_id))
    if account is None:
        raise ValueError(f"Unknown account_id: {account_id}")

    search = search_provider or get_search_provider()
    fetcher = page_fetcher or SafePageFetcher(timeout_seconds=6.0, max_retries=0)
    role_map = get_target_roles(product_id)
    primary_roles = role_map.get("primary") or [account.target_role]

    run = DecisionMakerDiscoveryRun(
        agent_run_id=agent_run_id,
        account_id=account_id,
        product_id=product_id,
        status="running",
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    queries = [
        f'"{account.company_name}" "{primary_roles[0]}" OR "Chief Human Resources Officer" press release leadership',
        f'"{account.company_name}" Head of Talent Acquisition HR head official',
    ][:max_queries]

    discovered_count = 0
    verified_count = 0
    search_calls = 0

    for query in queries:
        search_calls += 1
        try:
            hits = search.search(query, max_results=max_results_per_query)
        except Exception:
            continue

        for hit in hits:
            allowed, category = classify_source_domain(hit.url, account.official_career_url)
            if not allowed:
                continue

            fetched = fetcher.fetch(hit.url, fallback_title=hit.title, known_date=hit.published_date)
            if not fetched.accessible:
                continue

            text_to_scan = fetched.text or hit.snippet
            if not use_llm:
                continue

            extracted = _extract_candidates_with_groq(
                company_name=account.company_name,
                target_roles=primary_roles,
                source_text=text_to_scan,
            )

            for cand in extracted.candidates[:3]:
                norm_name = normalize_person_name(cand.full_name)
                if not norm_name or len(norm_name.split()) < 2:
                    continue

                ver_status, ver_conf = verify_decision_maker_identity(
                    full_name=cand.full_name,
                    current_title=cand.current_title,
                    company_name=cand.company_name,
                    expected_company=account.company_name,
                    source_category=category,
                    evidence_excerpt=cand.evidence_excerpt,
                    source_title=fetched.title,
                    source_text=text_to_scan,
                    is_historical_role=cand.is_historical_role,
                )
                email, contact_status = validate_public_business_email(
                    cand.public_business_email,
                    source_text=text_to_scan,
                    profile_url=hit.url,
                )

                existing = db.scalar(
                    select(DecisionMaker).where(
                        DecisionMaker.account_id == account_id,
                        DecisionMaker.normalized_name == norm_name,
                    )
                )
                if existing is None:
                    dm = DecisionMaker(
                        account_id=account_id,
                        full_name=cand.full_name.strip(),
                        normalized_name=norm_name,
                        current_title=cand.current_title,
                        role_category=classify_role_category(cand.current_title, product_id),
                        company_name=account.company_name,
                        professional_profile_url=hit.url if "linkedin.com" in hit.url.lower() else None,
                        business_email=email,
                        contact_verification_status=contact_status,
                        identity_verification_status=ver_status,
                        verification_confidence=ver_conf,
                    )
                    db.add(dm)
                    db.flush()
                    discovered_count += 1
                    if ver_status in ("Verified", "Partially Verified"):
                        verified_count += 1
                else:
                    dm = existing
                    # Upgrade verification status only when stronger evidence is found;
                    # flag conflicts when current vs historical signals disagree.
                    _rank = {
                        "Unverified": 0,
                        "Historical Role": 1,
                        "Partially Verified": 2,
                        "Verified": 3,
                        "Conflicting Evidence": 2,
                    }
                    old_status = dm.identity_verification_status
                    if (
                        old_status == "Historical Role"
                        and ver_status in ("Verified", "Partially Verified")
                    ) or (
                        old_status in ("Verified", "Partially Verified")
                        and ver_status == "Historical Role"
                    ):
                        dm.identity_verification_status = "Conflicting Evidence"
                    elif _rank.get(ver_status, 0) > _rank.get(old_status, 0):
                        dm.identity_verification_status = ver_status
                        dm.verification_confidence = ver_conf
                        if ver_status in ("Verified", "Partially Verified"):
                            verified_count += 1
                    if not dm.business_email and email:
                        dm.business_email = email
                        dm.contact_verification_status = contact_status
                    if not dm.current_title and cand.current_title:
                        dm.current_title = cand.current_title
                    dm.updated_at = datetime.now(timezone.utc)

                norm_url = canonicalize_url(hit.url)
                existing_ev = db.scalar(
                    select(DecisionMakerEvidence).where(
                        DecisionMakerEvidence.decision_maker_id == dm.id,
                        DecisionMakerEvidence.normalized_url == norm_url,
                    )
                )
                if existing_ev is None:
                    db.add(
                        DecisionMakerEvidence(
                            decision_maker_id=dm.id,
                            source_url=hit.url,
                            normalized_url=norm_url,
                            source_domain=extract_domain(hit.url),
                            source_tier=category,
                            evidence_excerpt=cand.evidence_excerpt[:800],
                            publication_date=fetched.published_date,
                            date_verification_status="verified" if fetched.published_date else "missing",
                            supports_current_role=not cand.is_historical_role,
                        )
                    )
                db.commit()

    run.search_calls = search_calls
    run.discovered_count = discovered_count
    run.verified_count = verified_count
    run.status = "completed"
    run.completed_at = datetime.now(timezone.utc)
    run.stop_reason = (
        f"Completed {search_calls} search(es); {discovered_count} new candidate(s), "
        f"{verified_count} verified/partially verified."
    )
    db.commit()
    db.refresh(run)
    return run
