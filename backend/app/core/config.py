from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    APP_NAME: str = "Mini CIMP"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    DATABASE_URL: str = "postgresql+psycopg://forgecloud:forgecloud@localhost:5432/forgecloud"
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10

    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_TASK_ALWAYS_EAGER: bool = False

    CORS_ORIGINS: str = "*"

    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60

    MAX_INSTANCES_PER_USER: int = 5
    MAX_VCPU_PER_USER: int = 16
    MAX_RAM_GB_PER_USER: int = 32

    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    IDEMPOTENCY_TTL_HOURS: int = 24

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Normalize postgres URLs to use the psycopg3 driver."""
        if isinstance(value, str):
            cleaned = value.strip().strip('"').strip("'")
            if cleaned.startswith("postgres://"):
                return "postgresql+psycopg://" + cleaned[len("postgres://") :]
            if cleaned.startswith("postgresql://"):
                return "postgresql+psycopg://" + cleaned[len("postgresql://") :]
            if cleaned.startswith("postgresql+psycopg2://"):
                return "postgresql+psycopg://" + cleaned[len("postgresql+psycopg2://") :]
            return cleaned
        return value

    @property
    def cors_origins_list(self) -> list[str]:
        """Return parsed list of allowed CORS origins."""
        raw = self.CORS_ORIGINS.strip()
        if not raw or raw == "*":
            return ["*"]
        return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
