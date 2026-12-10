"""Tests for Supabase JWT authentication and user profile/preferences API."""

from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from fastapi import Depends
from fastapi.testclient import TestClient
import pytest

from app.api.v1.users import get_user_service
from app.auth import dependencies as auth_dependencies
from app.auth import jwt as auth_jwt
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.services.user_service import UserService


class FakeUserRepository:
    """In-memory repository stub simulating RLS-scoped `public.profiles`."""

    def __init__(self, initial_profiles: dict[str, dict[str, Any]]) -> None:
        self._profiles = deepcopy(initial_profiles)

    async def get_profile(
        self, user_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._profiles.get(user_id)
        return deepcopy(row) if row else None

    async def update_profile(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._profiles.get(user_id)
        if not row:
            return None
        for key, value in payload.items():
            if key != "role":
                row[key] = value
        row["updated_at"] = datetime.now(timezone.utc).isoformat()
        return deepcopy(row)


def _sample_profile(user_id: str = "user-123", role: str = "user") -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    return {
        "id": user_id,
        "email": "ada@example.com",
        "display_name": "Ada Lovelace",
        "avatar_url": None,
        "role": role,
        "selected_mode": "instant",
        "enabled_modes": ["instant"],
        "default_model": "gemini/gemini-2.5-flash",
        "privacy_mode": "synced",
        "onboarding_completed": False,
        "hide_getting_started_guide": False,
        "created_at": now,
        "updated_at": now,
    }


@pytest.fixture()
def fake_repo() -> FakeUserRepository:
    return FakeUserRepository({"user-123": _sample_profile("user-123", role="user")})


@pytest.fixture()
def authed_client(fake_repo: FakeUserRepository, monkeypatch: pytest.MonkeyPatch):
    """TestClient with mocked JWT verification and in-memory UserRepository."""

    def fake_verify(token: str) -> AuthenticatedUser:
        if token == "valid-token":
            return AuthenticatedUser(
                id="user-123", email="ada@example.com", access_token=token
            )
        from fastapi import HTTPException

        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "invalid_or_expired_token",
                    "message": "Invalid or expired authentication token.",
                }
            },
        )

    monkeypatch.setattr(auth_dependencies, "verify_supabase_jwt", fake_verify)
    app.dependency_overrides[get_user_service] = lambda: UserService(repository=fake_repo)
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_missing_authorization_header_returns_401(authed_client: TestClient) -> None:
    response = authed_client.get("/api/v1/users/me")
    assert response.status_code == 401
    assert response.json()["detail"]["error"]["code"] == "invalid_or_expired_token"


def test_invalid_authorization_token_returns_401(authed_client: TestClient) -> None:
    response = authed_client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer expired-or-bad-token"},
    )
    assert response.status_code == 401
    assert response.json()["detail"]["error"]["code"] == "invalid_or_expired_token"


def test_get_my_profile_returns_authenticated_profile(
    authed_client: TestClient,
) -> None:
    response = authed_client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "user-123"
    assert data["email"] == "ada@example.com"
    assert data["display_name"] == "Ada Lovelace"
    assert data["role"] == "user"
    assert data["enabled_modes"] == ["instant"]


def test_patch_preferences_local_mode_unlocks_local_and_instant(
    authed_client: TestClient,
) -> None:
    response = authed_client.patch(
        "/api/v1/users/me/preferences",
        headers={"Authorization": "Bearer valid-token"},
        json={"selected_mode": "local", "onboarding_completed": True},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["selected_mode"] == "local"
    assert data["enabled_modes"] == ["local", "instant"]
    assert data["onboarding_completed"] is True


def test_patch_preferences_instant_mode_sets_instant_only(
    authed_client: TestClient, fake_repo: FakeUserRepository
) -> None:
    # Start in local mode first
    authed_client.patch(
        "/api/v1/users/me/preferences",
        headers={"Authorization": "Bearer valid-token"},
        json={"selected_mode": "local"},
    )
    response = authed_client.patch(
        "/api/v1/users/me/preferences",
        headers={"Authorization": "Bearer valid-token"},
        json={"selected_mode": "instant"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["selected_mode"] == "instant"
    assert data["enabled_modes"] == ["instant"]
    assert fake_repo._profiles["user-123"]["enabled_modes"] == ["instant"]


def test_patch_profile_rejects_role_escalation(
    authed_client: TestClient, fake_repo: FakeUserRepository
) -> None:
    response = authed_client.patch(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer valid-token"},
        json={"display_name": "Attacker", "role": "admin"},
    )
    assert response.status_code == 422
    assert fake_repo._profiles["user-123"]["role"] == "user"
    assert fake_repo._profiles["user-123"]["display_name"] == "Ada Lovelace"


def test_patch_profile_updates_display_name(authed_client: TestClient) -> None:
    response = authed_client.patch(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer valid-token"},
        json={"display_name": "Ada Byron"},
    )
    assert response.status_code == 200
    assert response.json()["display_name"] == "Ada Byron"
    assert response.json()["role"] == "user"


def test_require_admin_blocks_regular_user_and_allows_admin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    @app.get("/_test-admin-only")
    async def _admin_probe(
        user: AuthenticatedUser = Depends(auth_dependencies.require_admin),
    ) -> dict[str, str]:
        return {"id": user.id}

    repo = FakeUserRepository(
        {
            "user-1": _sample_profile("user-1", role="user"),
            "admin-1": _sample_profile("admin-1", role="admin"),
        }
    )
    monkeypatch.setattr(auth_dependencies, "UserRepository", lambda: repo)
    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(id=token, email=None, access_token=token),
    )

    try:
        client = TestClient(app)
        denied = client.get(
            "/_test-admin-only", headers={"Authorization": "Bearer user-1"}
        )
        assert denied.status_code == 403

        allowed = client.get(
            "/_test-admin-only", headers={"Authorization": "Bearer admin-1"}
        )
        assert allowed.status_code == 200
        assert allowed.json() == {"id": "admin-1"}
    finally:
        app.router.routes[:] = [
            r for r in app.router.routes if getattr(r, "path", None) != "/_test-admin-only"
        ]


def test_get_my_preferences_returns_preferences(authed_client: TestClient) -> None:
    response = authed_client.get(
        "/api/v1/users/me/preferences",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert response.status_code == 200
    assert response.json() == {
        "selected_mode": "instant",
        "enabled_modes": ["instant"],
        "default_model": "gemini/gemini-2.5-flash",
        "privacy_mode": "synced",
        "onboarding_completed": False,
        "hide_getting_started_guide": False,
    }


def test_verify_supabase_jwt_validates_rs256_claims(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from datetime import timedelta
    from types import SimpleNamespace

    from cryptography.hazmat.primitives.asymmetric import rsa
    from fastapi import HTTPException
    import jwt as pyjwt

    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    supabase_url = "https://example.supabase.co"

    monkeypatch.setattr(
        auth_jwt,
        "get_settings",
        lambda: Settings(SUPABASE_URL=supabase_url),
    )
    monkeypatch.setattr(
        auth_jwt,
        "_get_jwk_client",
        lambda _url: SimpleNamespace(
            get_signing_key_from_jwt=lambda _tok: SimpleNamespace(key=public_key)
        ),
    )

    now = datetime.now(timezone.utc)
    valid_token = pyjwt.encode(
        {
            "sub": "user-rs256",
            "email": "grace@example.com",
            "aud": "authenticated",
            "iss": f"{supabase_url}/auth/v1",
            "exp": int((now + timedelta(minutes=5)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    user = auth_jwt.verify_supabase_jwt(valid_token)
    assert user.id == "user-rs256"
    assert user.email == "grace@example.com"

    expired_token = pyjwt.encode(
        {
            "sub": "user-rs256",
            "aud": "authenticated",
            "iss": f"{supabase_url}/auth/v1",
            "exp": int((now - timedelta(minutes=5)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    with pytest.raises(HTTPException) as exc_info:
        auth_jwt.verify_supabase_jwt(expired_token)
    assert exc_info.value.status_code == 401
    assert exc_info.value.detail["error"]["code"] == "invalid_or_expired_token"

    # Clock skew within leeway=30 (e.g. nbf/iat 10s ahead) is accepted
    slight_future_token = pyjwt.encode(
        {
            "sub": "user-rs256",
            "aud": "authenticated",
            "iss": f"{supabase_url}/auth/v1",
            "iat": int((now + timedelta(seconds=10)).timestamp()),
            "nbf": int((now + timedelta(seconds=10)).timestamp()),
            "exp": int((now + timedelta(minutes=5)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    skew_user = auth_jwt.verify_supabase_jwt(slight_future_token)
    assert skew_user.id == "user-rs256"

    # Beyond leeway=30 (e.g. nbf 60s ahead) is rejected
    too_early_token = pyjwt.encode(
        {
            "sub": "user-rs256",
            "aud": "authenticated",
            "iss": f"{supabase_url}/auth/v1",
            "nbf": int((now + timedelta(seconds=60)).timestamp()),
            "exp": int((now + timedelta(minutes=5)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    with pytest.raises(HTTPException) as early_exc:
        auth_jwt.verify_supabase_jwt(too_early_token)
    assert early_exc.value.status_code == 401

