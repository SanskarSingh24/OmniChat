"""Pydantic schemas for AI providers and unified model registry endpoints."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

AccessMode = Literal["local", "cloud"]


class ProviderResponse(BaseModel):
    """Provider registry item annotated with user and platform key availability."""

    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    access_mode: AccessMode
    base_url: str | None = None
    is_enabled: bool = True
    status: str = "unknown"
    last_verified_at: datetime | None = None
    has_user_key: bool = False
    has_platform_key: bool = False


class ModelResponse(BaseModel):
    """Unified model registry item returned in one flat list."""

    model_config = ConfigDict(extra="ignore")

    id: str
    provider_id: str
    provider_model_id: str
    display_name: str
    access_mode: AccessMode
    context_length: int | None = None
    supports_streaming: bool = True
    supports_vision: bool = False
    supports_tools: bool = False
    is_free_tier_eligible: bool = True
    status: str = "unknown"
    last_verified_at: datetime | None = None
    requires_user_key: bool = False
