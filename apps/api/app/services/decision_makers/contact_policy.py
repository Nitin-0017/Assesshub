import re


_PERSONAL_EMAIL_DOMAINS = (
    "gmail.com",
    "yahoo.com",
    "yahoo.co.in",
    "outlook.com",
    "hotmail.com",
    "icloud.com",
    "protonmail.com",
    "rediffmail.com",
)

_EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def validate_public_business_email(
    candidate_email: str | None,
    *,
    source_text: str,
    profile_url: str | None = None,
) -> tuple[str | None, str]:
    """
    Strict contact privacy policy:
    - Rejects guessed or pattern-generated emails (must appear verbatim in source_text!)
    - Rejects personal email domains (gmail, yahoo, etc.)
    - Returns (email_or_none, contact_verification_status)
    """
    if not candidate_email or not candidate_email.strip():
        return None, "public_profile_only" if profile_url else "no_public_email"

    email = candidate_email.strip().lower()
    if not _EMAIL_RE.match(email):
        return None, "rejected_private_contact"

    domain = email.split("@", 1)[1]
    if domain in _PERSONAL_EMAIL_DOMAINS:
        return None, "rejected_private_contact"

    # Must appear verbatim in the retrieved public source text (blocks guessed emails!)
    if email not in (source_text or "").lower():
        return None, "rejected_private_contact"

    return email, "verified_public_email"
