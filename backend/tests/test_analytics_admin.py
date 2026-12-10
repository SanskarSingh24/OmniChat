"""Tests for Usage Analytics, Admin Control Panel, Audit Logging, and Rate Limiting."""

from copy import deepcopy
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi import Depends
from fastapi.testclient import TestClient
import pytest

from app.api.v1.admin import get_admin_service
from app.api.v1.analytics import get_analytics_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.repositories.admin_repository import AdminRepository
from app.security import rate_limiter
from app.security.rate_limiter import get_rate_limit_client, rate_limit
from app.services.admin_service import AdminService
from app.services.analytics_service import AnalyticsService


class FakeUsageRepoForAnalytics:
    def __init__(self, rows: list[dict[str, Any]]) -> None:
        self._rows = rows

    async def list_usage_logs(
        self, *, user_id: str, access_token: str, since_iso: str
    ) -> list[dict[str, Any]]:
        _ = (user_id, access_token, since_iso)
        return deepcopy(self._rows)


class FakeAdminRepository:
    def __init__(self) -> None:
        now = datetime.now(timezone.utc)
        self.profiles = [
            {
                "id": "user-1",
                "email": "user@example.com",
                "display_name": "Regular User",
                "role": "user",
                "selected_mode": "instant",
                "onboarding_completed": True,
                "created_at": now.isoformat(),
            },
            {
                "id": "admin-1",
                "email": "admin@example.com",
                "display_name": "Platform Admin",
                "role": "admin",
                "selected_mode": "local",
                "onboarding_completed": True,
                "created_at": now.isoformat(),
            },
        ]
        self.providers = [
            {
                "id": "gemini",
                "name": "Google Gemini",
                "access_mode": "cloud",
                "base_url": "https://generativelanguage.googleapis.com/v1beta",
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
                "created_at": now.isoformat(),
            },
            {
                "id": "groq",
                "name": "Groq",
                "access_mode": "cloud",
                "base_url": "https://api.groq.com/openai/v1",
                "is_enabled": False,
                "status": "degraded",
                "last_verified_at": None,
                "created_at": now.isoformat(),
            },
        ]
        self.models = [
            {
                "id": "gemini/gemini-3.8-flash",
                "provider_id": "gemini",
                "provider_model_id": "gemini-3.8-flash",
                "display_name": "Gemini 3.8 Flash",
                "access_mode": "cloud",
                "context_length": 1048576,
                "supports_streaming": True,
                "supports_vision": True,
                "supports_tools": True,
                "is_free_tier_eligible": True,
                "is_enabled": True,
                "status": "operational",
                "last_verified_at": None,
                "created_at": now.isoformat(),
            }
        ]
        self.usage_rows = [
            {"status": "success"},
            {"status": "recovered"},
            {"status": "error"},
        ]
        self.audit_logs: list[dict[str, Any]] = []

    async def count_table(
        self, table: str, *, params: dict[str, str] | None = None
    ) -> int:
        if table == "profiles":
            return len(self.profiles)
        if table == "conversations":
            return 14
        if table == "documents":
            return 6
        if table == "ai_providers":
            if params and params.get("is_enabled") == "eq.true":
                return sum(1 for p in self.providers if p["is_enabled"])
            return len(self.providers)
        if table == "ai_models":
            if params and params.get("is_enabled") == "eq.true":
                return sum(1 for m in self.models if m["is_enabled"])
            return len(self.models)
        return 0

    async def list_usage_statuses_since(
        self, since_iso: str
    ) -> list[dict[str, Any]]:
        _ = since_iso
        return deepcopy(self.usage_rows)

    async def list_all_providers(self) -> list[dict[str, Any]]:
        return deepcopy(self.providers)

    async def update_provider(
        self, provider_id: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        for prov in self.providers:
            if prov["id"] == provider_id:
                prov.update(payload)
                if "status" in payload:
                    prov["last_verified_at"] = datetime.now(
                        timezone.utc
                    ).isoformat()
                return deepcopy(prov)
        return None

    async def list_all_models(self) -> list[dict[str, Any]]:
        return deepcopy(self.models)

    async def update_model(
        self, model_id: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        for model in self.models:
            if model["id"] == model_id:
                model.update(payload)
                if "status" in payload:
                    model["last_verified_at"] = datetime.now(
                        timezone.utc
                    ).isoformat()
                return deepcopy(model)
        return None

    async def list_users(self, *, limit: int = 100) -> list[dict[str, Any]]:
        return deepcopy(self.profiles[:limit])

    async def create_audit_log(
        self,
        *,
        actor_id: str | None,
        action: str,
        target_type: str | None = None,
        target_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        row = {
            "id": str(uuid.uuid4()),
            "actor_id": actor_id,
            "action": action,
            "target_type": target_type,
            "target_id": target_id,
            "metadata": metadata or {},
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.audit_logs.insert(0, row)
        return deepcopy(row)

    async def list_audit_logs(self, *, limit: int = 50) -> list[dict[str, Any]]:
        return deepcopy(self.audit_logs[:limit])


def test_analytics_me_requires_auth_and_aggregates_accurately(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = TestClient(app)
    assert client.get("/api/v1/analytics/me").status_code == 401

    now = datetime.now(timezone.utc)
    yesterday = now - timedelta(days=1)
    old_row = now - timedelta(days=45)

    rows = [
        {
            "id": "log-1",
            "provider_id": "gemini",
            "model_id": "gemini/gemini-3.8-flash",
            "access_mode": "cloud",
            "status": "success",
            "error_category": None,
            "recovered_to_model_id": None,
            "latency_ms": 400,
            "prompt_tokens": 100,
            "completion_tokens": 50,
            "created_at": now.isoformat(),
        },
        {
            "id": "log-2",
            "provider_id": "gemini",
            "model_id": "gemini/gemini-3.8-flash",
            "access_mode": "cloud",
            "status": "recovered",
            "error_category": None,
            "recovered_to_model_id": "groq/llama-3.1-8b-instant",
            "latency_ms": 600,
            "prompt_tokens": 80,
            "completion_tokens": 40,
            "created_at": yesterday.isoformat(),
        },
        {
            "id": "log-3",
            "provider_id": "groq",
            "model_id": "groq/llama-3.1-8b-instant",
            "access_mode": "cloud",
            "status": "error",
            "error_category": "rate_limited",
            "recovered_to_model_id": None,
            "latency_ms": 200,
            "prompt_tokens": 20,
            "completion_tokens": 0,
            "created_at": yesterday.isoformat(),
        },
        {
            "id": "log-old",
            "provider_id": "groq",
            "model_id": "groq/llama-3.1-8b-instant",
            "access_mode": "cloud",
            "status": "success",
            "error_category": None,
            "recovered_to_model_id": None,
            "latency_ms": 100,
            "prompt_tokens": 500,
            "completion_tokens": 500,
            "created_at": old_row.isoformat(),
        },
    ]

    service = AnalyticsService(
        usage_repository=FakeUsageRepoForAnalytics(rows)  # type: ignore[arg-type]
    )
    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_analytics_service] = lambda: service

    try:
        resp = client.get(
            "/api/v1/analytics/me?days=30",
            headers={"Authorization": "Bearer user-jwt"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["days"] == 30
        assert body["total_requests"] == 3
        assert body["recovery_count"] == 1
        assert body["error_count"] == 1
        assert body["success_rate"] == pytest.approx(66.67, rel=1e-2)
        assert body["avg_latency_ms"] == pytest.approx(400.0)
        assert body["total_prompt_tokens"] == 200
        assert body["total_completion_tokens"] == 90
        assert len(body["by_model"]) == 2
        assert body["by_model"][0]["model_id"] == "gemini/gemini-3.8-flash"
        assert body["by_model"][0]["total_tokens"] == 270
        assert len(body["daily_series"]) == 2
        assert len(body["recent_logs"]) == 3
    finally:
        app.dependency_overrides.clear()


def test_admin_endpoints_enforce_role_and_record_audit_logs(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    admin_repo = FakeAdminRepository()
    admin_service = AdminService(repository=admin_repo)  # type: ignore[arg-type]

    class FakeUserRepoForAdminGuard:
        async def get_profile(
            self, user_id: str, access_token: str
        ) -> dict[str, Any] | None:
            _ = access_token
            return next(
                (p for p in admin_repo.profiles if p["id"] == user_id), None
            )

    monkeypatch.setattr(
        auth_dependencies, "UserRepository", lambda: FakeUserRepoForAdminGuard()
    )
    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(id=token, email=None, access_token=token),
    )
    app.dependency_overrides[get_admin_service] = lambda: admin_service

    try:
        client = TestClient(app)

        # Regular user -> 403 across admin endpoints
        user_headers = {"Authorization": "Bearer user-1"}
        assert client.get("/api/v1/admin/overview", headers=user_headers).status_code == 403
        assert client.get("/api/v1/admin/providers", headers=user_headers).status_code == 403
        assert (
            client.patch(
                "/api/v1/admin/providers/groq",
                headers=user_headers,
                json={"is_enabled": True},
            ).status_code
            == 403
        )

        # Admin user -> 200 + audit logs written on mutations
        admin_headers = {"Authorization": "Bearer admin-1"}
        overview = client.get("/api/v1/admin/overview", headers=admin_headers)
        assert overview.status_code == 200
        ov = overview.json()
        assert ov["total_users"] == 2
        assert ov["total_conversations"] == 14
        assert ov["total_documents"] == 6
        assert ov["total_requests_30d"] == 3
        assert ov["recovery_events_30d"] == 1
        assert ov["error_events_30d"] == 1
        assert ov["active_providers"] == 1
        assert ov["active_models"] == 1

        providers = client.get("/api/v1/admin/providers", headers=admin_headers)
        assert providers.status_code == 200
        assert len(providers.json()) == 2  # includes disabled groq

        patch_prov = client.patch(
            "/api/v1/admin/providers/groq",
            headers=admin_headers,
            json={"is_enabled": True, "status": "operational"},
        )
        assert patch_prov.status_code == 200
        assert patch_prov.json()["is_enabled"] is True
        assert patch_prov.json()["status"] == "operational"

        patch_model = client.patch(
            "/api/v1/admin/models/gemini/gemini-3.8-flash",
            headers=admin_headers,
            json={"is_enabled": False, "status": "degraded"},
        )
        assert patch_model.status_code == 200
        assert patch_model.json()["is_enabled"] is False
        assert patch_model.json()["status"] == "degraded"

        users_resp = client.get("/api/v1/admin/users", headers=admin_headers)
        assert users_resp.status_code == 200
        assert len(users_resp.json()) == 2

        audit_resp = client.get("/api/v1/admin/audit-logs", headers=admin_headers)
        assert audit_resp.status_code == 200
        audits = audit_resp.json()
        assert len(audits) == 2
        actions = {a["action"] for a in audits}
        assert actions == {"provider.update", "model.update"}
        assert audits[0]["actor_id"] == "admin-1"
    finally:
        app.dependency_overrides.clear()


def test_rate_limiter_enforces_429_and_retry_after(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    state = {"allowed": True, "retry_after_seconds": 0}

    class FakeRateLimitClient:
        async def rpc(
            self,
            function_name: str,
            payload: dict[str, Any],
            access_token: str | None = None,
            *,
            use_service_role: bool = False,
        ) -> list[dict[str, Any]]:
            assert function_name == "check_rate_limit"
            assert use_service_role is True
            _ = (payload, access_token)
            return [
                {
                    "allowed": state["allowed"],
                    "current_count": 31 if not state["allowed"] else 1,
                    "retry_after_seconds": state["retry_after_seconds"],
                }
            ]

    @app.get(
        "/_test-rate-limited",
        dependencies=[Depends(rate_limit("test_scope", limit=30, window_seconds=60))],
    )
    async def _rate_limited_probe() -> dict[str, bool]:
        return {"ok": True}

    monkeypatch.setattr(
        rate_limiter,
        "get_settings",
        lambda: Settings(
            SUPABASE_URL="https://example.supabase.co",
            SUPABASE_SERVICE_ROLE_KEY="fake-service-role",
        ),
    )
    app.dependency_overrides[get_rate_limit_client] = lambda: FakeRateLimitClient()

    try:
        client = TestClient(app)

        ok_resp = client.get("/_test-rate-limited")
        assert ok_resp.status_code == 200
        assert ok_resp.json() == {"ok": True}

        state["allowed"] = False
        state["retry_after_seconds"] = 42
        blocked_resp = client.get("/_test-rate-limited")
        assert blocked_resp.status_code == 429
        assert blocked_resp.headers.get("retry-after") == "42"
        assert blocked_resp.json()["detail"]["error"]["code"] == "rate_limit_exceeded"
    finally:
        app.dependency_overrides.clear()
        app.router.routes[:] = [
            r for r in app.router.routes if getattr(r, "path", None) != "/_test-rate-limited"
        ]
