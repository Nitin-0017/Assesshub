import re
from app.services.research.base_provider import ExtractedEvidence, FetchedSource


_HIRING_TERMS = (
    "hire",
    "hiring",
    "recruit",
    "assessment",
    "tender",
    "rfp",
    "vendor",
    "branch",
    "campus",
    "graduate",
    "talent",
    "workforce",
    "expansion",
    "onboarding",
    "screening",
)

# Strictly explicit publication-date metadata patterns (never guesses or infers dates)
_DATE_PATTERNS = (
    re.compile(r'property=["\']article:published_time["\'][^>]*content=["\'](\d{4}-\d{2}-\d{2})', re.I),
    re.compile(r'content=["\'](\d{4}-\d{2}-\d{2})[^"\']*["\'][^>]*property=["\']article:published_time["\']', re.I),
    re.compile(r'property=["\']og:published_time["\'][^>]*content=["\'](\d{4}-\d{2}-\d{2})', re.I),
    re.compile(r'"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})', re.I),
    re.compile(r'name=["\'](?:pubdate|publish-date|publication_date|date)["\'][^>]*content=["\'](\d{4}-\d{2}-\d{2})', re.I),
    re.compile(r'<time[^>]+datetime=["\'](\d{4}-\d{2}-\d{2})', re.I),
)


def extract_published_date_from_html(html: str) -> str | None:
    """Extract an ISO YYYY-MM-DD publication date only when explicitly present in source HTML."""
    if not html:
        return None
    for pattern in _DATE_PATTERNS:
        match = pattern.search(html)
        if match:
            return match.group(1)
    return None


def extract_verbatim_quote(text: str, max_chars: int = 320) -> str:
    """
    Pick a short verbatim quotation from retrieved source text that contains
    hiring/assessment terms when available. Never synthesizes or rewrites text.
    """
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if not cleaned:
        return ""

    sentences = re.split(r"(?<=[.!?])\s+", cleaned)
    best_sentence = sentences[0]
    best_score = -1
    for sentence in sentences:
        lower = sentence.lower()
        score = sum(1 for term in _HIRING_TERMS if term in lower)
        if 25 <= len(sentence) <= max_chars and score > best_score:
            best_score = score
            best_sentence = sentence

    if len(best_sentence) > max_chars:
        return best_sentence[: max_chars - 3].rstrip() + "..."
    return best_sentence


def build_extracted_evidence(
    *,
    company_name: str,
    fetched: FetchedSource,
    source_tier: str,
    fallback_snippet: str = "",
) -> ExtractedEvidence:
    quote_source = fetched.text if fetched.text.strip() else fallback_snippet
    quote = extract_verbatim_quote(quote_source)
    summary_hint = quote[:200] if quote else fetched.title

    return ExtractedEvidence(
        company_name=company_name,
        source_title=fetched.title or fetched.domain,
        original_url=fetched.original_url,
        canonical_url=fetched.canonical_url,
        source_domain=fetched.domain,
        # Strictly separate from retrieved_date; remains None when unverified
        published_date=fetched.published_date,
        retrieved_date=fetched.retrieved_date,
        supporting_evidence_extract=quote,
        event_summary_hint=summary_hint,
        source_tier=source_tier,
    )
