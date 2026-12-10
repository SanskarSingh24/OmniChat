"""Pydantic schemas for SSE chat streaming endpoints."""

from pydantic import BaseModel, ConfigDict, Field

from app.providers.base import ChatMessage


class ChatStreamRequest(BaseModel):
    """Request payload for `POST /api/v1/chat/stream`."""

    model_config = ConfigDict(extra="forbid")

    model_id: str = Field(..., min_length=1, max_length=200)
    messages: list[ChatMessage] = Field(..., min_length=1)
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int | None = Field(default=None, ge=1, le=32768)
    allow_recovery: bool = True
    document_ids: list[str] | None = Field(default=None, max_length=20)
    rag_top_k: int = Field(default=5, ge=1, le=10)
