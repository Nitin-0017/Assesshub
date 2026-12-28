import httpx
from app.core.config import settings
from app.services.research.base_provider import (
    BaseSearchProvider,
    ProviderConfigError,
    SearchResult,
)
from app.services.research.source_policy import extract_domain


class TavilySearchProvider(BaseSearchProvider):
    provider_name = "tavily"
    _ENDPOINT = "https://api.tavily.com/search"

    def __init__(
        self,
        *,
        api_key: str | None = None,
        timeout_seconds: float | None = None,
        max_retries: int | None = None,
    ) -> None:
        self._api_key = (
            api_key if api_key is not None else settings.effective_search_api_key
        ).strip()
        self._timeout = timeout_seconds or settings.research_timeout_seconds
        self._max_retries = max_retries if max_retries is not None else settings.research_max_retries

    def is_configured(self) -> bool:
        return bool(self._api_key)

    def search(self, query: str, max_results: int = 5) -> list[SearchResult]:
        if not self.is_configured():
            raise ProviderConfigError(
                "SEARCH_API_KEY is not configured. Set SEARCH_PROVIDER and SEARCH_API_KEY in .env."
            )

        payload = {
            "api_key": self._api_key,
            "query": query,
            "search_depth": "basic",
            "max_results": max(1, min(max_results, 10)),
            "include_raw_content": False,
        }

        last_exc: Exception | None = None
        with httpx.Client(timeout=self._timeout) as client:
            for _ in range(self._max_retries + 1):
                try:
                    resp = client.post(self._ENDPOINT, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    results: list[SearchResult] = []
                    for item in data.get("results", []):
                        url = str(item.get("url") or "").strip()
                        if not url:
                            continue
                        results.append(
                            SearchResult(
                                title=str(item.get("title") or "").strip() or extract_domain(url),
                                url=url,
                                snippet=str(item.get("content") or "").strip(),
                                published_date=item.get("published_date") or None,
                                domain=extract_domain(url),
                            )
                        )
                    return results
                except Exception as exc:
                    last_exc = exc

        raise RuntimeError(f"Tavily search failed after retries: {type(last_exc).__name__}")


def get_search_provider() -> BaseSearchProvider:
    provider = settings.search_provider.strip().lower()
    if provider == "tavily":
        return TavilySearchProvider()
    raise ProviderConfigError(f"Unsupported SEARCH_PROVIDER: {provider}")
