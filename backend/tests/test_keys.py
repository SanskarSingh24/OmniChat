"""Tests for /api/v1/keys BYOK endpoints and key resolution."""

import base64
from copy import deepcopy
from datetime import datetime, timezone
import os
from typing import Any

from fastapi.testclient import TestClient
import pytest

from app.api.v1.keys import get_api_key_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.services.api_key_service import ApiKeyService


class FakeApiKeyRepository:
    """In-memory stub simulating RLS-scoped `public.user_api_keys`."""

    def __init__(self) -> None:
        self._rows: dict[tuple[str, str], dict[str, Any]] = {}

    async def list_keys(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = access_token
        return [
            {
                "provider_id": row["provider_id"],
                "key_hint": row["key_hint"],
                "is_valid": row["is_valid"],
                "created_at": row["created_at"],
                "updated_at": row["updated_at"],
            }
            for (uid, _pid), row in sorted(self._rows.items())
            if uid == user_id
        ]

    async def upsert_key(
        self,
        user_id: str,
        access_token: str,
        provider_id: str,
        encrypted_key: str,
        key_hint: str,
    ) -> dict[str, Any]:
        _ = access_token
        now = datetime.now(timezone.utc).isoformat()
        existing = self._rows.get((user_id, provider_id))
        row = {
            "user_id": user_id,
            "provider_id": provider_id,
            "encrypted_key": encrypted_key,
            "key_hint": key_hint,
            "is_valid": True,
            "created_at": existing["created_at"] if existing else now,
            "updated_at": now,
        }
        self._rows[(user_id, provider_id)] = row
        return deepcopy(row)

    async def get_encrypted_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._rows.get((user_id, provider_id))
        if not row:
            return None
        return {
            "provider_id": row["provider_id"],
            "encrypted_key": row["encrypted_key"],
            "is_valid": row["is_valid"],
        }

    async def delete_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> bool:
        _ = access_token
        return self._rows.pop((user_id, provider_id), None) is not None


@pytest.fixture()
def keys_fixture(monkeypatch: pytest.MonkeyPatch):
    enc_key = base64.urlsafe_b64encode(os.urandom(32)).decode("ascii")
    settings = Settings(
        ENCRYPTION_KEY=enc_key,
        GEMINI_API_KEY="platform-gemini-fallback",
    )
    repo = FakeApiKeyRepository()
    service = ApiKeyService(repository=repo, settings=settings)

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="user@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_api_key_service] = lambda: service
    try:
        yield TestClient(app), repo, service
    finally:
        app.dependency_overrides.clear()


def test_keys_endpoints_require_auth() -> None:
    client = TestClient(app)
    assert client.get("/api/v1/keys").status_code == 401


def test_upsert_list_and_delete_keys_never_expose_secrets(keys_fixture) -> None:
    client, repo, _ = keys_fixture
    headers = {"Authorization": "Bearer user-jwt"}
    raw_secret = "gsk_my_private_groq_key_9876"

    put_resp = client.put(
        "/api/v1/keys/groq",
        headers=headers,
        json={"api_key": f"  {raw_secret}  "},
    )
    assert put_resp.status_code == 200
    put_body = put_resp.json()
    assert put_body["provider_id"] == "groq"
    assert put_body["key_hint"] == "...9876"
    assert put_body["is_valid"] is True
    assert "encrypted_key" not in put_body
    assert "api_key" not in put_body
    assert raw_secret not in put_resp.text

    stored = repo._rows[("user-1", "groq")]
    assert stored["encrypted_key"] != raw_secret
    assert raw_secret not in stored["encrypted_key"]

    list_resp = client.get("/api/v1/keys", headers=headers)
    assert list_resp.status_code == 200
    items = list_resp.json()
    assert len(items) == 1
    assert items[0]["provider_id"] == "groq"
    assert items[0]["key_hint"] == "...9876"
    assert "encrypted_key" not in items[0]
    assert raw_secret not in list_resp.text

    del_resp = client.delete("/api/v1/keys/groq", headers=headers)
    assert del_resp.status_code == 204
    assert client.get("/api/v1/keys", headers=headers).json() == []


def test_invalid_byok_provider_rejected(keys_fixture) -> None:
    client, _, _ = keys_fixture
    resp = client.put(
        "/api/v1/keys/ollama",
        headers={"Authorization": "Bearer user-jwt"},
        json={"api_key": "not-needed-local"},
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_resolve_provider_api_key_prefers_user_byok_then_platform(
    keys_fixture,
) -> None:
    client, _, service = keys_fixture
    headers = {"Authorization": "Bearer user-jwt"}

    # Before BYOK key is saved, Gemini resolves platform fallback; Groq has none
    assert (
        await service.resolve_provider_api_key("user-1", "user-jwt", "gemini")
        == "platform-gemini-fallback"
    )
    assert (
        await service.resolve_provider_api_key("user-1", "user-jwt", "groq")
        is None
    )

    # Save user BYOK Gemini key and verify it overrides platform fallback
    client.put(
        "/api/v1/keys/gemini",
        headers=headers,
        json={"api_key": "AIzaUserPersonalKey5555"},
    )
    assert (
        await service.resolve_provider_api_key("user-1", "user-jwt", "gemini")
        == "AIzaUserPersonalKey5555"
    )


@pytest.mark.asyncio
async def test_expanded_byok_providers_upsert_and_platform_fallback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    enc_key = base64.urlsafe_b64encode(os.urandom(32)).decode("ascii")
    settings = Settings(
        ENCRYPTION_KEY=enc_key,
        MISTRAL_API_KEY="platform-mistral-key",
        NVIDIA_API_KEY="platform-nvidia-key",
        COHERE_API_KEY="platform-cohere-key",
    )
    repo = FakeApiKeyRepository()
    service = ApiKeyService(repository=repo, settings=settings)

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="user@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_api_key_service] = lambda: service
    try:
        client = TestClient(app)
        headers = {"Authorization": "Bearer user-jwt"}

        for pid, expected_platform in (
            ("mistral", "platform-mistral-key"),
            ("nvidia", "platform-nvidia-key"),
            ("cohere", "platform-cohere-key"),
        ):
            assert (
                await service.resolve_provider_api_key("user-1", "user-jwt", pid)
                == expected_platform
            )
            resp = client.put(
                f"/api/v1/keys/{pid}",
                headers=headers,
                json={"api_key": f"{pid}-user-secret-1234"},
            )
            assert resp.status_code == 200
            assert resp.json()["provider_id"] == pid
            assert (
                await service.resolve_provider_api_key("user-1", "user-jwt", pid)
                == f"{pid}-user-secret-1234"
            )
    finally:
        app.dependency_overrides.clear()
