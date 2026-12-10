"""Google Gemini SSE streaming provider adapter."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import json
from typing import Any

import httpx

from app.providers.base import (
    BaseCloudProvider,
    ProviderError,
    ProviderStreamRequest,
    StreamDelta,
    classify_http_error,
)


class GeminiProvider(BaseCloudProvider):
    """Lightweight httpx streaming adapter for Google Gemini `streamGenerateContent`."""

    provider_id = "gemini"
    base_url = "https://generativelanguage.googleapis.com/v1beta/models"

    @asynccontextmanager
    async def _get_client(self) -> AsyncIterator[httpx.AsyncClient]:
        if self._client is not None:
            yield self._client
        else:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                yield client

    @staticmethod
    def _build_payload(request: ProviderStreamRequest) -> dict[str, Any]:
        system_parts: list[dict[str, str]] = []
        contents: list[dict[str, Any]] = []

        for msg in request.messages:
            if msg.role == "system":
                if msg.content:
                    system_parts.append({"text": msg.content})
            else:
                role = "model" if msg.role == "assistant" else "user"
                contents.append({"role": role, "parts": [{"text": msg.content}]})

        generation_config: dict[str, Any] = {"temperature": request.temperature}
        if request.max_tokens is not None:
            generation_config["maxOutputTokens"] = request.max_tokens

        payload: dict[str, Any] = {
            "contents": contents,
            "generationConfig": generation_config,
        }
        if system_parts:
            payload["systemInstruction"] = {"parts": system_parts}
        return payload

    async def stream_chat(
        self, request: ProviderStreamRequest, api_key: str
    ) -> AsyncIterator[StreamDelta]:
        endpoint = (
            f"{self.base_url}/{request.provider_model_id}:streamGenerateContent?alt=sse"
        )
        # Pass Gemini API key strictly via header, never in URL query params
        headers = {
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        }
        payload = self._build_payload(request)

        try:
            async with self._get_client() as client:
                async with client.stream(
                    "POST", endpoint, headers=headers, json=payload
                ) as response:
                    if response.status_code >= 400:
                        body_bytes = await response.aread()
                        raise classify_http_error(
                            self.provider_id,
                            response.status_code,
                            body_bytes.decode("utf-8", errors="replace"),
                        )

                    async for raw_line in response.aiter_lines():
                        line = raw_line.strip()
                        if not line or line.startswith(":") or not line.startswith("data:"):
                            continue

                        data_str = line[5:].strip()
                        if data_str == "[DONE]":
                            break

                        try:
                            chunk: dict[str, Any] = json.loads(data_str)
                        except json.JSONDecodeError:
                            continue

                        text_fragments: list[str] = []
                        finish_reason: str | None = None
                        candidates = chunk.get("candidates")
                        if isinstance(candidates, list) and candidates:
                            first = candidates[0] if isinstance(candidates[0], dict) else {}
                            content_obj = first.get("content")
                            if isinstance(content_obj, dict):
                                parts = content_obj.get("parts")
                                if isinstance(parts, list):
                                    for part in parts:
                                        if isinstance(part, dict) and isinstance(
                                            part.get("text"), str
                                        ):
                                            text_fragments.append(part["text"])
                            raw_finish = first.get("finishReason")
                            if isinstance(raw_finish, str):
                                finish_reason = raw_finish

                        prompt_tokens: int | None = None
                        completion_tokens: int | None = None
                        usage_meta = chunk.get("usageMetadata")
                        if isinstance(usage_meta, dict):
                            if isinstance(usage_meta.get("promptTokenCount"), int):
                                prompt_tokens = usage_meta["promptTokenCount"]
                            if isinstance(usage_meta.get("candidatesTokenCount"), int):
                                completion_tokens = usage_meta["candidatesTokenCount"]

                        text = "".join(text_fragments)
                        if (
                            text
                            or finish_reason is not None
                            or prompt_tokens is not None
                            or completion_tokens is not None
                        ):
                            yield StreamDelta(
                                content=text,
                                prompt_tokens=prompt_tokens,
                                completion_tokens=completion_tokens,
                                finish_reason=finish_reason,
                            )
        except ProviderError:
            raise
        except httpx.TimeoutException as exc:
            raise ProviderError(
                provider_id=self.provider_id,
                status_code=None,
                category="timeout",
                message="Gemini request timed out.",
                retryable=True,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderError(
                provider_id=self.provider_id,
                status_code=None,
                category="model_unavailable",
                message="Unable to reach Google Gemini.",
                retryable=True,
            ) from exc
