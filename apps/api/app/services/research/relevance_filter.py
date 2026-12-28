import json
import time
import httpx
from pydantic import ValidationError
from app.core.config import settings
from app.services.research.base_provider import (
    BaseRelevanceFilter,
    ExtractedEvidence,
    ProviderConfigError,
    RelevanceAssessment,
)


_SYSTEM_PROMPT = """You are an evidence-grounded B2B sales research analyst for AssessHub.
Determine whether the PROVIDED public source extract indicates a relevant hiring, expansion,
or recruitment-technology signal for the specified AssessHub product use case.

Strict rules:
- Use ONLY facts present in the provided evidence extract.
- Do NOT invent hiring counts, contacts, publication dates, source URLs, or vendor requirements.
- Do NOT assign Hot, Warm, or Low intent (that is deferred to Phase 4).
- If publication date is missing, include "publication_date" in missing_evidence.
- Return valid JSON matching this schema exactly:
{
  "is_relevant": boolean,
  "event_summary": string,
  "relevance_reason": string,
  "confidence": number between 0 and 1,
  "missing_evidence": string[],
  "suggested_buyer_role": string or null
}"""


def _build_user_prompt(
    *,
    product_name: str,
    product_description: str,
    evidence: ExtractedEvidence,
    default_buyer_role: str,
) -> str:
    return json.dumps(
        {
            "product_name": product_name,
            "product_description": product_description,
            "company_name": evidence.company_name,
            "default_buyer_role": default_buyer_role,
            "source_title": evidence.source_title,
            "source_domain": evidence.source_domain,
            "published_date": evidence.published_date,
            "retrieved_date": evidence.retrieved_date,
            "evidence_extract": evidence.supporting_evidence_extract,
        },
        ensure_ascii=False,
    )


class OpenAIRelevanceFilter(BaseRelevanceFilter):
    provider_name = "openai"
    _DEFAULT_ENDPOINT = "https://api.openai.com/v1/chat/completions"

    def __init__(
        self,
        *,
        api_key: str | None = None,
        model: str | None = None,
        endpoint: str | None = None,
        provider_name: str = "openai",
        timeout_seconds: float | None = None,
    ) -> None:
        self.provider_name = provider_name
        self._api_key = (
            api_key if api_key is not None else settings.effective_llm_api_key
        ).strip()
        self._model = (model or settings.effective_llm_model).strip()
        self._endpoint = endpoint or self._DEFAULT_ENDPOINT
        self._timeout = timeout_seconds or settings.research_timeout_seconds

    def is_configured(self) -> bool:
        return bool(self._api_key)

    def evaluate(
        self,
        *,
        product_name: str,
        product_description: str,
        evidence: ExtractedEvidence,
        default_buyer_role: str,
    ) -> RelevanceAssessment:
        if not self.is_configured():
            raise ProviderConfigError(
                "LLM_API_KEY is not configured. Set LLM_PROVIDER, LLM_API_KEY, and LLM_MODEL in .env."
            )

        body = {
            "model": self._model,
            "temperature": 0.0,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": _SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": _build_user_prompt(
                        product_name=product_name,
                        product_description=product_description,
                        evidence=evidence,
                        default_buyer_role=default_buyer_role,
                    ),
                },
            ],
        }
        headers = {"Authorization": f"Bearer {self._api_key}"}

        last_exc: Exception | None = None
        with httpx.Client(timeout=self._timeout) as client:
            for attempt in range(settings.research_max_retries + 1):
                try:
                    resp = client.post(self._endpoint, json=body, headers=headers)
                    if resp.status_code == 429 and attempt < settings.research_max_retries:
                        time.sleep(1.5 * (attempt + 1))
                        continue
                    resp.raise_for_status()
                    content = resp.json()["choices"][0]["message"]["content"]
                    break
                except Exception as exc:
                    last_exc = exc
                    if attempt < settings.research_max_retries:
                        time.sleep(1.0 * (attempt + 1))
                        continue
                    raise
            else:
                raise RuntimeError(
                    f"LLM request failed after retries: {type(last_exc).__name__}"
                )

        try:
            parsed = json.loads(content)
            return RelevanceAssessment.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError, KeyError, IndexError) as exc:
            raise ValueError(f"LLM returned invalid structured relevance output: {exc}") from exc


def get_relevance_filter() -> BaseRelevanceFilter:
    provider = settings.llm_provider.strip().lower()
    if provider == "openai":
        return OpenAIRelevanceFilter(provider_name="openai")
    if provider == "groq":
        return OpenAIRelevanceFilter(
            provider_name="groq",
            endpoint="https://api.groq.com/openai/v1/chat/completions",
            model=settings.llm_model or "openai/gpt-oss-20b",
        )
    raise ProviderConfigError(f"Unsupported LLM_PROVIDER: {provider}")
