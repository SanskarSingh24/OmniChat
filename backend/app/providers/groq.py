"""Groq SSE streaming provider adapter."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

import httpx

from app.providers.base import (
    BaseCloudProvider,
    ProviderError,
    ProviderStreamRequest,
    StreamDelta,
    classify_http_error,
    iter_openai_sse_deltas,
)


class GroqProvider(BaseCloudProvider):
    """Lightweight httpx streaming adapter for Groq Chat Completions."""

    provider_id = "groq"
    endpoint = "https://api.groq.com/openai/v1/chat/completions"

    @asynccontextmanager
    async def _get_client(self) -> AsyncIterator[httpx.AsyncClient]:
        if self._client is not None:
            yield self._client
        else:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                yield client

    async def stream_chat(
        self, request: ProviderStreamRequest, api_key: str
    ) -> AsyncIterator[StreamDelta]:
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload: dict[str, Any] = {
            "model": request.provider_model_id,
            "messages": [
                {"role": m.role, "content": m.content} for m in request.messages
            ],
            "stream": True,
            "temperature": request.temperature,
        }
        if request.max_tokens is not None:
            payload["max_tokens"] = request.max_tokens

        try:
            async with self._get_client() as client:
                async with client.stream(
                    "POST", self.endpoint, headers=headers, json=payload
                ) as response:
                    if response.status_code >= 400:
                        body_bytes = await response.aread()
                        raise classify_http_error(
                            self.provider_id,
                            response.status_code,
                            body_bytes.decode("utf-8", errors="replace"),
                        )
                    async for delta in iter_openai_sse_deltas(
                        response, provider_id=self.provider_id
                    ):
                        yield delta
        except ProviderError:
            raise
        except httpx.TimeoutException as exc:
            raise ProviderError(
                provider_id=self.provider_id,
                status_code=None,
                category="timeout",
                message="Groq request timed out.",
                retryable=True,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider_id=self.provider_id,
                status_code=None,
                category="model_unavailable",
                message="Unable to reach Groq.",
                retryable=True,
            ) from exc
