from datetime import datetime, timezone
import json
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import AccountClassification, Lead, SignalClassification
from app.repositories import create_lead_with_dedupe
from app.schemas import LeadCreate
from app.services.agent.tool_registry import ToolRegistry
from app.services.classification.aggregation import aggregate_account_intent
from app.services.classification.classification_engine import classify_signal
from app.services.research.base_provider import BaseSearchProvider, SearchResult
from app.services.research.evidence_extractor import build_extracted_evidence
from app.services.research.page_fetcher import SafePageFetcher
from app.services.research.source_policy import classify_source_domain


def build_tool_registry(
    db: Session,
    *,
    search_provider: BaseSearchProvider,
    page_fetcher: SafePageFetcher,
) -> ToolRegistry:
    registry = ToolRegistry()

    def get_existing_evidence(account_id: str) -> list[dict]:
        leads = list(
            db.scalars(
                select(Lead)
                .where(Lead.account_id == account_id)
                .order_by(desc(Lead.updated_at))
            ).all()
        )
        return [
            {
                "lead_id": l.lead_id,
                "account_id": l.account_id,
                "company_name": l.company_name,
                "intent_label": l.intent_label,
                "published_date": l.published_date,
                "date_verified": l.date_verified,
                "classification_eligible": l.classification_eligible,
                "exact_source_url": l.exact_source_url,
                "event_summary": l.event_summary,
                "supporting_evidence_extract": l.supporting_evidence_extract,
                "retrieved_date": l.retrieved_date,
            }
            for l in leads
        ]

    def search_public_signals(query: str, max_results: int = 3) -> list[SearchResult]:
        return search_provider.search(query, max_results=max_results)

    def validate_evidence(
        company_name: str,
        official_career_url: str | None,
        hit: SearchResult,
    ) -> dict:
        allowed, category = classify_source_domain(hit.url, official_career_url)
        if not allowed:
            return {"valid": False, "reason": f"blocked:{category}", "source_category": category}

        fetched = page_fetcher.fetch(
            hit.url,
            fallback_title=hit.title,
            known_date=hit.published_date,
        )
        if not fetched.accessible:
            return {"valid": False, "reason": fetched.error or "inaccessible", "source_category": category}

        extracted = build_extracted_evidence(
            company_name=company_name,
            fetched=fetched,
            source_tier=category,
            fallback_snippet=hit.snippet,
        )
        return {
            "valid": True,
            "source_category": category,
            "evidence": extracted,
        }

    def classify_and_persist_evidence(
        *,
        account_id: str,
        company_name: str,
        product_id: str,
        product_name: str,
        target_role: str,
        official_career_url: str | None,
        evidence,
        use_llm: bool = False,
    ) -> dict:
        cls = classify_signal(
            company_name=company_name,
            product_name=product_name,
            event_summary=evidence.event_summary_hint,
            evidence_text=evidence.supporting_evidence_extract,
            source_url=evidence.original_url,
            official_career_url=official_career_url,
            published_date=evidence.published_date,
            retrieved_at=evidence.retrieved_date,
            use_llm=use_llm,
        )

        lead_payload = LeadCreate(
            account_id=account_id,
            company_name=company_name,
            product_id=product_id,
            event_summary=evidence.event_summary_hint,
            published_date=evidence.published_date,
            exact_source_url=evidence.original_url,
            intent_label=cls.intent_label,  # type: ignore[arg-type]
            reason=cls.reasoning,
            buyer_role=target_role,
            status="New",
            supporting_evidence_extract=evidence.supporting_evidence_extract,
            retrieved_date=evidence.retrieved_date,
        )
        lead, created = create_lead_with_dedupe(db, lead_payload)
        if not created:
            return {"created": False, "duplicate": True, "lead_id": lead.lead_id, "intent_label": lead.intent_label}

        lead_row = db.get(Lead, lead.id)
        if lead_row is not None:
            lead_row.source_title = evidence.source_title
            lead_row.source_domain = evidence.source_domain
            lead_row.canonical_url = evidence.canonical_url
            lead_row.date_verified = cls.date_verification_status == "verified"
            lead_row.classification_eligible = cls.eligibility.eligible
            lead_row.confidence = cls.confidence
            lead_row.missing_evidence_json = json.dumps(cls.missing_evidence)
            db.add(lead_row)

        db.add(
            SignalClassification(
                lead_id=lead.lead_id,
                intent_label=cls.intent_label,
                confidence=cls.confidence,
                eligibility_status=cls.eligibility.status,
                eligibility_reasons_json=json.dumps(cls.eligibility.reason_codes),
                source_category=cls.eligibility.source_category,
                reporting_period=cls.eligibility.reporting_period,
                date_verification_method=cls.eligibility.date_verification_method,
                date_verification_status=cls.date_verification_status,
                signal_type=cls.signal_type,
                matched_rules_json=json.dumps(cls.rule_evaluation.matched_rules),
                reasoning=cls.reasoning,
                ai_reasoning=cls.ai_reasoning,
                missing_evidence_json=json.dumps(cls.missing_evidence),
                risk_flags_json=json.dumps(cls.risk_flags),
                recommended_next_action=cls.recommended_next_action,
                used_llm=cls.used_llm,
                llm_error=cls.llm_error,
                classification_version=settings.classification_version,
                classified_at=datetime.now(timezone.utc),
            )
        )
        db.commit()
        return {
            "created": True,
            "duplicate": False,
            "lead_id": lead.lead_id,
            "intent_label": cls.intent_label,
            "eligible": cls.eligibility.eligible,
            "used_llm": cls.used_llm,
        }

    def aggregate_account_intelligence(account_id: str, product_id: str) -> dict:
        leads = list(db.scalars(select(Lead).where(Lead.account_id == account_id)).all())
        signal_dicts = []
        for l in leads:
            latest = db.scalar(
                select(SignalClassification)
                .where(SignalClassification.lead_id == l.lead_id)
                .order_by(desc(SignalClassification.classified_at), desc(SignalClassification.id))
            )
            signal_dicts.append(
                {
                    "lead_id": l.lead_id,
                    "intent_label": latest.intent_label if latest else l.intent_label,
                    "confidence": latest.confidence if latest else l.confidence,
                    "matched_rules": json.loads(latest.matched_rules_json) if latest else [],
                    "missing_evidence": json.loads(latest.missing_evidence_json) if latest else [],
                }
            )
        agg = aggregate_account_intent(signal_dicts)
        db.add(
            AccountClassification(
                account_id=account_id,
                product_id=product_id,
                intent_label=agg["intent_label"],
                evidence_status=agg["evidence_status"],
                confidence=agg["confidence"],
                supporting_signal_ids_json=json.dumps(agg["supporting_signal_ids"]),
                matched_rules_json=json.dumps(agg["matched_rules"]),
                missing_evidence_json=json.dumps(agg["missing_evidence"]),
                reasoning=agg["reasoning"],
                classification_version="phase5-agent-v1",
                classified_at=datetime.now(timezone.utc),
            )
        )
        db.commit()
        return agg

    def get_existing_decision_makers(account_id: str) -> list[dict]:
        from app.models.phase6 import DecisionMaker

        rows = list(
            db.scalars(
                select(DecisionMaker)
                .where(DecisionMaker.account_id == account_id)
                .order_by(desc(DecisionMaker.updated_at))
            ).all()
        )
        return [
            {
                "id": d.id,
                "account_id": d.account_id,
                "full_name": d.full_name,
                "current_title": d.current_title,
                "identity_verification_status": d.identity_verification_status,
                "contact_verification_status": d.contact_verification_status,
                "business_email": d.business_email,
            }
            for d in rows
        ]

    def discover_decision_makers(
        account_id: str,
        product_id: str = "P01",
        agent_run_id: int | None = None,
        max_queries: int = 2,
        max_results_per_query: int = 3,
        use_llm: bool = True,
    ) -> dict:
        from app.services.decision_makers.discovery_service import (
            discover_decision_makers_for_account,
        )

        run = discover_decision_makers_for_account(
            db,
            account_id=account_id,
            product_id=product_id,
            agent_run_id=agent_run_id,
            max_queries=max_queries,
            max_results_per_query=max_results_per_query,
            search_provider=search_provider,
            page_fetcher=page_fetcher,
            use_llm=use_llm,
        )
        return {
            "run_id": run.id,
            "status": run.status,
            "search_calls": run.search_calls,
            "discovered_count": run.discovered_count,
            "verified_count": run.verified_count,
            "stop_reason": run.stop_reason,
        }

    def generate_outreach_draft(
        lead_id: str,
        decision_maker_id: int | None = None,
        channel: str = "email",
        use_llm: bool = True,
    ) -> dict:
        from app.services.outreach.outreach_service import generate_outreach_draft_for_lead

        draft = generate_outreach_draft_for_lead(
            db,
            lead_id=lead_id,
            decision_maker_id=decision_maker_id,
            channel=channel,  # type: ignore[arg-type]
            use_llm=use_llm,
        )
        return {
            "draft_id": draft.id,
            "lead_id": draft.lead_id,
            "channel": draft.channel,
            "validation_status": draft.validation_status,
            "draft_status": draft.draft_status,
            "generated_by_model": draft.generated_by_model,
        }

    registry.register("get_existing_evidence", get_existing_evidence)
    registry.register("search_public_signals", search_public_signals)
    registry.register("validate_evidence", validate_evidence)
    registry.register("classify_evidence", classify_and_persist_evidence)
    registry.register("aggregate_account_intelligence", aggregate_account_intelligence)
    registry.register("get_existing_decision_makers", get_existing_decision_makers)
    registry.register("discover_decision_makers", discover_decision_makers)
    registry.register("generate_outreach_draft", generate_outreach_draft)
    return registry
