import os
from functools import lru_cache
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ROOT_DIR = _BACKEND_DIR.parent


def normalize_async_database_url(raw_url: str) -> tuple[str, dict[str, object]]:
    """Convert a Postgres/Neon URL into an asyncpg-compatible URL and connect_args."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]

    parsed = urlparse(url)
    query_pairs = parse_qsl(parsed.query, keep_blank_values=True)
    connect_args: dict[str, object] = {}
    filtered_pairs: list[tuple[str, str]] = []

    for key, value in query_pairs:
        lower = key.lower()
        if lower == "sslmode":
            if value.lower() in {"require", "verify-ca", "verify-full", "prefer"}:
                connect_args["ssl"] = "require"
            elif value.lower() == "disable":
                connect_args["ssl"] = False
            continue
        if lower == "channel_binding":
            # asyncpg does not support libpq's channel_binding query parameter
            continue
        filtered_pairs.append((key, value))

    if parsed.hostname and "-pooler." in parsed.hostname:
        # Neon's pooled endpoint uses PgBouncer transaction pooling
        connect_args["statement_cache_size"] = 0

    clean_url = urlunparse(parsed._replace(query=urlencode(filtered_pairs)))
    return clean_url, connect_args


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Student Portfolio API"
    environment: str = "development"
    database_url: str = (
        "postgresql+asyncpg://portfolio_user:portfolio_password@localhost:5433/student_portfolio"
    )
    database_url_unpooled: str = ""
    jwt_secret_key: str = "dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    allowed_registration_departments: str = "Information Technology"
    openai_api_key: str = ""
    gemini_api_key: str = ""
    firebase_service_account_json: SecretStr = SecretStr("")
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: SecretStr = SecretStr("")

    @property
    def async_database_url(self) -> str:
        url, _ = normalize_async_database_url(self.database_url)
        return url

    @property
    def async_database_connect_args(self) -> dict[str, object]:
        _, connect_args = normalize_async_database_url(self.database_url)
        return connect_args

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
