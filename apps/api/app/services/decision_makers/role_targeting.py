# Configurable deterministic role mapping derived from AssessHub P01-P06 product descriptions
ROLE_TARGETS_BY_PRODUCT: dict[str, dict[str, list[str]]] = {
    "P01": {
        "primary": [
            "Head of Talent Acquisition",
            "Chief Human Resources Officer",
            "VP Human Resources",
            "Head of Recruitment",
        ],
        "secondary": [
            "Head of HR Operations",
            "Recruitment Operations Lead",
            "Workforce Planning Lead",
        ],
    },
    "P02": {
        "primary": [
            "Head of Talent Acquisition",
            "Head of Recruitment",
            "Chief People Officer",
        ],
        "secondary": ["HR Head", "Head of HR Operations"],
    },
    "P03": {
        "primary": [
            "Head of Talent Acquisition",
            "Head of HR Transformation",
            "HR Technology Lead",
        ],
        "secondary": ["Chief Human Resources Officer", "VP Human Resources"],
    },
    "P04": {
        "primary": [
            "Campus Hiring Head",
            "Head of Talent Acquisition",
            "Head of Early Careers",
        ],
        "secondary": ["Head of Recruitment", "University Relations Lead"],
    },
    "P05": {
        "primary": [
            "HR Technology Lead",
            "Head of Talent Acquisition",
            "Head of HR Transformation",
        ],
        "secondary": ["Recruitment Operations Lead", "Head of HR Operations"],
    },
    "P06": {
        "primary": [
            "Head of Learning and Development",
            "Head of Talent Management",
            "Capability Building Head",
        ],
        "secondary": ["Chief Human Resources Officer", "Chief People Officer"],
    },
}


def get_target_roles(product_id: str) -> dict[str, list[str]]:
    return ROLE_TARGETS_BY_PRODUCT.get(product_id.upper(), {"primary": [], "secondary": []})


def classify_role_category(title: str | None, product_id: str = "P01") -> str:
    if not title:
        return "unverified"
    lower = title.lower()
    mapping = get_target_roles(product_id)
    for role in mapping.get("primary", []):
        if any(tok in lower for tok in role.lower().split() if len(tok) > 3):
            return "primary"
    for role in mapping.get("secondary", []):
        if any(tok in lower for tok in role.lower().split() if len(tok) > 3):
            return "secondary"
    if any(k in lower for k in ("chro", "chief human", "chief people", "talent acquisition", "hr head")):
        return "primary"
    return "secondary"
