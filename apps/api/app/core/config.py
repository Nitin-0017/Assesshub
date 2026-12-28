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
    app_version: str = "0.2.0"
    database_url: str = "postgresql+psycopg://assesshub:assesshub_dev_password@localhost:5432/assesshub"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    workbook_path: str = str(ROOT_DIR / "docs" / "AssessHub_Project_1_Starter_Data_Pack.xlsx")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
