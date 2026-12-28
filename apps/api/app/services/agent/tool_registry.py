from typing import Any, Callable


APPROVED_TOOLS = (
    "get_existing_evidence",
    "search_public_signals",
    "validate_evidence",
    "classify_evidence",
    "aggregate_account_intelligence",
    # Phase 6 extensions
    "get_existing_decision_makers",
    "discover_decision_makers",
    "verify_decision_maker",
    "generate_outreach_draft",
)


class DisallowedToolError(ValueError):
    """Raised if an agent attempts to invoke a tool outside the approved allowlist."""


class ToolRegistry:
    """Explicit allowlist registry preventing arbitrary tool or shell/SQL invocation."""

    def __init__(self) -> None:
        self._tools: dict[str, Callable[..., Any]] = {}

    def register(self, name: str, fn: Callable[..., Any]) -> None:
        if name not in APPROVED_TOOLS:
            raise DisallowedToolError(f"Tool '{name}' is not in APPROVED_TOOLS.")
        self._tools[name] = fn

    def list_tools(self) -> list[str]:
        return sorted(self._tools.keys())

    def invoke(self, name: str, **kwargs: Any) -> Any:
        if name not in APPROVED_TOOLS or name not in self._tools:
            raise DisallowedToolError(f"Tool '{name}' is not permitted or not registered.")
        return self._tools[name](**kwargs)
