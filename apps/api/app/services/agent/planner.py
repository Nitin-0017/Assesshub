import json
import time
import httpx
from pydantic import ValidationError
from app.core.config import settings
from app.services.agent.prompts import PLANNER_SYSTEM_PROMPT
from app.services.agent.schemas import AgentPlanDecision
from app.services.research.relevance_filter import _extract_json_object, _parse_retry_after


def _fallback_plan(
    *,
    company_name: str,
    product_name: str,
    missing_gaps: list[str],
    executed_queries: list[str],
    round_num: int,
) -> AgentPlanDecision:
    executed_lower = {q.lower().strip() for q in executed_queries}
    candidates = [
        f'"{company_name}" recruitment drive bulk hiring press release 2026',
        f'"{company_name}" assessment platform OR hiring tender OR RFP 2026',
        f'"{company_name}" "{product_name}" campus OR branch expansion 2026',
    ]
    for q in candidates:
        if q.lower().strip() not in executed_lower:
            gap_text = ", ".join(missing_gaps) if missing_gaps else "insufficient evidence"
            return AgentPlanDecision(
                action="search_public_signals",
                reason=f"Round {round_num} deterministic follow-up targeting: {gap_text}.",
                search_query=q,
                expected_signal="recruitment_drive",
                should_continue=True,
            )
    return AgentPlanDecision(
        action="stop_research",
        reason="All planned search strategies have been exhausted.",
        search_query=None,
        expected_signal=None,
        should_continue=False,
    )


def plan_next_action(
    *,
    company_name: str,
    product_name: str,
    missing_gaps: list[str],
    executed_queries: list[str],
    round_num: int,
    use_llm: bool = True,
) -> tuple[AgentPlanDecision, bool]:
    """
    Use Groq to choose the next adaptive research query (or stop).
    Falls back cleanly to deterministic planning when LLM is unavailable or invalid.
    Returns (decision, used_llm).
    """
    api_key = settings.effective_llm_api_key
    if not use_llm or not api_key:
        return (
            _fallback_plan(
                company_name=company_name,
                product_name=product_name,
                missing_gaps=missing_gaps,
                executed_queries=executed_queries,
                round_num=round_num,
            ),
            False,
        )

    endpoint = (
        "https://api.groq.com/openai/v1/chat/completions"
        if settings.llm_provider.strip().lower() == "groq"
        else "https://api.openai.com/v1/chat/completions"
    )
    payload = {
        "model": settings.effective_llm_model,
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": PLANNER_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "company_name": company_name,
                        "product_name": product_name,
                        "missing_evidence_gaps": missing_gaps,
                        "already_executed_queries": executed_queries,
                        "current_round": round_num,
                    },
                    ensure_ascii=False,
                ),
            },
        ],
    }
    headers = {"Authorization": f"Bearer {api_key}"}

    with httpx.Client(timeout=settings.research_timeout_seconds) as client:
        for attempt in range(2):
            try:
                resp = client.post(endpoint, json=payload, headers=headers)
                if resp.status_code == 429 and attempt == 0:
                    delay = _parse_retry_after(resp.headers.get("Retry-After")) or 1.5
                    time.sleep(min(delay, 6.0))
                    continue
                if resp.status_code >= 400:
                    break
                content = resp.json()["choices"][0]["message"]["content"]
                decision = AgentPlanDecision.model_validate(json.loads(_extract_json_object(content)))
                # Reject repeated queries or invalid non-planner actions
                if decision.action == "search_public_signals":
                    if not decision.search_query or decision.search_query.lower().strip() in {
                        q.lower().strip() for q in executed_queries
                    }:
                        break
                    return decision, True
                if decision.action == "stop_research":
                    return decision, True
                break
            except (json.JSONDecodeError, ValidationError, httpx.HTTPError, KeyError, IndexError):
                break

    return (
        _fallback_plan(
            company_name=company_name,
            product_name=product_name,
            missing_gaps=missing_gaps,
            executed_queries=executed_queries,
            round_num=round_num,
        ),
        False,
    )
