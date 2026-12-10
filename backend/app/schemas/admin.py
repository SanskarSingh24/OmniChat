"""Pydantic schemas for backend-verified Admin Control Panel and Audit Logs."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

HealthStatus = Literal[
    "operational",
    "degraded",
    "rate_limited",
    "quota_exhausted",
    "unavailable",
    "unknown",
]


class AdminOverviewResponse(BaseModel):
    """Platform-wide operational overview metrics."""

    total_users: int
    total_conversations: int
    total_documents: int
    total_requests_30d: int
    recovery_events_30d: int
    error_events_30d: int
    active_providers: int
    active_models: int


class AdminProviderResponse(BaseModel):
    """Full provider registry entry for admin diagnostics."""

    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    access_mode: str
    base_url: str | None = None
    is_enabled: bool
    status: str
    last_verified_at: datetime | None = None
    created_at: datetime


class AdminProviderUpdateRequest(BaseModel):
    """Admin update payload for an AI provider."""

    model_config = ConfigDict(extra="forbid")

    is_enabled: bool | None = None
    status: HealthStatus | None = None


class AdminModelResponse(BaseModel):
    """Full model registry entry for admin controls (including disabled models)."""

    model_config = ConfigDict(extra="ignore")

    id: str
    provider_id: str
    provider_model_id: str
    display_name: str
    access_mode: str
    context_length: int | None = None
    supports_streaming: bool
    supports_vision: bool
    supports_tools: bool
    is_free_tier_eligible: bool
    is_enabled: bool
    status: str
    last_verified_at: datetime | None = None
    created_at: datetime


class AdminModelUpdateRequest(BaseModel):
    """Admin update payload for an AI model."""

    model_config = ConfigDict(extra="forbid")

    is_enabled: bool | None = None
    status: HealthStatus | None = None
    is_free_tier_eligible: bool | None = None


class AdminUserSummary(BaseModel):
    """Admin view of registered user accounts."""

    model_config = ConfigDict(extra="ignore")

    id: str
    email: str | None = None
    display_name: str | None = None
    role: str
    selected_mode: str | None = None
    onboarding_completed: bool
    created_at: datetime


class AuditLogItem(BaseModel):
    """Administrative audit trail entry."""

    model_config = ConfigDict(extra="ignore")

    id: str
    actor_id: str | None = None
    action: str
    target_type: str | None = None
    target_id: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
