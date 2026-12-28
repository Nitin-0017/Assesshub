import re


def normalize_person_name(full_name: str) -> str:
    """Normalize a full name conservatively without merging distinct individuals."""
    cleaned = re.sub(r"\b(?:mr|ms|mrs|dr|shri|smt)\.?\s+", "", full_name.lower().strip())
    cleaned = re.sub(r"[^a-z\s]+", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()
