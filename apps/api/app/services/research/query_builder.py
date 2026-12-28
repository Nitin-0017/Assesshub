from datetime import datetime, timezone
from urllib.parse import urlparse


def _hostname(url: str | None) -> str | None:
    if not url:
        return None
    try:
        host = urlparse(url).hostname
        return host.lower().removeprefix("www.") if host else None
    except ValueError:
        return None


def build_research_queries(
    *,
    company_name: str,
    target_role: str,
    research_angles: str | None,
    product_id: str,
    product_name: str,
    official_career_url: str | None = None,
    reference_year: int | None = None,
) -> list[str]:
    """
    Build targeted public-source queries tailored to the company, product use case,
    and workbook research angles while avoiding irrelevant general corporate news.
    """
    year = reference_year or datetime.now(timezone.utc).year
    name = company_name.strip()
    queries: list[str] = []

    if product_id.upper() == "P01":
        queries.append(
            f'"{name}" (recruitment drive OR bulk hiring OR mass hiring OR branch expansion hiring) {year}'
        )
        queries.append(
            f'"{name}" (assessment vendor OR hiring tender OR RFP OR talent acquisition transformation) {year}'
        )
    else:
        queries.append(f'"{name}" "{product_name}" hiring announcement {year}')

    if research_angles and research_angles.strip():
        queries.append(f'"{name}" ({research_angles.strip()}) hiring {year}')

    career_host = _hostname(official_career_url)
    if career_host:
        queries.append(f"site:{career_host} hiring OR careers OR recruitment")
    elif target_role.strip():
        queries.append(f'"{name}" "{target_role.strip()}" recruitment {year}')

    # Deduplicate while preserving order
    seen: set[str] = set()
    unique: list[str] = []
    for q in queries:
        key = q.lower().strip()
        if key not in seen:
            seen.add(key)
            unique.append(q)
    return unique
