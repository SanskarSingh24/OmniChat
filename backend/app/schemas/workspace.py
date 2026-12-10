"""Pydantic schemas for persistent Projects, Conversations, and Messages."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

MessageRole = Literal["system", "user", "assistant"]


def _strip_if_str(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


class ProjectCreateRequest(BaseModel):
    """Payload to create a workspace project."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)

    @field_validator("name", mode="before")
    @classmethod
    def _strip_name(cls, value: object) -> object:
        return _strip_if_str(value)


class ProjectUpdateRequest(BaseModel):
    """Payload to update an existing workspace project."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)

    @field_validator("name", mode="before")
    @classmethod
    def _strip_name(cls, value: object) -> object:
        return _strip_if_str(value)


class ProjectResponse(BaseModel):
    """Serialized project record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    user_id: str
    name: str
    description: str | None = None
    created_at: datetime
    updated_at: datetime


class ConversationCreateRequest(BaseModel):
    """Payload to create a persistent conversation."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(default="New Conversation", min_length=1, max_length=200)
    project_id: str | None = None
    active_model_id: str | None = Field(default=None, max_length=200)

    @field_validator("title", mode="before")
    @classmethod
    def _strip_title(cls, value: object) -> object:
        return _strip_if_str(value)


class ConversationUpdateRequest(BaseModel):
    """Payload to update conversation title, project assignment, or active model."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=200)
    project_id: str | None = None
    active_model_id: str | None = Field(default=None, max_length=200)

    @field_validator("title", mode="before")
    @classmethod
    def _strip_title(cls, value: object) -> object:
        return _strip_if_str(value)


class ConversationResponse(BaseModel):
    """Serialized conversation record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    user_id: str
    project_id: str | None = None
    title: str
    active_model_id: str | None = None
    created_at: datetime
    updated_at: datetime


class MessageCreateRequest(BaseModel):
    """Payload to persist a single conversation message."""

    model_config = ConfigDict(extra="forbid")

    role: MessageRole
    content: str = Field(..., min_length=1)
    model_id: str | None = Field(default=None, max_length=200)
    provider_id: str | None = Field(default=None, max_length=100)
    latency_ms: int | None = Field(default=None, ge=0)
    token_count: int | None = Field(default=None, ge=0)


class MessageResponse(BaseModel):
    """Serialized message record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    conversation_id: str
    user_id: str
    role: MessageRole
    content: str
    model_id: str | None = None
    provider_id: str | None = None
    latency_ms: int | None = None
    token_count: int | None = None
    created_at: datetime
