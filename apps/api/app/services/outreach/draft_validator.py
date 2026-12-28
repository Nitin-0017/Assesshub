import re


_PLACEHOLDER_RE = re.compile(r"\[(?:insert|your|company|name|date|metric|link|title)[^\]]*\]", re.I)
_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_GREETING_SALUTATION_RE = re.compile(r"^(?:hello|hi|dear|hey)\b", re.I)
_MALFORMED_TRAILING_PUNCT_RE = re.compile(r"(?:\s*[,.;:!?]\s*){2,}$|\s+[,.;:!?]$")
_EMPTY_GREETING_RE = re.compile(r"^(?:hello|hi|dear|hey)[\s,.;:!?]*$", re.I)
_INLINE_MALFORMED_GREETING_RE = re.compile(
    r"^(?:hello|hi|dear|hey)\s+[^\n.!?]{1,80}?(?:\s*[,.;:!?]\s*){2,}(?=\s|$)",
    re.I,
)


def has_malformed_greeting(body: str) -> bool:
    """
    Detect malformed punctuation or empty recipients in the opening greeting only.
    Never scans or alters legitimate punctuation inside the email body.
    """
    text = (body or "").strip()
    if not text:
        return False
    first_line = text.splitlines()[0].strip()
    if not _GREETING_SALUTATION_RE.match(first_line):
        return False
    if _EMPTY_GREETING_RE.match(first_line):
        return True
    # Single-line formats (e.g. LinkedIn note: "Hello Pankaj Singh,, I noticed...")
    if _INLINE_MALFORMED_GREETING_RE.search(first_line):
        return True
    # Standalone greeting line (e.g. email: "Hello Pankaj Singh,,")
    if len(first_line) <= 100 and _MALFORMED_TRAILING_PUNCT_RE.search(first_line):
        return True
    return False


def validate_outreach_draft(
    *,
    channel: str,
    subject: str | None,
    body: str,
    company_name: str,
    evidence_references: list[str],
    allowed_emails: set[str] | None = None,
) -> tuple[str, list[str]]:
    """
    Deterministic quality & safety validation on generated outreach drafts.
    Returns (validation_status, warnings) where status is 'valid' | 'needs_review' | 'invalid'.
    """
    warnings: list[str] = []
    text = (body or "").strip()
    words = len(text.split())

    if not text:
        return "invalid", ["Empty draft body."]

    if not evidence_references:
        warnings.append("Missing evidence reference URL/ID.")

    short_company = company_name.lower().replace(" small finance bank", "").replace(" bank", "").strip()
    if short_company and short_company not in text.lower():
        warnings.append(f"Company name '{company_name}' not mentioned in draft body.")

    if _PLACEHOLDER_RE.search(text):
        warnings.append("Draft contains unresolved placeholder brackets.")

    if has_malformed_greeting(text):
        warnings.append("Draft contains malformed greeting punctuation.")

    allowed = {e.lower() for e in (allowed_emails or set())}
    for found_email in _EMAIL_RE.findall(text):
        if found_email.lower() not in allowed:
            warnings.append(f"Unverified email address detected in draft: {found_email}")

    if channel == "email":
        if not subject or not subject.strip():
            warnings.append("Missing email subject line.")
        if words < 40 or words > 230:
            warnings.append(f"Email length ({words} words) is outside target range (90–180).")
    elif channel == "linkedin_note":
        if len(text) > 350:
            warnings.append(f"LinkedIn note exceeds recommended limit ({len(text)} chars).")
    elif channel == "linkedin_followup":
        if words < 25 or words > 160:
            warnings.append(f"Follow-up length ({words} words) is outside target range (50–120).")

    if any(
        "Unverified email" in w
        or "Empty draft" in w
        or "malformed greeting punctuation" in w
        for w in warnings
    ):
        return "invalid", warnings
    if warnings:
        return "needs_review", warnings
    return "valid", []
