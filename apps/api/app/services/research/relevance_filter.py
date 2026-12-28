import json
import random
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


class LLMProviderError(RuntimeError):
    """Sanitized provider error carrying a safe category for observability."""

    def __init__(self, category: str, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.category = category  # rate_limited | permanent_error | transient_error | invalid_output
        self.status_code = status_code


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


def _extract_json_object(raw_content: str) -> str:
    """Safely strip optional markdown code fences around a JSON object."""
    text = (raw_content or "").strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start >= 0 and end > start:
        return text[start : end + 1]
    return text


def _parse_retry_after(header_value: str | None) -> float | None:
    if not header_value:
        return None
    try:
        seconds = float(header_value.strip())
        return max(0.0, min(seconds, 30.0))
    except ValueError:
        return None


class OpenAIRelevanceFilter(BaseRelevanceFilter):
    provider_name = "openai"
    _DEFAULT_ENDPOINT = "https://api.openai.com/v1/chat/completions"
    _PERMANENT_STATUSES = {400, 401, 403, 404}
    _TRANSIENT_STATUSES = {500, 502, 503, 504}

    def __init__(
        self,
        *,
        api_key: str | None = None,
        model: str | None = None,
        endpoint: str | None = None,
        provider_name: str = "openai",
        timeout_seconds: float | None = None,
        max_retries: int | None = None,
        pacing_seconds: float | None = None,
    ) -> None:
        self.provider_name = provider_name
        self._api_key = (
            api_key if api_key is not None else settings.effective_llm_api_key
        ).strip()
        self._model = (model or settings.effective_llm_model).strip()
        self._endpoint = endpoint or self._DEFAULT_ENDPOINT
        self._timeout = timeout_seconds or settings.research_timeout_seconds
        self._max_retries = max_retries if max_retries is not None else settings.research_max_retries
        self._pacing = pacing_seconds if pacing_seconds is not None else settings.llm_pacing_seconds
        self._last_call_at = 0.0

    def is_configured(self) -> bool:
        return bool(self._api_key)

    def _pace(self) -> None:
        if self._pacing <= 0:
            return
        elapsed = time.monotonic() - self._last_call_at
        if elapsed < self._pacing:
            time.sleep(self._pacing - elapsed)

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
                "GROQ_API_KEY / LLM_API_KEY is not configured. Set it in .env."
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

        content: str | None = None
        last_error: LLMProviderError | None = None

        with httpx.Client(timeout=self._timeout) as client:
            for attempt in range(self._max_retries + 1):
                self._pace()
                try:
                    resp = client.post(self._endpoint, json=body, headers=headers)
                    self._last_call_at = time.monotonic()

                    # Permanent client errors: never retry (invalid key, bad model, forbidden)
                    if resp.status_code in self._PERMANENT_STATUSES:
                        raise LLMProviderError(
                            category="permanent_error",
                            message=f"{self.provider_name} permanent error (HTTP {resp.status_code})",
                            status_code=resp.status_code,
                        )

                    # Rate limited: respect Retry-After + bounded exponential backoff with jitter
                    if resp.status_code == 429:
                        last_error = LLMProviderError(
                            category="rate_limited",
                            message=f"{self.provider_name} rate limited (HTTP 429)",
                            status_code=429,
                        )
                        if attempt < self._max_retries:
                            retry_after = _parse_retry_after(resp.headers.get("Retry-After"))
                            delay = retry_after if retry_after is not None else min(
                                12.0, (1.5 ** (attempt + 1)) + random.uniform(0.15, 0.65)
                            )
                            time.sleep(delay)
                            continue
                        raise last_error

                    # Transient 5xx errors: bounded exponential backoff with jitter
                    if resp.status_code in self._TRANSIENT_STATUSES:
                        last_error = LLMProviderError(
                            category="transient_error",
                            message=f"{self.provider_name} transient error (HTTP {resp.status_code})",
                            status_code=resp.status_code,
                        )
                        if attempt < self._max_retries:
                            delay = min(10.0, (1.5 ** (attempt + 1)) + random.uniform(0.1, 0.5))
                            time.sleep(delay)
                            continue
                        raise last_error

                    resp.raise_for_status()
                    content = resp.json()["choices"][0]["message"]["content"]
                    try:
                        parsed = json.loads(_extract_json_object(content))
                        return RelevanceAssessment.model_validate(parsed)
                    except (json.JSONDecodeError, ValidationError, KeyError, IndexError) as exc:
                        last_error = LLMProviderError(
                            category="invalid_output",
                            message=f"{self.provider_name} returned invalid structured output",
                        )
                        if attempt < self._max_retries:
                            time.sleep(0.6)
                            continue
                        raise last_error from exc
                except LLMProviderError:
                    raise
                except httpx.HTTPError as exc:
                    self._last_call_at = time.monotonic()
                    last_error = LLMProviderError(
                        category="transient_error",
                        message=f"{self.provider_name} network error ({type(exc).__name__})",
                    )
                    if attempt < self._max_retries:
                        time.sleep(min(8.0, (1.3 ** (attempt + 1)) + random.uniform(0.1, 0.4)))
                        continue
                    raise last_error from exc

        raise last_error or LLMProviderError("transient_error", "Empty LLM response")


def get_relevance_filter() -> BaseRelevanceFilter:
    provider = settings.llm_provider.strip().lower()
    if provider == "openai":
        return OpenAIRelevanceFilter(provider_name="openai")
    if provider == "groq":
        return OpenAIRelevanceFilter(
            provider_name="groq",
            endpoint="https://api.groq.com/openai/v1/chat/completions",
            model=settings.effective_llm_model,
        )
    raise ProviderConfigError(f"Unsupported LLM_PROVIDER: {provider}")
