"""Reusable SSE streaming adapter for OpenAI-compatible Chat Completions providers."""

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


class OpenAICompatibleProvider(BaseCloudProvider):
    """Lightweight httpx streaming adapter for OpenAI-compatible endpoints."""

    def __init__(
        self,
        *,
        provider_id: str,
        endpoint: str,
        display_name: str | None = None,
        extra_headers: dict[str, str] | None = None,
        client: httpx.AsyncClient | None = None,
        timeout: float = 60.0,
    ) -> None:
        super().__init__(client=client, timeout=timeout)
        self.provider_id = provider_id
        self.endpoint = endpoint
        self._display_name = display_name or provider_id
        self._extra_headers = dict(extra_headers) if extra_headers else {}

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
            **self._extra_headers,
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
                message=f"{self._display_name} request timed out.",
                retryable=True,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider_id=self.provider_id,
                status_code=None,
                category="model_unavailable",
                message=f"Unable to reach {self._display_name}.",
                retryable=True,
            ) from exc
