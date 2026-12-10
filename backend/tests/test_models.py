"""Tests for /api/v1/providers and /api/v1/models unified registry endpoints."""

from typing import Any

from fastapi.testclient import TestClient
import pytest

from app.api.v1.models import get_model_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.services.model_service import ModelService


class FakeModelRepository:
    async def list_providers(self, access_token: str) -> list[dict[str, Any]]:
        _ = access_token
        return [
            {
                "id": "gemini",
                "name": "Google Gemini",
                "access_mode": "cloud",
                "base_url": "https://generativelanguage.googleapis.com/v1beta",
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "groq",
                "name": "Groq",
                "access_mode": "cloud",
                "base_url": "https://api.groq.com/openai/v1",
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "ollama",
                "name": "Ollama (Local)",
                "access_mode": "local",
                "base_url": "http://localhost:11434",
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "openrouter",
                "name": "OpenRouter",
                "access_mode": "cloud",
                "base_url": "https://openrouter.ai/api/v1",
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
            },
        ]

    async def list_models(self, access_token: str) -> list[dict[str, Any]]:
        _ = access_token
        return [
            {
                "id": "gemini/gemini-4-hydrogen",
                "provider_id": "gemini",
                "provider_model_id": "gemini-4-hydrogen",
                "display_name": "Gemini 4 Hydrogen",
                "access_mode": "cloud",
                "context_length": 1048576,
                "supports_streaming": True,
                "supports_vision": True,
                "supports_tools": True,
                "is_free_tier_eligible": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "groq/openai-gpt-oss-20b",
                "provider_id": "groq",
                "provider_model_id": "openai/gpt-oss-20b",
                "display_name": "GPT-OSS 20B (Groq)",
                "access_mode": "cloud",
                "context_length": 128000,
                "supports_streaming": True,
                "supports_vision": False,
                "supports_tools": True,
                "is_free_tier_eligible": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "openrouter/deepseek-r1-free",
                "provider_id": "openrouter",
                "provider_model_id": "deepseek/deepseek-r1:free",
                "display_name": "DeepSeek R1 Free (OpenRouter)",
                "access_mode": "cloud",
                "context_length": 65536,
                "supports_streaming": True,
                "supports_vision": False,
                "supports_tools": False,
                "is_free_tier_eligible": True,
                "status": "operational",
                "last_verified_at": None,
            },
            {
                "id": "ollama/qwen2.5",
                "provider_id": "ollama",
                "provider_model_id": "qwen2.5",
                "display_name": "Qwen 2.5 (Local)",
                "access_mode": "local",
                "context_length": 32768,
                "supports_streaming": True,
                "supports_vision": False,
                "supports_tools": True,
                "is_free_tier_eligible": True,
                "status": "operational",
                "last_verified_at": None,
            },
        ]


class FakeKeyRepoForModels:
    def __init__(self, providers_with_keys: list[str]) -> None:
        self._providers = providers_with_keys

    async def list_keys(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = (user_id, access_token)
        return [
            {"provider_id": pid, "is_valid": True} for pid in self._providers
        ]


class FakeUserRepoForModels:
    def __init__(self, enabled_modes_by_user: dict[str, list[str]]) -> None:
        self._modes = enabled_modes_by_user

    async def get_profile(
        self, user_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        modes = self._modes.get(user_id, ["instant"])
        return {"id": user_id, "enabled_modes": modes}


@pytest.fixture()
def models_client(monkeypatch: pytest.MonkeyPatch):
    settings = Settings(GEMINI_API_KEY="platform-gemini-key")
    user_repo = FakeUserRepoForModels(
        {
            "instant-user": ["instant"],
            "local-user": ["local", "instant"],
        }
    )
    key_repo = FakeKeyRepoForModels(["groq"])
    service = ModelService(
        model_repository=FakeModelRepository(),
        api_key_repository=key_repo,  # type: ignore[arg-type]
        user_repository=user_repo,  # type: ignore[arg-type]
        settings=settings,
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(id=token, email=None, access_token=token),
    )
    app.dependency_overrides[get_model_service] = lambda: service
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_list_providers_annotates_user_and_platform_keys(
    models_client: TestClient,
) -> None:
    resp = models_client.get(
        "/api/v1/providers", headers={"Authorization": "Bearer instant-user"}
    )
    assert resp.status_code == 200
    by_id = {p["id"]: p for p in resp.json()}

    assert by_id["gemini"]["has_platform_key"] is True
    assert by_id["gemini"]["has_user_key"] is False

    assert by_id["groq"]["has_platform_key"] is False
    assert by_id["groq"]["has_user_key"] is True

    assert by_id["openrouter"]["has_platform_key"] is False
    assert by_id["openrouter"]["has_user_key"] is False

    assert by_id["ollama"]["has_platform_key"] is False
    assert by_id["ollama"]["has_user_key"] is False


def test_list_models_filters_cloud_only_for_instant_users(
    models_client: TestClient,
) -> None:
    resp = models_client.get(
        "/api/v1/models", headers={"Authorization": "Bearer instant-user"}
    )
    assert resp.status_code == 200
    models = resp.json()
    assert isinstance(models, list)
    assert all(m["access_mode"] == "cloud" for m in models)
    ids = {m["id"] for m in models}
    assert "ollama/qwen2.5" not in ids
    assert "gemini/gemini-4-hydrogen" in ids
    assert "groq/openai-gpt-oss-20b" in ids


def test_list_models_includes_local_and_cloud_in_flat_list_and_requires_user_key(
    models_client: TestClient,
) -> None:
    resp = models_client.get(
        "/api/v1/models", headers={"Authorization": "Bearer local-user"}
    )
    assert resp.status_code == 200
    models = resp.json()
    by_id = {m["id"]: m for m in models}

    assert set(by_id.keys()) == {
        "gemini/gemini-4-hydrogen",
        "groq/openai-gpt-oss-20b",
        "openrouter/deepseek-r1-free",
        "ollama/qwen2.5",
    }

    # Platform key present -> False
    assert by_id["gemini/gemini-4-hydrogen"]["requires_user_key"] is False
    # User BYOK key present -> False
    assert by_id["groq/openai-gpt-oss-20b"]["requires_user_key"] is False
    # Neither user nor platform key -> True
    assert by_id["openrouter/deepseek-r1-free"]["requires_user_key"] is True
    # Local model -> False
    assert by_id["ollama/qwen2.5"]["requires_user_key"] is False
