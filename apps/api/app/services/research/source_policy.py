from urllib.parse import urlparse


# Restricted / low-quality / unapproved domains per Signal Rules
BLOCKED_DOMAIN_PATTERNS = (
    "reddit.com",
    "quora.com",
    "glassdoor.",
    "ambitionbox.com",
    "teamblind.com",
    "facebook.com",
    "instagram.com",
    "twitter.com",
    "x.com",
    "tiktok.com",
    "pinterest.com",
    # Low-quality job-alert aggregators & third-party job boards
    "studyfordreams.",
    "freejobalert",
    "sarkariresult",
    "jobriya.",
    "indgovtjobs.",
    "fresherslive.",
    "freshersworld.",
    "jobsforcommerce.",
    "jobbuzz.",
    "naukri.com",
    "timesjobs.com",
    "indeed.com",
    "shine.com",
    "foundit.in",
    "apna.co",
    "workindia.in",
)

# Reputable business news & public tender portals aligned with Signal Rules
REPUTABLE_NEWS_DOMAINS = (
    "economictimes.indiatimes.com",
    "livemint.com",
    "business-standard.com",
    "moneycontrol.com",
    "thehindubusinessline.com",
    "financialexpress.com",
    "reuters.com",
    "bloomberg.com",
    "cnbctv18.com",
    "ndtvprofit.com",
    "hrmorning.com",
    "peoplematters.in",
    "gem.gov.in",
    "eprocure.gov.in",
)


def extract_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or ""
        return host.lower().removeprefix("www.")
    except ValueError:
        return ""


def classify_source_domain(url: str, official_career_url: str | None = None) -> tuple[bool, str]:
    """
    Validate a candidate URL against approved public-source policy.
    Returns (is_allowed, source_tier).
    """
    domain = extract_domain(url)
    if not domain:
        return False, "invalid_url"

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        return False, "invalid_scheme"

    for blocked in BLOCKED_DOMAIN_PATTERNS:
        if blocked in domain:
            return False, "blocked_unapproved_source"

    if official_career_url:
        official_host = extract_domain(official_career_url)
        if official_host:
            official_parts = official_host.split(".")
            suffix = ".".join(official_parts[-3:]) if len(official_parts) >= 3 else official_host
            if domain == official_host or domain.endswith(f".{official_host}") or domain.endswith(suffix):
                return True, "official_company"

    if domain.endswith(".gov.in") or "tender" in domain or "procure" in domain:
        return True, "public_procurement"

    for approved in REPUTABLE_NEWS_DOMAINS:
        if domain == approved or domain.endswith(f".{approved}"):
            return True, "reputable_news"

    return True, "public_web_secondary"
