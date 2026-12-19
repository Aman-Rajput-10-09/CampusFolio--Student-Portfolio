import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Student Portfolio API"
    environment: str = "development"
    database_url: str = (
        "postgresql+asyncpg://portfolio_user:portfolio_password@localhost:5433/student_portfolio"
    )
    jwt_secret_key: str = "dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    allowed_registration_departments: str = "Information Technology"
    openai_api_key: str = ""
    gemini_api_key: str = ""

    @property
    def async_database_url(self) -> str:
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return "postgresql+asyncpg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+asyncpg://" + url[len("postgresql://") :]
        return url

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def allowed_registration_department_list(self) -> list[str]:
        return [
            dept.strip()
            for dept in self.allowed_registration_departments.split(",")
            if dept.strip()
        ]


def get_uploads_dir() -> Path:
    """Return writable uploads directory (uses /tmp on Vercel serverless)."""
    if os.getenv("VERCEL") or os.getenv("VERCEL_ENV"):
        path = Path("/tmp/uploads")
    else:
        path = Path(__file__).resolve().parents[2] / "uploads"
    path.mkdir(parents=True, exist_ok=True)
    return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
