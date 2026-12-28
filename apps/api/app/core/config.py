from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AssessHub Intelligence API"
    app_version: str = "0.3.0"
    environment: str = "development"
    demo_access_token: str = ""
    database_url: str = "postgresql+psycopg://assesshub:assesshub_dev_password@localhost:5432/assesshub"
    database_direct_url: str = ""
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    workbook_path: str = str(ROOT_DIR / "docs" / "AssessHub_Project_1_Starter_Data_Pack.xlsx")

    # Provider-specific env vars (preferred)
    tavily_api_key: str = ""
    groq_api_key: str = ""
    groq_model: str = ""

    # Generic provider env vars (supported aliases)
    search_provider: str = "tavily"
    search_api_key: str = ""
    llm_provider: str = "groq"
    llm_api_key: str = ""
    llm_model: str = "openai/gpt-oss-20b"
    max_results_per_query: int = 5
    research_timeout_seconds: float = 15.0
    research_max_retries: int = 2
    research_max_concurrency: int = 3
    llm_pacing_seconds: float = 0.75
    # Phase 4 configurable recency windows (workbook rules: Hot <=30d, Warm <=90d)
    intent_recency_days: int = 90
    hot_recency_days: int = 30
    classification_version: str = "phase4-v1"

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() in ("prod", "production")

    @staticmethod
    def _normalize_pg_url(raw_url: str) -> str:
        url = (raw_url or "").strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def normalized_database_url(self) -> str:
        return self._normalize_pg_url(self.database_url)

    @property
    def normalized_database_direct_url(self) -> str:
        return self._normalize_pg_url(self.database_direct_url or self.database_url)

    @property
    def uses_neon_pooler(self) -> bool:
        return "-pooler." in self.normalized_database_url.lower()

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def effective_search_api_key(self) -> str:
        return (self.tavily_api_key or self.search_api_key).strip()

    @property
    def effective_llm_api_key(self) -> str:
        return (self.groq_api_key or self.llm_api_key).strip()

    @property
    def effective_llm_model(self) -> str:
        return (self.groq_model or self.llm_model or "openai/gpt-oss-20b").strip()

    @property
    def search_configured(self) -> bool:
        return bool(self.search_provider.strip() and self.effective_search_api_key)

    @property
    def llm_configured(self) -> bool:
        return bool(self.llm_provider.strip() and self.effective_llm_api_key)


settings = Settings()
