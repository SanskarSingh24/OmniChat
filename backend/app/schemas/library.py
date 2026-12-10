"""Pydantic schemas for Saved Prompts and Custom Assistants."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _strip_if_str(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


class SavedPromptCreateRequest(BaseModel):
    """Payload to create a saved prompt."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(..., min_length=1, max_length=120)
    content: str = Field(..., min_length=1, max_length=8000)
    category: str | None = Field(default=None, max_length=60)

    @field_validator("title", "category", mode="before")
    @classmethod
    def _strip_fields(cls, value: object) -> object:
        return _strip_if_str(value)


class SavedPromptUpdateRequest(BaseModel):
    """Payload to update a saved prompt."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=120)
    content: str | None = Field(default=None, min_length=1, max_length=8000)
    category: str | None = Field(default=None, max_length=60)

    @field_validator("title", "category", mode="before")
    @classmethod
    def _strip_fields(cls, value: object) -> object:
        return _strip_if_str(value)


class SavedPromptResponse(BaseModel):
    """Serialized saved prompt record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    user_id: str
    title: str
    content: str
    category: str | None = None
    created_at: datetime


class CustomAssistantCreateRequest(BaseModel):
    """Payload to create a custom assistant."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=400)
    system_prompt: str = Field(..., min_length=1, max_length=8000)
    default_model_id: str | None = Field(default=None, max_length=200)

    @field_validator("name", "description", mode="before")
    @classmethod
    def _strip_fields(cls, value: object) -> object:
        return _strip_if_str(value)


class CustomAssistantUpdateRequest(BaseModel):
    """Payload to update a custom assistant."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=400)
    system_prompt: str | None = Field(default=None, min_length=1, max_length=8000)
    default_model_id: str | None = Field(default=None, max_length=200)

    @field_validator("name", "description", mode="before")
    @classmethod
    def _strip_fields(cls, value: object) -> object:
        return _strip_if_str(value)


class CustomAssistantResponse(BaseModel):
    """Serialized custom assistant record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    user_id: str
    name: str
    description: str | None = None
    system_prompt: str
    default_model_id: str | None = None
    created_at: datetime
