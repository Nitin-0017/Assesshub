import re
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser
import httpx
from app.services.dedupe import canonicalize_url
from app.services.research.base_provider import FetchedSource
from app.services.research.evidence_extractor import extract_published_date_from_html
from app.services.research.source_policy import extract_domain


_USER_AGENT = "AssessHubIntelligenceBot/0.3 (+https://www.assesshub.com/)"


class _TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._skip_depth = 0
        self._in_title = False
        self.title_parts: list[str] = []
        self.text_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        if t in ("script", "style", "noscript", "svg"):
            self._skip_depth += 1
        elif t == "title":
            self._in_title = True

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("script", "style", "noscript", "svg") and self._skip_depth > 0:
            self._skip_depth -= 1
        elif t == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0:
            return
        cleaned = data.strip()
        if not cleaned:
            return
        if self._in_title:
            self.title_parts.append(cleaned)
        else:
            self.text_parts.append(cleaned)


class SafePageFetcher:
    """
    Fetches public web pages conservatively:
    - Respects robots.txt (skips disallowed URLs)
    - Enforces request timeout and max retries
    - Never bypasses authentication, paywalls, or CAPTCHAs (treats 401/403/429 as inaccessible)
    """

    def __init__(
        self,
        *,
        timeout_seconds: float = 15.0,
        max_retries: int = 2,
        respect_robots: bool = True,
        client: httpx.Client | None = None,
    ) -> None:
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries
        self.respect_robots = respect_robots
        self._client = client
        self._robots_cache: dict[str, RobotFileParser | None] = {}

    def _is_allowed_by_robots(self, url: str) -> bool:
        if not self.respect_robots:
            return True
        parsed = urlparse(url)
        base = f"{parsed.scheme}://{parsed.netloc}"
        if base not in self._robots_cache:
            rp = RobotFileParser()
            rp.set_url(f"{base}/robots.txt")
            try:
                client = self._client or httpx.Client(timeout=min(self.timeout_seconds, 5.0))
                resp = client.get(f"{base}/robots.txt", headers={"User-Agent": _USER_AGENT})
                if resp.status_code == 200:
                    rp.parse(resp.text.splitlines())
                    self._robots_cache[base] = rp
                else:
                    self._robots_cache[base] = None
                if self._client is None:
                    client.close()
            except Exception:
                self._robots_cache[base] = None
        rp = self._robots_cache.get(base)
        if rp is None:
            return True
        return rp.can_fetch(_USER_AGENT, url)

    def fetch(self, url: str, fallback_title: str = "", known_date: str | None = None) -> FetchedSource:
        retrieved = datetime.now(timezone.utc).date().isoformat()
        canonical = canonicalize_url(url)
        domain = extract_domain(url)

        if not self._is_allowed_by_robots(url):
            return FetchedSource(
                original_url=url,
                canonical_url=canonical,
                domain=domain,
                title=fallback_title or domain,
                text="",
                published_date=known_date,
                retrieved_date=retrieved,
                accessible=False,
                error="Disallowed by robots.txt",
            )

        last_error = "Unable to fetch page"
        owns_client = self._client is None
        client = self._client or httpx.Client(
            timeout=self.timeout_seconds,
            follow_redirects=True,
            headers={"User-Agent": _USER_AGENT},
        )
        try:
            for attempt in range(self.max_retries + 1):
                try:
                    resp = client.get(url)
                    if resp.status_code in (401, 403, 429):
                        return FetchedSource(
                            original_url=url,
                            canonical_url=canonical,
                            domain=domain,
                            title=fallback_title or domain,
                            text="",
                            published_date=known_date,
                            retrieved_date=retrieved,
                            accessible=False,
                            error=f"Access restricted (HTTP {resp.status_code}); not bypassed.",
                        )
                    resp.raise_for_status()
                    content_type = (resp.headers.get("content-type") or "").lower()
                    if content_type and not any(
                        t in content_type for t in ("text/", "html", "xml", "json")
                    ):
                        return FetchedSource(
                            original_url=url,
                            canonical_url=canonical,
                            domain=domain,
                            title=fallback_title or domain,
                            text="",
                            published_date=known_date,
                            retrieved_date=retrieved,
                            accessible=False,
                            error=f"Unsupported binary content-type: {content_type.split(';')[0]}",
                        )
                    html = resp.text[:250_000].replace("\x00", "")
                    parser = _TextExtractor()
                    parser.feed(html)
                    extracted_title = (
                        " ".join(parser.title_parts).replace("\x00", "").strip()
                        or fallback_title
                        or domain
                    )
                    extracted_text = re.sub(r"\s+", " ", " ".join(parser.text_parts)).replace("\x00", "").strip()[:12_000]
                    pub_date = known_date or extract_published_date_from_html(html)
                    return FetchedSource(
                        original_url=url,
                        canonical_url=canonical,
                        domain=domain,
                        title=extracted_title[:400],
                        text=extracted_text,
                        published_date=pub_date,
                        retrieved_date=retrieved,
                        accessible=True,
                    )
                except httpx.HTTPError as exc:
                    last_error = f"HTTP error on attempt {attempt + 1}: {type(exc).__name__}"
        finally:
            if owns_client:
                client.close()

        return FetchedSource(
            original_url=url,
            canonical_url=canonical,
            domain=domain,
            title=fallback_title or domain,
            text="",
            published_date=known_date,
            retrieved_date=retrieved,
            accessible=False,
            error=last_error,
        )
