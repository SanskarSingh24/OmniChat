"""Pydantic schemas for user profile and preference endpoints."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

AccessModeChoice = Literal["local", "instant"]
PrivacyModeChoice = Literal["local_only", "synced"]
UserRole = Literal["user", "admin"]


class UserProfileResponse(BaseModel):
    """Publicly safe representation of a user's profile."""

    id: str
    email: str | None = None
    display_name: str | None = None
    avatar_url: str | None = None
    role: UserRole = "user"
    selected_mode: AccessModeChoice | None = None
    enabled_modes: list[AccessModeChoice] = Field(default_factory=lambda: ["instant"])
    default_model: str | None = None
    privacy_mode: PrivacyModeChoice = "synced"
    onboarding_completed: bool = False
    hide_getting_started_guide: bool = False
    created_at: datetime
    updated_at: datetime


class UserProfileUpdateRequest(BaseModel):
    """Allowed profile fields updatable by the user (excludes `role`)."""

    model_config = ConfigDict(extra="forbid")

    display_name: str | None = Field(default=None, max_length=100)
    avatar_url: str | None = Field(default=None, max_length=2048)


class UserPreferencesResponse(BaseModel):
    """User onboarding, inference mode, and privacy preferences."""

    selected_mode: AccessModeChoice | None = None
    enabled_modes: list[AccessModeChoice] = Field(default_factory=lambda: ["instant"])
    default_model: str | None = None
    privacy_mode: PrivacyModeChoice = "synced"
    onboarding_completed: bool = False
    hide_getting_started_guide: bool = False


class UserPreferencesUpdateRequest(BaseModel):
    """Allowed preference fields updatable by the user."""

    model_config = ConfigDict(extra="forbid")

    selected_mode: AccessModeChoice | None = None
    default_model: str | None = Field(default=None, max_length=200)
    privacy_mode: PrivacyModeChoice | None = None
    onboarding_completed: bool | None = None
    hide_getting_started_guide: bool | None = None
