import hashlib
import re
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse


_TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "ref",
    "fbclid",
    "gclid",
    "igshid",
    "mc_cid",
    "mc_eid",
}


def normalize_text(value: str | None) -> str:
    """Lowercase, collapse whitespace, and strip trivial punctuation."""
    if not value:
        return ""
    cleaned = re.sub(r"[^a-z0-9\s]+", " ", value.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def canonicalize_url(raw_url: str | None) -> str:
    """
    Normalize URL scheme, host, path slashes, trailing slash, fragment,
    and strip common tracking query parameters.
    Preserves distinct non-tracking query parameters.
    """
    if not raw_url:
        return ""
    trimmed = raw_url.strip()
    if not trimmed:
        return ""
    parsed = urlparse(trimmed)
    if not parsed.scheme or not parsed.netloc:
        return normalize_text(trimmed)

    host = parsed.netloc.lower()
    if host.startswith("www."):
        host = host[4:]

    path = re.sub(r"/+", "/", parsed.path).rstrip("/")
    query_pairs = [
        (k.lower(), v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if k.lower() not in _TRACKING_PARAMS
    ]
    query_pairs.sort()
    query = urlencode(query_pairs)
    # Fragment is stripped so `#why-axis-bank` and the base page normalize identically
    return urlunparse((parsed.scheme.lower(), host, path, "", query, ""))


def compute_event_fingerprint(
    company_name: str,
    source_url: str | None = None,
    event_identifier_or_summary: str | None = None,
) -> str:
    """
    Generate a deterministic SHA-256 event fingerprint from:
    - Normalized company name
    - Canonical source URL (when available)
    - Normalized event identifier or summary
    """
    parts = [
        normalize_text(company_name),
        canonicalize_url(source_url),
        normalize_text(event_identifier_or_summary),
    ]
    payload = "|".join(parts).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()
