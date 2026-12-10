"""Pydantic schemas for RAG document registration, processing, and semantic search."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

DocumentStatus = Literal["pending", "processing", "ready", "failed"]


def _strip_if_str(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


class DocumentRegisterRequest(BaseModel):
    """Payload to register an already-uploaded Supabase Storage object."""

    model_config = ConfigDict(extra="forbid")

    filename: str = Field(..., min_length=1, max_length=255)
    mime_type: str = Field(..., min_length=1, max_length=255)
    file_size: int = Field(..., gt=0, le=52_428_800)
    storage_path: str = Field(..., min_length=1, max_length=1024)
    project_id: str | None = None

    @field_validator("filename", "mime_type", "storage_path", mode="before")
    @classmethod
    def _strip_fields(cls, value: object) -> object:
        return _strip_if_str(value)


class DocumentResponse(BaseModel):
    """Serialized RAG document metadata record."""

    model_config = ConfigDict(extra="ignore")

    id: str
    user_id: str
    project_id: str | None = None
    filename: str
    mime_type: str
    file_size: int
    storage_path: str
    status: DocumentStatus
    error_message: str | None = None
    chunk_count: int | None = None
    created_at: datetime
    updated_at: datetime


class DocumentSearchRequest(BaseModel):
    """Semantic vector search payload over user's ready documents."""

    model_config = ConfigDict(extra="forbid")

    query: str = Field(..., min_length=1, max_length=2000)
    document_ids: list[str] | None = None
    top_k: int = Field(default=5, ge=1, le=15)

    @field_validator("query", mode="before")
    @classmethod
    def _strip_query(cls, value: object) -> object:
        return _strip_if_str(value)


class RetrievedChunk(BaseModel):
    """Ranked document chunk returned by `match_document_chunks`."""

    model_config = ConfigDict(extra="ignore")

    chunk_id: str
    document_id: str
    filename: str
    chunk_index: int
    content: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    similarity: float


class CitationItem(BaseModel):
    """Numbered citation item returned to the UI for inline RAG grounding."""

    index: int
    chunk_id: str
    document_id: str
    filename: str
    chunk_index: int
    page: int | None = None
    similarity: float
    excerpt: str


class RagContextResponse(BaseModel):
    """Grounded RAG system prompt and numbered citations for local/cloud parity."""

    system_prompt: str
    citations: list[CitationItem] = Field(default_factory=list)
