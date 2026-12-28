from datetime import datetime, timezone
import json
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Account, Product
from app.models.agent import AgentAccountRun, AgentRun
from app.services.agent.evidence_evaluator import evaluate_account_evidence_sufficiency
from app.services.agent.execution_logger import record_agent_step
from app.services.agent.planner import plan_next_action
from app.services.agent.research_tools import build_tool_registry
from app.services.research.base_provider import BaseSearchProvider
from app.services.research.page_fetcher import SafePageFetcher
from app.services.research.search_provider import get_search_provider


def _is_cancelled(db: Session, run_id: int) -> bool:
    db.expire_all()
    row = db.get(AgentRun, run_id)
    return row is not None and row.status == "cancelled"


def run_agent_orchestrator(
    db: Session,
    run_id: int,
    *,
    search_provider: BaseSearchProvider | None = None,
    page_fetcher: SafePageFetcher | None = None,
    use_llm_planner: bool = True,
    use_llm_classifier: bool = False,
    max_results_per_query: int = 3,
    include_decision_makers: bool = False,
    include_outreach: bool = False,
    max_dm_queries: int = 2,
) -> AgentRun:
    """
    Bounded autonomous Master Agent orchestrator:
    - Reuses existing evidence when already Qualified (avoids unnecessary calls)
    - Uses structured Groq planner (with deterministic fallback)
    - Executes only explicitly allowlisted tools
    - Respects max rounds, max queries, duplicate query prevention, and cancellation
    - Isolates per-account failures -> run becomes 'partial' if some succeed & some fail
    """
    run = db.get(AgentRun, run_id)
    if run is None:
        raise ValueError(f"AgentRun {run_id} not found")

    if run.status == "cancelled":
        return run

    search = search_provider or get_search_provider()
    fetcher = page_fetcher or SafePageFetcher(timeout_seconds=6.0, max_retries=1)
    registry = build_tool_registry(db, search_provider=search, page_fetcher=fetcher)

    product = db.scalar(select(Product).where(Product.product_id == run.product_id))
    product_id = product.product_id if product else run.product_id
    product_name = product.product_name if product else "High-volume hiring"
    account_ids: list[str] = json.loads(run.selected_accounts_json or "[]")

    step_num = 0
    succeeded_accounts = 0
    failed_accounts = 0

    def next_step() -> int:
        nonlocal step_num
        step_num += 1
        return step_num

    run.status = "planning"
    run.current_action = "initializing"
    db.commit()

    for account_id in account_ids:
        if _is_cancelled(db, run_id):
            run = db.get(AgentRun, run_id)
            assert run is not None
            run.completed_at = datetime.now(timezone.utc)
            run.stop_reason = "Cancelled by user."
            db.commit()
            return run

        account = db.scalar(select(Account).where(Account.account_id == account_id))
        if account is None:
            continue

        # Snapshot plain values
        acc_name = account.company_name
        acc_role = account.target_role
        acc_career = account.official_career_url

        acc_run = AgentAccountRun(
            agent_run_id=run_id,
            account_id=account_id,
            status="planning",
        )
        db.add(acc_run)
        run = db.get(AgentRun, run_id)
        assert run is not None
        run.current_account_id = account_id
        run.current_action = f"Checking existing evidence for {acc_name}"
        db.commit()

        try:
            existing = registry.invoke("get_existing_evidence", account_id=account_id)
            sufficiency = evaluate_account_evidence_sufficiency(existing)
            record_agent_step(
                db,
                agent_run_id=run_id,
                account_id=account_id,
                step_number=next_step(),
                action="get_existing_evidence",
                tool_name="get_existing_evidence",
                decision_reason=f"Check persisted evidence for {acc_name} before searching.",
                output_summary=(
                    f"{len(existing)} existing record(s); sufficient={sufficiency.is_sufficient}; "
                    f"gaps={sufficiency.missing_gaps}"
                ),
            )

            executed_queries: list[str] = []
            stop_reason = ""

            if sufficiency.is_sufficient:
                stop_reason = "Sufficient qualified evidence already exists; reused without new searches."
                record_agent_step(
                    db,
                    agent_run_id=run_id,
                    account_id=account_id,
                    step_number=next_step(),
                    action="stop_research",
                    tool_name=None,
                    decision_reason=stop_reason,
                )
            else:
                for round_num in range(1, run.max_research_rounds + 1):
                    if _is_cancelled(db, run_id):
                        stop_reason = "Cancelled by user."
                        break
                    if acc_run.queries_executed >= run.max_queries_per_account:
                        stop_reason = "Query budget reached."
                        break
                    if not search.is_configured():
                        raise RuntimeError("Tavily SEARCH/TAVILY API key is not configured.")

                    decision, used_llm_plan = plan_next_action(
                        company_name=acc_name,
                        product_name=product_name,
                        missing_gaps=sufficiency.missing_gaps,
                        executed_queries=executed_queries,
                        round_num=round_num,
                        use_llm=use_llm_planner,
                    )
                    if used_llm_plan:
                        acc_run.llm_calls += 1
                        run.total_llm_calls += 1

                    if decision.action == "stop_research" or not decision.search_query:
                        stop_reason = decision.reason
                        record_agent_step(
                            db,
                            agent_run_id=run_id,
                            account_id=account_id,
                            step_number=next_step(),
                            action="stop_research",
                            decision_reason=decision.reason,
                        )
                        break

                    query = decision.search_query.strip()
                    if query.lower() in {q.lower() for q in executed_queries}:
                        stop_reason = "Repeated search strategy prevented."
                        break

                    executed_queries.append(query)
                    acc_run.research_rounds = round_num
                    acc_run.queries_executed += 1
                    acc_run.search_calls += 1
                    run.total_search_calls += 1
                    run.status = "researching"
                    run.current_action = f"Searching signals for {acc_name} (round {round_num})"
                    db.commit()

                    hits = registry.invoke(
                        "search_public_signals",
                        query=query,
                        max_results=max_results_per_query,
                    )
                    record_agent_step(
                        db,
                        agent_run_id=run_id,
                        account_id=account_id,
                        step_number=next_step(),
                        action="search_public_signals",
                        tool_name="search_public_signals",
                        decision_reason=decision.reason,
                        input_summary=query,
                        output_summary=f"Retrieved {len(hits)} search result(s).",
                    )

                    new_valid_count = 0
                    run.status = "validating"
                    db.commit()
                    for hit in hits:
                        val = registry.invoke(
                            "validate_evidence",
                            company_name=acc_name,
                            official_career_url=acc_career,
                            hit=hit,
                        )
                        if not val["valid"]:
                            continue

                        run.status = "classifying"
                        db.commit()
                        cls_res = registry.invoke(
                            "classify_evidence",
                            account_id=account_id,
                            company_name=acc_name,
                            product_id=product_id,
                            product_name=product_name,
                            target_role=acc_role,
                            official_career_url=acc_career,
                            evidence=val["evidence"],
                            use_llm=use_llm_classifier,
                        )
                        if cls_res.get("used_llm"):
                            acc_run.llm_calls += 1
                            run.total_llm_calls += 1

                        if cls_res.get("duplicate"):
                            acc_run.duplicates_skipped += 1
                            run.total_duplicates_skipped += 1
                        else:
                            new_valid_count += 1
                            acc_run.evidence_discovered += 1
                            run.total_evidence_discovered += 1
                            if cls_res.get("eligible"):
                                run.total_eligible_evidence += 1

                    record_agent_step(
                        db,
                        agent_run_id=run_id,
                        account_id=account_id,
                        step_number=next_step(),
                        action="validate_evidence",
                        tool_name="validate_evidence",
                        decision_reason=f"Validated and classified round {round_num} results for {acc_name}.",
                        output_summary=f"{new_valid_count} new evidence record(s) saved.",
                    )

                    # Re-check sufficiency after round
                    refreshed = registry.invoke("get_existing_evidence", account_id=account_id)
                    sufficiency = evaluate_account_evidence_sufficiency(refreshed)
                    if sufficiency.is_sufficient:
                        stop_reason = "Sufficient qualified evidence discovered."
                        break
                    if new_valid_count == 0 and round_num >= 2:
                        stop_reason = "No new useful evidence discovered on follow-up search."
                        break

                if not stop_reason:
                    stop_reason = f"Reached max research rounds ({run.max_research_rounds})."

            # Final account-level aggregation
            run.status = "aggregating"
            db.commit()
            agg = registry.invoke(
                "aggregate_account_intelligence",
                account_id=account_id,
                product_id=product_id,
            )
            acc_run.final_intent = agg["intent_label"]
            acc_run.final_evidence_status = agg["evidence_status"]
            acc_run.stop_reason = stop_reason
            acc_run.status = "completed"
            run.completed_accounts += 1
            succeeded_accounts += 1
            record_agent_step(
                db,
                agent_run_id=run_id,
                account_id=account_id,
                step_number=next_step(),
                action="aggregate_account_intelligence",
                tool_name="aggregate_account_intelligence",
                decision_reason=f"Persist final account-level intelligence for {acc_name}.",
                output_summary=f"{agg['intent_label']} ({agg['evidence_status']})",
            )

            # Optional Phase 6 end-to-end stages for Qualified Hot/Warm accounts
            is_qualified_opportunity = (
                agg["evidence_status"] == "Qualified"
                and agg["intent_label"] in ("Hot", "Warm")
            )
            if include_decision_makers and is_qualified_opportunity:
                existing_dms = registry.invoke(
                    "get_existing_decision_makers",
                    account_id=account_id,
                )
                record_agent_step(
                    db,
                    agent_run_id=run_id,
                    account_id=account_id,
                    step_number=next_step(),
                    action="get_existing_decision_makers",
                    tool_name="get_existing_decision_makers",
                    decision_reason=f"Check stored decision-makers for {acc_name} before searching.",
                    output_summary=f"{len(existing_dms)} existing candidate(s).",
                )
                has_verified = any(
                    d["identity_verification_status"] in ("Verified", "Partially Verified")
                    for d in existing_dms
                )
                if not has_verified and not existing_dms:
                    dm_res = registry.invoke(
                        "discover_decision_makers",
                        account_id=account_id,
                        product_id=product_id,
                        agent_run_id=run_id,
                        max_queries=max_dm_queries,
                        max_results_per_query=max_results_per_query,
                        use_llm=use_llm_planner,
                    )
                    acc_run.search_calls += dm_res["search_calls"]
                    run.total_search_calls += dm_res["search_calls"]
                    record_agent_step(
                        db,
                        agent_run_id=run_id,
                        account_id=account_id,
                        step_number=next_step(),
                        action="discover_decision_makers",
                        tool_name="discover_decision_makers",
                        decision_reason=f"Discover public leadership contacts for qualified account {acc_name}.",
                        output_summary=dm_res["stop_reason"],
                    )
                    existing_dms = registry.invoke(
                        "get_existing_decision_makers",
                        account_id=account_id,
                    )

                if include_outreach:
                    from app.models.phase6 import OutreachDraft

                    refreshed_leads = registry.invoke("get_existing_evidence", account_id=account_id)
                    target_lead = next(
                        (
                            l
                            for l in refreshed_leads
                            if l.get("classification_eligible")
                            and l.get("intent_label") in ("Hot", "Warm")
                        ),
                        None,
                    )
                    if target_lead is not None:
                        existing_draft = db.scalar(
                            select(OutreachDraft).where(
                                OutreachDraft.lead_id == target_lead["lead_id"],
                                OutreachDraft.channel == "email",
                            )
                        )
                        if existing_draft is None:
                            preferred_dm = next(
                                (
                                    d
                                    for d in existing_dms
                                    if d["identity_verification_status"]
                                    in ("Verified", "Partially Verified")
                                ),
                                existing_dms[0] if existing_dms else None,
                            )
                            draft_res = registry.invoke(
                                "generate_outreach_draft",
                                lead_id=target_lead["lead_id"],
                                decision_maker_id=preferred_dm["id"] if preferred_dm else None,
                                channel="email",
                                use_llm=use_llm_planner,
                            )
                            if draft_res.get("generated_by_model") != "deterministic-template":
                                acc_run.llm_calls += 1
                                run.total_llm_calls += 1
                            record_agent_step(
                                db,
                                agent_run_id=run_id,
                                account_id=account_id,
                                step_number=next_step(),
                                action="generate_outreach_draft",
                                tool_name="generate_outreach_draft",
                                decision_reason=f"Generate grounded outreach draft for qualified lead {target_lead['lead_id']}.",
                                output_summary=(
                                    f"Draft #{draft_res['draft_id']} ({draft_res['validation_status']} / "
                                    f"{draft_res['draft_status']})"
                                ),
                            )
                        else:
                            record_agent_step(
                                db,
                                agent_run_id=run_id,
                                account_id=account_id,
                                step_number=next_step(),
                                action="generate_outreach_draft",
                                tool_name="generate_outreach_draft",
                                decision_reason=f"Reused existing email draft #{existing_draft.id} for {target_lead['lead_id']}.",
                                output_summary=f"Skipped duplicate draft; status={existing_draft.draft_status}.",
                            )
            db.commit()
        except Exception as exc:
            db.rollback()
            run = db.get(AgentRun, run_id)
            acc_run = db.get(AgentAccountRun, acc_run.id) if acc_run.id else acc_run
            if run is None:
                raise
            failed_accounts += 1
            run.total_errors += 1
            acc_run.status = "failed"
            acc_run.stop_reason = f"Account error: {str(exc)[:250]}"
            record_agent_step(
                db,
                agent_run_id=run_id,
                account_id=account_id,
                step_number=next_step(),
                action="stop_research",
                decision_reason=f"Stopped {acc_name} due to error.",
                status="failed",
                error_message=str(exc),
            )
            db.commit()

    run = db.get(AgentRun, run_id)
    assert run is not None
    run.completed_at = datetime.now(timezone.utc)
    run.current_account_id = None
    run.current_action = None

    if run.status == "cancelled":
        run.stop_reason = "Cancelled by user."
    elif failed_accounts > 0 and succeeded_accounts > 0:
        run.status = "partial"
        run.stop_reason = f"{succeeded_accounts} succeeded, {failed_accounts} failed."
    elif failed_accounts > 0 and succeeded_accounts == 0:
        run.status = "failed"
        run.stop_reason = "All selected accounts failed."
    else:
        run.status = "completed"
        run.stop_reason = f"Completed all {succeeded_accounts} account(s)."

    db.commit()
    db.refresh(run)
    return run
