"""Typed application configuration and environment settings."""

from functools import lru_cache
import os
from pathlib import Path
import re
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and `.env`."""

    model_config = SettingsConfigDict(
        env_file=(".env", str(_BACKEND_ENV_FILE)),
        extra="ignore",
    )

    APP_NAME: str = "OmniChat API"
    APP_VERSION: str = "1.1.0"
    APP_ENV: Literal["development", "staging", "production"] = "development"
    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: str = ""

    # Optional external service credentials (populated in later milestones)
    SUPABASE_URL: str | None = None
    SUPABASE_ANON_KEY: str | None = None
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    DATABASE_URL: str | None = None
    ENCRYPTION_KEY: str | None = None
    OPENROUTER_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None
    GROQ_API_KEY: str | None = None
    MISTRAL_API_KEY: str | None = None
    NVIDIA_API_KEY: str | None = None
    COHERE_API_KEY: str | None = None

    @property
    def cors_origins_list(self) -> list[str]:
        """Return exact deduplicated CORS origins, always including exact FRONTEND_URL."""
        origins: list[str] = []
        raw_items = [*self.CORS_ORIGINS.split(","), self.FRONTEND_URL]
        for item in raw_items:
            cleaned = item.strip().rstrip("/")
            if cleaned and "*" not in cleaned and cleaned not in origins:
                origins.append(cleaned)
        return origins

    @property
    def cors_origin_regex(self) -> str | None:
        """Convert wildcard CORS origins (e.g. https://*.vercel.app) into regex."""
        patterns: list[str] = []
        raw_items = [*self.CORS_ORIGINS.split(","), self.FRONTEND_URL]
        for item in raw_items:
            cleaned = item.strip().rstrip("/")
            if "*" in cleaned:
                escaped = re.escape(cleaned).replace(r"\*", r"[^/]+")
                if escaped not in patterns:
                    patterns.append(escaped)

        if not patterns and not self.CORS_ORIGINS.strip() and os.getenv("VERCEL"):
            patterns.append(r"https://[^/]+\.vercel\.app")

        if not patterns:
            return None
        return rf"^(?:{'|'.join(patterns)})$"


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
