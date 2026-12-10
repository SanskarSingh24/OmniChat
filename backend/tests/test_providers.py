"""Unit tests for OpenRouter, Groq, and Gemini SSE adapters using MockTransport."""

import json
from typing import Any

import httpx
import pytest

from app.core.config import Settings
from app.providers.base import ChatMessage, ProviderError, ProviderStreamRequest
from app.providers.gemini import GeminiProvider
from app.providers.groq import GroqProvider
from app.providers.openai_compat import OpenAICompatibleProvider
from app.providers.openrouter import OpenRouterProvider
from app.providers.registry import get_provider, is_supported_cloud_provider


def _sse_response(lines: list[str], status_code: int = 200) -> httpx.Response:
    body = ("\n".join(lines) + "\n").encode("utf-8")
    return httpx.Response(
        status_code=status_code,
        headers={"Content-Type": "text/event-stream"},
        content=body,
    )


@pytest.mark.asyncio
async def test_openrouter_parses_sse_deltas_and_headers() -> None:
    captured: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["headers"] = dict(request.headers)
        captured["body"] = json.loads(request.content.decode("utf-8"))
        return _sse_response(
            [
                'data: {"choices":[{"delta":{"content":"Hello "}}]}',
                'data: {"choices":[{"delta":{"content":"world"},"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":2}}',
                "data: [DONE]",
            ]
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = OpenRouterProvider(
            client=client,
            settings=Settings(FRONTEND_URL="https://omnichat.example"),
        )
        req = ProviderStreamRequest(
            model_id="openrouter/deepseek-r1-free",
            provider_model_id="deepseek/deepseek-r1:free",
            messages=[ChatMessage(role="user", content="Hi")],
        )
        deltas = [d async for d in provider.stream_chat(req, "sk-or-test-123")]

    assert captured["headers"]["authorization"] == "Bearer sk-or-test-123"
    assert captured["headers"]["http-referer"] == "https://omnichat.example"
    assert captured["headers"]["x-title"] == "OmniChat"
    assert captured["body"]["stream"] is True
    assert "".join(d.content for d in deltas) == "Hello world"
    assert deltas[-1].prompt_tokens == 10
    assert deltas[-1].completion_tokens == 2
    assert deltas[-1].finish_reason == "stop"


@pytest.mark.asyncio
async def test_groq_parses_sse_and_x_groq_usage() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer gsk-test-key"
        return _sse_response(
            [
                'data: {"choices":[{"delta":{"content":"Fast "}}]}',
                'data: {"choices":[{"delta":{"content":"Groq"},"finish_reason":"stop"}],"x_groq":{"usage":{"prompt_tokens":7,"completion_tokens":3}}}',
                "data: [DONE]",
            ]
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = GroqProvider(client=client)
        req = ProviderStreamRequest(
            model_id="groq/llama-3.1-8b-instant",
            provider_model_id="llama-3.1-8b-instant",
            messages=[ChatMessage(role="user", content="Speed test")],
        )
        deltas = [d async for d in provider.stream_chat(req, "gsk-test-key")]

    assert "".join(d.content for d in deltas) == "Fast Groq"
    assert deltas[-1].prompt_tokens == 7
    assert deltas[-1].completion_tokens == 3


@pytest.mark.asyncio
async def test_gemini_uses_header_key_not_query_and_parses_sse() -> None:
    captured: dict[str, Any] = {}
    secret_key = "AIzaGeminiSecretHeaderOnly9999"

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["headers"] = dict(request.headers)
        captured["body"] = json.loads(request.content.decode("utf-8"))
        return _sse_response(
            [
                'data: {"candidates":[{"content":{"parts":[{"text":"Gemini "}]}}]}',
                'data: {"candidates":[{"content":{"parts":[{"text":"reply"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":4}}',
            ]
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = GeminiProvider(client=client)
        req = ProviderStreamRequest(
            model_id="gemini/gemini-3.8-flash",
            provider_model_id="gemini-3.8-flash",
            messages=[
                ChatMessage(role="system", content="Be concise."),
                ChatMessage(role="user", content="Hi"),
                ChatMessage(role="assistant", content="Hello!"),
                ChatMessage(role="user", content="Again"),
            ],
            temperature=0.4,
            max_tokens=256,
        )
        deltas = [d async for d in provider.stream_chat(req, secret_key)]

    assert secret_key not in captured["url"]
    assert "key=" not in captured["url"]
    assert captured["headers"]["x-goog-api-key"] == secret_key
    assert captured["body"]["systemInstruction"] == {"parts": [{"text": "Be concise."}]}
    assert [c["role"] for c in captured["body"]["contents"]] == [
        "user",
        "model",
        "user",
    ]
    assert captured["body"]["generationConfig"] == {
        "temperature": 0.4,
        "maxOutputTokens": 256,
    }
    assert "".join(d.content for d in deltas) == "Gemini reply"
    assert deltas[-1].prompt_tokens == 12
    assert deltas[-1].completion_tokens == 4
    assert deltas[-1].finish_reason == "STOP"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("status_code", "body", "expected_category", "expected_retryable"),
    [
        (429, '{"error":{"message":"Rate limit reached"}}', "rate_limited", True),
        (429, '{"error":{"message":"Insufficient quota remaining"}}', "quota_exhausted", True),
        (401, '{"error":{"message":"Invalid API key"}}', "auth_invalid", False),
        (503, '{"error":{"message":"Service overloaded"}}', "model_unavailable", True),
    ],
)
async def test_provider_http_error_classification(
    status_code: int,
    body: str,
    expected_category: str,
    expected_retryable: bool,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(status_code=status_code, text=body)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = get_provider("groq", client=client)
        req = ProviderStreamRequest(
            model_id="groq/llama-3.1-8b-instant",
            provider_model_id="llama-3.1-8b-instant",
            messages=[ChatMessage(role="user", content="Hi")],
        )
        with pytest.raises(ProviderError) as exc_info:
            async for _ in provider.stream_chat(req, "gsk-secret-key"):
                pass

    err = exc_info.value
    assert err.category == expected_category
    assert err.retryable is expected_retryable
    assert "gsk-secret-key" not in err.message


@pytest.mark.asyncio
async def test_provider_timeout_classified_as_retryable_timeout() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = get_provider("gemini", client=client)
        req = ProviderStreamRequest(
            model_id="gemini/gemini-3.8-flash",
            provider_model_id="gemini-3.8-flash",
            messages=[ChatMessage(role="user", content="Hi")],
        )
        with pytest.raises(ProviderError) as exc_info:
            async for _ in provider.stream_chat(req, "AIza-secret"):
                pass

    assert exc_info.value.category == "timeout"
    assert exc_info.value.retryable is True
    assert "AIza-secret" not in exc_info.value.message


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("provider_id", "expected_url", "model_id", "provider_model_id", "secret_key"),
    [
        (
            "mistral",
            "https://api.mistral.ai/v1/chat/completions",
            "mistral/mistral-small-latest",
            "mistral-small-latest",
            "mistral-secret-test-key",
        ),
        (
            "nvidia",
            "https://integrate.api.nvidia.com/v1/chat/completions",
            "nvidia/kimi-k3.1-pro",
            "moonshotai/kimi-k3.1-pro",
            "nvapi-secret-test-key",
        ),
        (
            "cohere",
            "https://api.cohere.ai/compatibility/v1/chat/completions",
            "cohere/command-a",
            "command-a-03-2025",
            "cohere-secret-test-key",
        ),
    ],
)
async def test_openai_compat_providers_stream_sse_deltas(
    provider_id: str,
    expected_url: str,
    model_id: str,
    provider_model_id: str,
    secret_key: str,
) -> None:
    captured: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["headers"] = dict(request.headers)
        captured["body"] = json.loads(request.content.decode("utf-8"))
        return _sse_response(
            [
                'data: {"choices":[{"delta":{"content":"Hello from "}}]}',
                f'data: {{"choices":[{{"delta":{{"content":"{provider_id}"}},"finish_reason":"stop"}}],"usage":{{"prompt_tokens":9,"completion_tokens":4}}}}',
                "data: [DONE]",
            ]
        )

    assert is_supported_cloud_provider(provider_id) is True

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = get_provider(provider_id, client=client)
        assert isinstance(provider, OpenAICompatibleProvider)
        req = ProviderStreamRequest(
            model_id=model_id,
            provider_model_id=provider_model_id,
            messages=[ChatMessage(role="user", content="Hello")],
            temperature=0.5,
            max_tokens=128,
        )
        deltas = [d async for d in provider.stream_chat(req, secret_key)]

    assert captured["url"] == expected_url
    assert captured["headers"]["authorization"] == f"Bearer {secret_key}"
    assert captured["body"]["model"] == provider_model_id
    assert captured["body"]["stream"] is True
    assert captured["body"]["max_tokens"] == 128
    assert "".join(d.content for d in deltas) == f"Hello from {provider_id}"
    assert deltas[-1].prompt_tokens == 9
    assert deltas[-1].completion_tokens == 4
    assert deltas[-1].finish_reason == "stop"


@pytest.mark.asyncio
@pytest.mark.parametrize("provider_id", ["mistral", "nvidia", "cohere"])
@pytest.mark.parametrize(
    ("status_code", "body", "expected_category", "expected_retryable"),
    [
        (429, '{"error":{"message":"Rate limit exceeded"}}', "rate_limited", True),
        (429, '{"error":{"message":"Insufficient quota"}}', "quota_exhausted", True),
        (401, '{"error":{"message":"Unauthorized key"}}', "auth_invalid", False),
        (503, '{"error":{"message":"Upstream unavailable"}}', "model_unavailable", True),
    ],
)
async def test_openai_compat_error_classification_and_key_redaction(
    provider_id: str,
    status_code: int,
    body: str,
    expected_category: str,
    expected_retryable: bool,
) -> None:
    secret_key = f"{provider_id}-very-secret-key-999"

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(status_code=status_code, text=body)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = get_provider(provider_id, client=client)
        req = ProviderStreamRequest(
            model_id=f"{provider_id}/starter",
            provider_model_id="starter",
            messages=[ChatMessage(role="user", content="Hi")],
        )
        with pytest.raises(ProviderError) as exc_info:
            async for _ in provider.stream_chat(req, secret_key):
                pass

    err = exc_info.value
    assert err.provider_id == provider_id
    assert err.category == expected_category
    assert err.retryable is expected_retryable
    assert secret_key not in err.message


@pytest.mark.asyncio
async def test_smart_recovery_includes_expanded_cloud_providers_and_blocks_local() -> None:
    from fastapi import HTTPException

    from app.auth.jwt import AuthenticatedUser
    from app.recovery.engine import SmartRecoveryEngine

    class _FakeKeyService:
        def __init__(self, keys: dict[str, str]) -> None:
            self._keys = keys

        async def resolve_provider_api_key(
            self, _user_id: str, _token: str, provider_id: str
        ) -> str | None:
            return self._keys.get(provider_id)

    user = AuthenticatedUser(id="user-1", email="u@example.com", access_token="jwt")
    engine = SmartRecoveryEngine(
        api_key_service=_FakeKeyService(
            {
                "groq": "gsk-primary",
                "mistral": "mistral-fallback",
                "nvidia": "nvapi-fallback",
            }
        )  # type: ignore[arg-type]
    )

    all_models = [
        {
            "id": "groq/llama-3.1-8b-instant",
            "provider_id": "groq",
            "provider_model_id": "llama-3.1-8b-instant",
            "access_mode": "cloud",
            "is_enabled": True,
            "status": "operational",
        },
        {
            "id": "mistral/mistral-small-latest",
            "provider_id": "mistral",
            "provider_model_id": "mistral-small-latest",
            "access_mode": "cloud",
            "is_enabled": True,
            "status": "operational",
        },
        {
            "id": "nvidia/kimi-k3.1-pro",
            "provider_id": "nvidia",
            "provider_model_id": "moonshotai/kimi-k3.1-pro",
            "access_mode": "cloud",
            "is_enabled": True,
            "status": "operational",
        },
        {
            "id": "cohere/command-a",
            "provider_id": "cohere",
            "provider_model_id": "command-a-03-2025",
            "access_mode": "cloud",
            "is_enabled": True,
            "status": "operational",
        },
    ]

    plan = await engine.prepare_plan(
        user=user,
        primary_model=all_models[0],
        all_models=all_models,
        allow_recovery=True,
    )
    fallback_providers = [fb.model["provider_id"] for fb in plan.fallbacks]
    assert fallback_providers == ["mistral", "nvidia"]

    with pytest.raises(HTTPException) as exc_info:
        await engine.prepare_plan(
            user=user,
            primary_model={
                "id": "ollama/llama3.1",
                "provider_id": "ollama",
                "provider_model_id": "llama3.1",
                "access_mode": "local",
            },
            all_models=all_models,
            allow_recovery=True,
        )
    assert exc_info.value.status_code == 400

