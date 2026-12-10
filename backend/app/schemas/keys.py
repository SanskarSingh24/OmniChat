"""Pydantic schemas for BYOK API key management."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

BYOKProviderId = Literal[
    "openrouter",
    "gemini",
    "groq",
    "mistral",
    "nvidia",
    "cohere",
]


class ApiKeyUpsertRequest(BaseModel):
    """Request payload for storing or replacing a user's provider API key."""

    model_config = ConfigDict(extra="forbid")

    api_key: str = Field(..., min_length=8)

    @field_validator("api_key", mode="before")
    @classmethod
    def _strip_api_key(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class ApiKeyMetadataResponse(BaseModel):
    """Non-sensitive metadata for a stored BYOK key (never exposes secrets)."""

    model_config = ConfigDict(extra="ignore")

    provider_id: BYOKProviderId
    key_hint: str | None = None
    is_valid: bool = True
    created_at: datetime
    updated_at: datetime
