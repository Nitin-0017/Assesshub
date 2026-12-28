import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import Account, DiscoveryRun, Lead, Product
from app.repositories import create_lead_with_dedupe
from app.schemas import LeadCreate
from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import (
    BaseRelevanceFilter,
    BaseSearchProvider,
    ProviderConfigError,
)
from app.services.research.evidence_extractor import build_extracted_evidence
from app.services.research.page_fetcher import SafePageFetcher
from app.services.research.query_builder import build_research_queries
from app.services.research.relevance_filter import LLMProviderError, get_relevance_filter
from app.services.research.search_provider import get_search_provider
from app.services.research.source_policy import classify_source_domain


def _append_log(logs: list[dict], level: str, message: str, account_id: str | None = None) -> None:
    logs.append(
        {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": level,
            "account_id": account_id,
            "message": message,
        }
    )


def execute_discovery_run(
    db: Session,
    run: DiscoveryRun,
    *,
    account_ids: list[str] | None = None,
    search_provider: BaseSearchProvider | None = None,
    relevance_filter: BaseRelevanceFilter | None = None,
    page_fetcher: SafePageFetcher | None = None,
    max_results_per_query: int | None = None,
    max_concurrency: int | None = None,
) -> DiscoveryRun:
    """
    Orchestrate a real evidence-backed discovery run.
    - Fails fast with clear error when provider credentials are missing.
    - Uses bounded concurrency for network queries/fetching.
    - Enforces approved-source checks, verbatim evidence extraction,
      Pydantic-validated AI relevance filtering, and deterministic deduplication.
    - Assigns provisional intent_label="Needs review" (Hot/Warm/Low belongs to Phase 4).
    """
    logs: list[dict] = []
    errors: list[str] = []

    search = search_provider or get_search_provider()
    llm = relevance_filter or get_relevance_filter()
    fetcher = page_fetcher or SafePageFetcher(
        timeout_seconds=settings.research_timeout_seconds,
        max_retries=settings.research_max_retries,
    )
    limit = max_results_per_query or settings.max_results_per_query
    workers = max(1, min(max_concurrency or settings.research_max_concurrency, 5))

    if not search.is_configured():
        msg = f"Search provider '{search.provider_name}' is missing SEARCH_API_KEY."
        errors.append(msg)
        _append_log(logs, "error", msg)
        run.status = "failed"
        run.completed_at = datetime.now(timezone.utc)
        run.errors_json = json.dumps(errors)
        run.logs_json = json.dumps(logs)
        run.note = msg
        db.commit()
        db.refresh(run)
        raise ProviderConfigError(msg)

    if not llm.is_configured():
        msg = f"LLM provider '{llm.provider_name}' is missing LLM_API_KEY."
        errors.append(msg)
        _append_log(logs, "error", msg)
        run.status = "failed"
        run.completed_at = datetime.now(timezone.utc)
        run.errors_json = json.dumps(errors)
        run.logs_json = json.dumps(logs)
        run.note = msg
        db.commit()
        db.refresh(run)
        raise ProviderConfigError(msg)

    product = db.scalar(select(Product).where(Product.product_id == (run.product_id or "P01")))
    if product is None:
        msg = f"Product '{run.product_id}' not found."
        errors.append(msg)
        run.status = "failed"
        run.completed_at = datetime.now(timezone.utc)
        run.errors_json = json.dumps(errors)
        run.logs_json = json.dumps(logs)
        db.commit()
        db.refresh(run)
        return run

    stmt = select(Account).order_by(Account.account_id)
    if account_ids:
        stmt = stmt.where(Account.account_id.in_(account_ids))
    accounts = list(db.scalars(stmt).all())

    # Snapshot plain values BEFORE committing or crossing thread boundaries
    product_id_val = product.product_id
    product_name_val = product.product_name
    product_desc_val = product.description
    account_snapshots = [
        {
            "account_id": a.account_id,
            "company_name": a.company_name,
            "target_role": a.target_role,
            "research_angles": a.research_angles,
            "official_career_url": a.official_career_url,
        }
        for a in accounts
    ]

    run.status = "running"
    run.account_ids_json = json.dumps([a["account_id"] for a in account_snapshots])
    _append_log(
        logs,
        "info",
        f"Starting research for {len(account_snapshots)} account(s) on {product_id_val}.",
    )
    db.commit()

    def _research_account(account: dict) -> dict:
        acc_logs: list[dict] = []
        acc_errors: list[str] = []
        queries = build_research_queries(
            company_name=account["company_name"],
            target_role=account["target_role"],
            research_angles=account["research_angles"],
            product_id=product_id_val,
            product_name=product_name_val,
            official_career_url=account["official_career_url"],
        )
        candidates = []
        queries_run = 0
        sources_found = 0
        sources_verified = 0
        rejected = 0

        for query in queries:
            queries_run += 1
            try:
                hits = search.search(query, max_results=limit)
            except Exception as exc:
                err = f"{account['company_name']}: search error ({type(exc).__name__})"
                acc_errors.append(err)
                _append_log(acc_logs, "warning", err, account["account_id"])
                continue

            sources_found += len(hits)
            for hit in hits:
                allowed, tier = classify_source_domain(hit.url, account["official_career_url"])
                if not allowed:
                    rejected += 1
                    _append_log(
                        acc_logs,
                        "info",
                        f"Rejected unapproved source ({tier}): {hit.domain or hit.url}",
                        account["account_id"],
                    )
                    continue

                fetched = fetcher.fetch(
                    hit.url,
                    fallback_title=hit.title,
                    known_date=hit.published_date,
                )
                if not fetched.accessible:
                    rejected += 1
                    _append_log(
                        acc_logs,
                        "info",
                        f"Skipped inaccessible source: {hit.url} ({fetched.error})",
                        account["account_id"],
                    )
                    continue

                sources_verified += 1
                evidence = build_extracted_evidence(
                    company_name=account["company_name"],
                    fetched=fetched,
                    source_tier=tier,
                    fallback_snippet=hit.snippet,
                )
                candidates.append((account, evidence))

        return {
            "account": account,
            "queries_run": queries_run,
            "sources_found": sources_found,
            "sources_verified": sources_verified,
            "rejected": rejected,
            "candidates": candidates,
            "logs": acc_logs,
            "errors": acc_errors,
        }

    # Bounded concurrency for search + page fetching
    all_candidates = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(_research_account, acc) for acc in account_snapshots]
        for future in as_completed(futures):
            res = future.result()
            run.companies_processed += 1
            run.queries_executed += res["queries_run"]
            run.sources_found += res["sources_found"]
            run.sources_verified += res["sources_verified"]
            run.rejected_signals += res["rejected"]
            all_candidates.extend(res["candidates"])
            logs.extend(res["logs"])
            errors.extend(res["errors"])

    # Deduplicate candidate canonical URLs across queries within the same run BEFORE calling LLM
    seen_urls: set[str] = set()
    unique_candidates = []
    for account, evidence in all_candidates:
        url_key = f"{account['account_id']}|{canonicalize_url(evidence.original_url)}"
        if url_key in seen_urls:
            run.duplicates_skipped += 1
            _append_log(
                logs,
                "info",
                f"In-run duplicate URL skipped: {evidence.source_domain}",
                account["account_id"],
            )
            continue
        seen_urls.add(url_key)
        unique_candidates.append((account, evidence))

    # Sequential AI evaluation + DB persistence (SQLAlchemy session stays single-threaded)
    for account, evidence in unique_candidates:
        run.signals_found += 1
        if evidence.published_date:
            run.verified_dates_count += 1
        try:
            assessment = llm.evaluate(
                product_name=product_name_val,
                product_description=product_desc_val,
                evidence=evidence,
                default_buyer_role=account["target_role"],
            )
        except LLMProviderError as exc:
            if exc.category == "rate_limited":
                run.rate_limited_requests += 1
            elif exc.category == "permanent_error":
                run.permanent_provider_errors += 1
            err = f"{account['company_name']}: {exc.category} ({exc})"
            errors.append(err)
            run.rejected_signals += 1
            _append_log(logs, "warning", err, account["account_id"])
            continue
        except Exception as exc:
            err = f"{account['company_name']}: AI relevance check failed ({type(exc).__name__})"
            errors.append(err)
            run.rejected_signals += 1
            _append_log(logs, "warning", err, account["account_id"])
            continue

        if not assessment.is_relevant:
            run.rejected_signals += 1
            _append_log(
                logs,
                "info",
                f"Rejected irrelevant signal from {evidence.source_domain}",
                account["account_id"],
            )
            continue

        date_verified = bool(evidence.published_date and evidence.published_date.strip())
        # Signals without verified publication dates must NOT be considered eligible automatically
        classification_eligible = bool(date_verified and evidence.original_url)

        missing = list(assessment.missing_evidence)
        if not date_verified and "publication_date" not in missing:
            missing.append("publication_date")

        lead_payload = LeadCreate(
            account_id=account["account_id"],
            company_name=account["company_name"],
            product_id=product_id_val,
            event_summary=assessment.event_summary,
            published_date=evidence.published_date if date_verified else None,
            exact_source_url=evidence.original_url,
            intent_label="Needs review",  # Provisional — Phase 4 handles Hot/Warm/Low
            reason=assessment.relevance_reason,
            buyer_role=assessment.suggested_buyer_role or account["target_role"],
            verified_contact=None,
            outreach_draft=None,
            status="New",
            supporting_evidence_extract=evidence.supporting_evidence_extract,
            retrieved_date=evidence.retrieved_date,
        )
        lead, created = create_lead_with_dedupe(db, lead_payload)
        if not created:
            run.duplicates_skipped += 1
            _append_log(
                logs,
                "info",
                f"Duplicate skipped (matched {lead.lead_id})",
                account["account_id"],
            )
            continue

        # Attach Phase 3 / 3.6 provenance & eligibility fields to newly persisted lead
        lead_row: Lead | None = db.get(Lead, lead.id)
        if lead_row is not None:
            lead_row.discovery_run_id = run.id
            lead_row.date_verified = date_verified
            lead_row.classification_eligible = classification_eligible
            lead_row.source_title = evidence.source_title
            lead_row.source_domain = evidence.source_domain
            lead_row.canonical_url = evidence.canonical_url
            lead_row.confidence = assessment.confidence
            lead_row.missing_evidence_json = json.dumps(missing)
            db.add(lead_row)
            db.commit()

        run.relevant_signals += 1
        if classification_eligible:
            run.classification_eligible_count += 1
        _append_log(
            logs,
            "info",
            f"Saved lead {lead.lead_id} from {evidence.source_domain} "
            f"(date_verified={date_verified}, eligible={classification_eligible})",
            account["account_id"],
        )

    run.completed_at = datetime.now(timezone.utc)
    if errors and (run.sources_verified > 0 or run.relevant_signals > 0):
        run.status = "partially_completed"
    elif errors and run.sources_verified == 0:
        run.status = "failed"
    else:
        run.status = "completed"

    run.errors_json = json.dumps(errors)
    run.logs_json = json.dumps(logs)
    db.add(run)
    db.commit()
    db.refresh(run)
    return run
