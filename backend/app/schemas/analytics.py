"""Pydantic schemas for personal Usage Analytics endpoints."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ModelUsageBreakdown(BaseModel):
    """Aggregated usage metrics grouped by model and provider."""

    model_id: str
    provider_id: str
    requests: int
    success_count: int
    recovered_count: int
    error_count: int
    avg_latency_ms: float | None = None
    total_tokens: int


class DailyUsagePoint(BaseModel):
    """Single UTC day aggregate in the user's usage time-series."""

    date: str
    requests: int
    tokens: int
    errors: int


class UsageLogItem(BaseModel):
    """Individual usage log entry returned in recent activity."""

    model_config = ConfigDict(extra="ignore")

    id: str
    provider_id: str | None = None
    model_id: str | None = None
    access_mode: str | None = None
    status: str
    error_category: str | None = None
    recovered_to_model_id: str | None = None
    latency_ms: int | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    created_at: datetime


class UserAnalyticsSummaryResponse(BaseModel):
    """Personal usage dashboard summary over a lookback window."""

    days: int
    total_requests: int
    success_rate: float
    recovery_count: int
    error_count: int
    avg_latency_ms: float | None = None
    total_prompt_tokens: int
    total_completion_tokens: int
    by_model: list[ModelUsageBreakdown] = Field(default_factory=list)
    daily_series: list[DailyUsagePoint] = Field(default_factory=list)
    recent_logs: list[UsageLogItem] = Field(default_factory=list)
