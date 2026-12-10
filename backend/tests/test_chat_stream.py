"""Integration tests for POST /api/v1/chat/stream, SSE events, and SmartRecoveryEngine."""

import base64
from collections.abc import AsyncIterator
import json
import os
from typing import Any

from fastapi.testclient import TestClient
import httpx
import pytest

from app.ai_engine.service import AiEngineService
from app.api.v1.chat import get_ai_engine_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.recovery.engine import SmartRecoveryEngine
from app.services.api_key_service import ApiKeyService


class FakeModelRepoForChat:
    async def list_models(self, access_token: str) -> list[dict[str, Any]]:
        _ = access_token
        return [
            {
                "id": "gemini/gemini-3.8-flash",
                "provider_id": "gemini",
                "provider_model_id": "gemini-3.8-flash",
                "display_name": "Gemini 3.8 Flash",
                "access_mode": "cloud",
                "is_free_tier_eligible": True,
                "is_enabled": True,
                "status": "operational",
            },
            {
                "id": "groq/llama-3.1-8b-instant",
                "provider_id": "groq",
                "provider_model_id": "llama-3.1-8b-instant",
                "display_name": "Llama 3.1 8B Instant (Groq)",
                "access_mode": "cloud",
                "is_free_tier_eligible": True,
                "is_enabled": True,
                "status": "operational",
            },
            {
                "id": "ollama/qwen2.5",
                "provider_id": "ollama",
                "provider_model_id": "qwen2.5",
                "display_name": "Qwen 2.5 (Local)",
                "access_mode": "local",
                "is_free_tier_eligible": True,
                "is_enabled": True,
                "status": "operational",
            },
        ]


class FakeKeyRepoEmpty:
    async def get_encrypted_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> None:
        _ = (user_id, access_token, provider_id)
        return None


class FakeUsageRepo:
    def __init__(self) -> None:
        self.logs: list[dict[str, Any]] = []

    async def log_usage(self, **kwargs: Any) -> None:
        self.logs.append(kwargs)


def _parse_sse(raw_text: str) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    for block in raw_text.strip().split("\n\n"):
        if not block.strip():
            continue
        event_name = ""
        data_json: dict[str, Any] = {}
        for line in block.splitlines():
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_json = json.loads(line[5:].strip())
        if event_name:
            events.append((event_name, data_json))
    return events


def _build_client(
    monkeypatch: pytest.MonkeyPatch,
    *,
    settings: Settings,
    handler: Any,
) -> tuple[TestClient, FakeUsageRepo]:
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    key_service = ApiKeyService(
        repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
        settings=settings,
    )
    recovery_engine = SmartRecoveryEngine(
        api_key_service=key_service,
        http_client=http_client,
    )
    usage_repo = FakeUsageRepo()
    ai_service = AiEngineService(
        model_repository=FakeModelRepoForChat(),  # type: ignore[arg-type]
        recovery_engine=recovery_engine,
        usage_repository=usage_repo,  # type: ignore[arg-type]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_ai_engine_service] = lambda: ai_service
    return TestClient(app), usage_repo


def test_chat_stream_success_emits_meta_delta_done(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert "generativelanguage.googleapis.com" in str(request.url)
        sse = (
            'data: {"candidates":[{"content":{"parts":[{"text":"Hello "}]}}]}\n'
            'data: {"candidates":[{"content":{"parts":[{"text":"OmniChat!"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":8,"candidatesTokenCount":3}}\n'
        )
        return httpx.Response(200, text=sse)

    settings = Settings(
        ENCRYPTION_KEY=base64.urlsafe_b64encode(os.urandom(32)).decode("ascii"),
        GEMINI_API_KEY="platform-gemini-key",
    )
    client, usage_repo = _build_client(monkeypatch, settings=settings, handler=handler)

    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Say hello"}],
            },
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("text/event-stream")
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == ["meta", "delta", "delta", "done"]
        assert events[0][1]["model_id"] == "gemini/gemini-3.8-flash"
        assert events[1][1]["content"] == "Hello "
        assert events[2][1]["content"] == "OmniChat!"
        assert events[3][1]["recovered"] is False
        assert events[3][1]["prompt_tokens"] == 8
        assert events[3][1]["completion_tokens"] == 3
        assert len(usage_repo.logs) == 1
        assert usage_repo.logs[0]["status"] == "success"
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_429_recovers_to_fallback_cloud_model(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "generativelanguage.googleapis.com" in url:
            return httpx.Response(
                429, json={"error": {"message": "Rate limit exceeded"}}
            )
        if "api.groq.com" in url:
            sse = (
                'data: {"choices":[{"delta":{"content":"Recovered "}}]}\n'
                'data: {"choices":[{"delta":{"content":"response"},"finish_reason":"stop"}],"x_groq":{"usage":{"prompt_tokens":5,"completion_tokens":2}}}\n'
                "data: [DONE]\n"
            )
            return httpx.Response(200, text=sse)
        return httpx.Response(500)

    settings = Settings(
        GEMINI_API_KEY="platform-gemini-key",
        GROQ_API_KEY="platform-groq-key",
    )
    client, usage_repo = _build_client(monkeypatch, settings=settings, handler=handler)

    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Trigger recovery"}],
            },
        )
        assert resp.status_code == 200
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == [
            "meta",
            "recovery",
            "delta",
            "delta",
            "done",
        ]
        recovery_data = events[1][1]
        assert recovery_data["from_model_id"] == "gemini/gemini-3.8-flash"
        assert recovery_data["to_model_id"] == "groq/llama-3.1-8b-instant"
        assert "429" in recovery_data["reason"]
        assert events[2][1]["content"] == "Recovered "
        assert events[3][1]["content"] == "response"
        assert events[4][1]["recovered"] is True
        assert events[4][1]["model_id"] == "groq/llama-3.1-8b-instant"
        assert usage_repo.logs[0]["status"] == "recovered"
        assert (
            usage_repo.logs[0]["recovered_to_model_id"]
            == "groq/llama-3.1-8b-instant"
        )
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_mid_stream_error_never_switches_models(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class PartialFailStream(httpx.AsyncByteStream):
        async def __aiter__(self) -> AsyncIterator[bytes]:
            yield b'data: {"candidates":[{"content":{"parts":[{"text":"Partial "}]}}]}\n\n'
            raise httpx.ReadTimeout("stream dropped mid-flight")

    def handler(request: httpx.Request) -> httpx.Response:
        if "generativelanguage.googleapis.com" in str(request.url):
            return httpx.Response(200, stream=PartialFailStream())
        raise AssertionError("Fallback provider must NOT be called after first token")

    settings = Settings(
        GEMINI_API_KEY="platform-gemini-key",
        GROQ_API_KEY="platform-groq-key",
    )
    client, usage_repo = _build_client(monkeypatch, settings=settings, handler=handler)

    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Mid-stream fail"}],
            },
        )
        assert resp.status_code == 200
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == ["meta", "delta", "error"]
        assert events[1][1]["content"] == "Partial "
        assert events[2][1]["code"] == "timeout"
        assert usage_repo.logs[0]["status"] == "error"
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_local_model_returns_400_and_never_falls_back(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        raise AssertionError("Cloud providers must NEVER be called for local models")

    settings = Settings(
        GEMINI_API_KEY="platform-gemini-key",
        GROQ_API_KEY="platform-groq-key",
    )
    client, _ = _build_client(monkeypatch, settings=settings, handler=handler)

    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "ollama/qwen2.5",
                "messages": [{"role": "user", "content": "Private prompt"}],
            },
        )
        assert resp.status_code == 400
        assert resp.json()["detail"]["error"]["code"] == "local_inference_direct_only"
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_missing_api_key_returns_400(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        raise AssertionError("No upstream call expected when keys are missing")

    settings = Settings()  # No platform keys and empty user key repo
    client, _ = _build_client(monkeypatch, settings=settings, handler=handler)

    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Hi"}],
            },
        )
        assert resp.status_code == 400
        assert resp.json()["detail"]["error"]["code"] == "missing_api_key"
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_unknown_model_returns_404(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        raise AssertionError("No upstream call expected for unknown model")

    client, _ = _build_client(monkeypatch, settings=Settings(), handler=handler)
    try:
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "nonexistent/model",
                "messages": [{"role": "user", "content": "Hi"}],
            },
        )
        assert resp.status_code == 404
        assert resp.json()["detail"]["error"]["code"] == "model_not_found"
    finally:
        app.dependency_overrides.clear()
