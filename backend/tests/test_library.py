"""Tests for Saved Prompts and Custom Assistants CRUD API."""

from copy import deepcopy
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi.testclient import TestClient
import pytest

from app.api.v1.prompts import get_library_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.main import app
from app.services.library_service import LibraryService


class FakeLibraryRepository:
    """In-memory RLS-scoped stub for `saved_prompts` and `custom_assistants`."""

    def __init__(self) -> None:
        self._prompts: dict[str, dict[str, Any]] = {}
        self._assistants: dict[str, dict[str, Any]] = {}
        self._tick = 0

    def _now(self) -> str:
        self._tick += 1
        return (
            datetime(2026, 12, 5, tzinfo=timezone.utc)
            + timedelta(seconds=self._tick)
        ).isoformat()

    async def list_prompts(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = access_token
        rows = [
            deepcopy(r) for r in self._prompts.values() if r["user_id"] == user_id
        ]
        rows.sort(key=lambda r: r["created_at"], reverse=True)
        return rows

    async def get_prompt(
        self, prompt_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._prompts.get(prompt_id)
        return deepcopy(row) if row else None

    async def create_prompt(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        _ = access_token
        pid = str(uuid.uuid4())
        row = {
            "id": pid,
            "user_id": user_id,
            "title": payload["title"],
            "content": payload["content"],
            "category": payload.get("category"),
            "created_at": self._now(),
        }
        self._prompts[pid] = row
        return deepcopy(row)

    async def update_prompt(
        self, prompt_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._prompts.get(prompt_id)
        if not row:
            return None
        row.update(payload)
        return deepcopy(row)

    async def delete_prompt(self, prompt_id: str, access_token: str) -> bool:
        _ = access_token
        return self._prompts.pop(prompt_id, None) is not None

    async def list_assistants(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = access_token
        rows = [
            deepcopy(r)
            for r in self._assistants.values()
            if r["user_id"] == user_id
        ]
        rows.sort(key=lambda r: r["created_at"], reverse=True)
        return rows

    async def get_assistant(
        self, assistant_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._assistants.get(assistant_id)
        return deepcopy(row) if row else None

    async def create_assistant(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        _ = access_token
        aid = str(uuid.uuid4())
        row = {
            "id": aid,
            "user_id": user_id,
            "name": payload["name"],
            "description": payload.get("description"),
            "system_prompt": payload["system_prompt"],
            "default_model_id": payload.get("default_model_id"),
            "created_at": self._now(),
        }
        self._assistants[aid] = row
        return deepcopy(row)

    async def update_assistant(
        self, assistant_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._assistants.get(assistant_id)
        if not row:
            return None
        row.update(payload)
        return deepcopy(row)

    async def delete_assistant(
        self, assistant_id: str, access_token: str
    ) -> bool:
        _ = access_token
        return self._assistants.pop(assistant_id, None) is not None


@pytest.fixture()
def library_client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    repo = FakeLibraryRepository()
    service = LibraryService(repository=repo)  # type: ignore[arg-type]

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_library_service] = lambda: service
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_library_routes_require_auth() -> None:
    client = TestClient(app)
    assert client.get("/api/v1/prompts").status_code == 401
    assert client.get("/api/v1/assistants").status_code == 401


def test_prompts_full_crud_and_404(library_client: TestClient) -> None:
    headers = {"Authorization": "Bearer user-jwt"}

    created = library_client.post(
        "/api/v1/prompts",
        headers=headers,
        json={
            "title": "  Code Review  ",
            "content": "Review this diff for correctness and security.",
            "category": "  Engineering  ",
        },
    )
    assert created.status_code == 201
    prompt = created.json()
    assert prompt["title"] == "Code Review"
    assert prompt["category"] == "Engineering"
    pid = prompt["id"]

    listed = library_client.get("/api/v1/prompts", headers=headers)
    assert listed.status_code == 200
    assert [p["id"] for p in listed.json()] == [pid]

    updated = library_client.patch(
        f"/api/v1/prompts/{pid}",
        headers=headers,
        json={"title": "Security Review", "category": None},
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Security Review"
    assert updated.json()["category"] is None

    assert (
        library_client.patch(
            "/api/v1/prompts/missing",
            headers=headers,
            json={"title": "Nope"},
        ).status_code
        == 404
    )

    assert (
        library_client.delete(
            f"/api/v1/prompts/{pid}", headers=headers
        ).status_code
        == 204
    )
    assert (
        library_client.delete(
            f"/api/v1/prompts/{pid}", headers=headers
        ).status_code
        == 404
    )
    assert library_client.get("/api/v1/prompts", headers=headers).json() == []


def test_assistants_full_crud_and_404(library_client: TestClient) -> None:
    headers = {"Authorization": "Bearer user-jwt"}

    created = library_client.post(
        "/api/v1/assistants",
        headers=headers,
        json={
            "name": "  SQL Architect  ",
            "description": "PostgreSQL & pgvector specialist",
            "system_prompt": "You are a senior PostgreSQL architect.",
            "default_model_id": "gemini/gemini-4-hydrogen",
        },
    )
    assert created.status_code == 201
    assistant = created.json()
    assert assistant["name"] == "SQL Architect"
    assert assistant["default_model_id"] == "gemini/gemini-4-hydrogen"
    aid = assistant["id"]

    listed = library_client.get("/api/v1/assistants", headers=headers)
    assert listed.status_code == 200
    assert [a["id"] for a in listed.json()] == [aid]

    updated = library_client.patch(
        f"/api/v1/assistants/{aid}",
        headers=headers,
        json={"name": "DB Architect", "default_model_id": None},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "DB Architect"
    assert updated.json()["default_model_id"] is None

    assert (
        library_client.patch(
            "/api/v1/assistants/missing",
            headers=headers,
            json={"name": "Nope"},
        ).status_code
        == 404
    )

    assert (
        library_client.delete(
            f"/api/v1/assistants/{aid}", headers=headers
        ).status_code
        == 204
    )
    assert (
        library_client.delete(
            f"/api/v1/assistants/{aid}", headers=headers
        ).status_code
        == 404
    )
    assert (
        library_client.get("/api/v1/assistants", headers=headers).json() == []
    )
