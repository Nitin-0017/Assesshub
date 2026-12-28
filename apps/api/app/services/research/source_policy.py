from urllib.parse import urlparse


# Restricted / low-quality / unapproved domains per Signal Rules & Phase 3.7 audit
RESTRICTED_DOMAIN_PATTERNS = (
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
    # Low-quality job-alert aggregators & unverified third-party repost boards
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
    # Questionable Phase 3.7 domains downgraded/blocked
    "placement-officer.com",
    "jobshint.in",
    "resumegyani.com",
    "technicalgovernmentjobstudy.com",
    "getmereferred.com",
    "scribd.com",
)

# Secondary / manual-review domains (usable for awareness, NOT automatic high-intent proof)
SECONDARY_REVIEW_DOMAINS = (
    "affairscloud.com",
    "reveliolabs.com",
    "linkedin.com",
)

# Reputable independent business news, HR trade & public tender portals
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
    "hrkatha.com",
)

PUBLIC_PROCUREMENT_DOMAINS = (
    "gem.gov.in",
    "eprocure.gov.in",
)

# Backwards-compatible alias for existing imports
BLOCKED_DOMAIN_PATTERNS = RESTRICTED_DOMAIN_PATTERNS


def extract_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or ""
        return host.lower().removeprefix("www.")
    except ValueError:
        return ""


def classify_source_domain(url: str, official_career_url: str | None = None) -> tuple[bool, str]:
    """
    Validate a candidate URL against approved public-source policy.
    Returns (is_allowed, source_category).

    Categories:
      - official_careers
      - official_publication
      - official_company
      - public_procurement
      - reputable_news
      - secondary_source
      - restricted_or_unreliable (blocked)
    """
    domain = extract_domain(url)
    if not domain:
        return False, "restricted_or_unreliable"

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        return False, "restricted_or_unreliable"

    lower_url = url.lower()

    for blocked in RESTRICTED_DOMAIN_PATTERNS:
        if blocked in domain:
            return False, "restricted_or_unreliable"

    if official_career_url:
        official_host = extract_domain(official_career_url)
        if official_host:
            official_parts = official_host.split(".")
            suffix = ".".join(official_parts[-3:]) if len(official_parts) >= 3 else official_host
            if domain == official_host or domain.endswith(f".{official_host}") or domain.endswith(suffix):
                if "annual-report" in lower_url or "press-release" in lower_url or lower_url.endswith(".pdf"):
                    return True, "official_publication"
                if "career" in domain or "/career" in lower_url:
                    return True, "official_careers"
                return True, "official_company"

    if (
        domain.endswith(".gov.in")
        or any(domain == d or domain.endswith(f".{d}") for d in PUBLIC_PROCUREMENT_DOMAINS)
        or "tender" in domain
        or "procure" in domain
    ):
        return True, "public_procurement"

    for approved in REPUTABLE_NEWS_DOMAINS:
        if domain == approved or domain.endswith(f".{approved}"):
            return True, "reputable_news"

    for secondary in SECONDARY_REVIEW_DOMAINS:
        if domain == secondary or domain.endswith(f".{secondary}"):
            return True, "secondary_source"

    return True, "secondary_source"
