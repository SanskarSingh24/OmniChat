"""Shared contracts, error taxonomy, and SSE helpers for cloud AI providers."""

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
import json
from typing import Any, Literal

import httpx
from pydantic import BaseModel

MessageRole = Literal["system", "user", "assistant"]
ErrorCategory = Literal[
    "rate_limited",
    "quota_exhausted",
    "auth_invalid",
    "model_unavailable",
    "timeout",
    "bad_request",
    "provider_error",
]


class ChatMessage(BaseModel):
    """Single conversation turn passed to a provider adapter."""

    role: MessageRole
    content: str


class ProviderStreamRequest(BaseModel):
    """Normalized cloud inference request passed to provider adapters."""

    model_id: str
    provider_model_id: str
    messages: list[ChatMessage]
    temperature: float = 0.7
    max_tokens: int | None = None


class StreamDelta(BaseModel):
    """Incremental chunk and/or token usage yielded by a provider stream."""

    content: str = ""
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    finish_reason: str | None = None


class ProviderError(Exception):
    """Classified, sanitized upstream provider error (never contains API keys)."""

    def __init__(
        self,
        *,
        provider_id: str,
        status_code: int | None,
        category: ErrorCategory,
        message: str,
        retryable: bool,
    ) -> None:
        super().__init__(message)
        self.provider_id = provider_id
        self.status_code = status_code
        self.category = category
        self.message = message
        self.retryable = retryable


def classify_http_error(
    provider_id: str, status_code: int, body_text: str = ""
) -> ProviderError:
    """Map an upstream HTTP error status and body to a sanitized ProviderError."""
    lowered = body_text.lower()

    if status_code == 429:
        is_quota = any(
            marker in lowered
            for marker in (
                "quota",
                "insufficient_quota",
                "resource_exhausted",
                "credit",
                "billing",
            )
        )
        category: ErrorCategory = "quota_exhausted" if is_quota else "rate_limited"
        return ProviderError(
            provider_id=provider_id,
            status_code=status_code,
            category=category,
            message=f"{provider_id} rate limit or quota exceeded (HTTP 429).",
            retryable=True,
        )

    if status_code in (401, 403):
        return ProviderError(
            provider_id=provider_id,
            status_code=status_code,
            category="auth_invalid",
            message=f"{provider_id} rejected the configured API key (HTTP {status_code}).",
            retryable=False,
        )

    if status_code in (404, 410, 502, 503, 504):
        return ProviderError(
            provider_id=provider_id,
            status_code=status_code,
            category="model_unavailable",
            message=f"{provider_id} model is temporarily unavailable (HTTP {status_code}).",
            retryable=True,
        )

    if status_code in (400, 422):
        return ProviderError(
            provider_id=provider_id,
            status_code=status_code,
            category="bad_request",
            message=f"{provider_id} rejected the request payload (HTTP {status_code}).",
            retryable=False,
        )

    retryable = status_code >= 500
    return ProviderError(
        provider_id=provider_id,
        status_code=status_code,
        category="provider_error",
        message=f"{provider_id} returned an upstream error (HTTP {status_code}).",
        retryable=retryable,
    )


async def iter_openai_sse_deltas(
    response: httpx.Response,
    *,
    provider_id: str,
) -> AsyncIterator[StreamDelta]:
    """Parse OpenAI-compatible `data: {...}` SSE lines into StreamDelta items."""
    async for raw_line in response.aiter_lines():
        line = raw_line.strip()
        if not line or line.startswith(":"):
            continue
        if not line.startswith("data:"):
            continue

        data_str = line[5:].strip()
        if data_str == "[DONE]":
            break

        try:
            payload: dict[str, Any] = json.loads(data_str)
        except json.JSONDecodeError:
            continue

        content = ""
        finish_reason: str | None = None
        choices = payload.get("choices")
        if isinstance(choices, list) and choices:
            first = choices[0] if isinstance(choices[0], dict) else {}
            delta = first.get("delta") if isinstance(first.get("delta"), dict) else {}
            raw_content = delta.get("content")
            if isinstance(raw_content, str):
                content = raw_content
            raw_finish = first.get("finish_reason")
            if isinstance(raw_finish, str):
                finish_reason = raw_finish

        usage = payload.get("usage")
        if not isinstance(usage, dict):
            x_groq = payload.get("x_groq")
            if isinstance(x_groq, dict) and isinstance(x_groq.get("usage"), dict):
                usage = x_groq["usage"]

        prompt_tokens: int | None = None
        completion_tokens: int | None = None
        if isinstance(usage, dict):
            if isinstance(usage.get("prompt_tokens"), int):
                prompt_tokens = usage["prompt_tokens"]
            if isinstance(usage.get("completion_tokens"), int):
                completion_tokens = usage["completion_tokens"]

        if (
            content
            or finish_reason is not None
            or prompt_tokens is not None
            or completion_tokens is not None
        ):
            yield StreamDelta(
                content=content,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                finish_reason=finish_reason,
            )


class BaseCloudProvider(ABC):
    """Abstract base class for streaming cloud AI provider adapters."""

    provider_id: str

    def __init__(
        self,
        *,
        client: httpx.AsyncClient | None = None,
        timeout: float = 60.0,
    ) -> None:
        self._client = client
        self._timeout = timeout

    @abstractmethod
    async def stream_chat(
        self, request: ProviderStreamRequest, api_key: str
    ) -> AsyncIterator[StreamDelta]:
        """Stream incremental text deltas and usage from the cloud provider."""
        raise NotImplementedError
        yield  # pragma: no cover
