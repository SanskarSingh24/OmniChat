"""Tests for persistent Projects, Conversations, and Messages API."""

from copy import deepcopy
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi.testclient import TestClient
import pytest

from app.api.v1.projects import get_workspace_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.main import app
from app.services.workspace_service import WorkspaceService


class FakeProjectRepository:
    """In-memory RLS-scoped stub for `public.projects`."""

    def __init__(self) -> None:
        self._rows: dict[str, dict[str, Any]] = {}
        self._tick = 0

    def _now(self) -> str:
        self._tick += 1
        return (
            datetime(2026, 12, 5, tzinfo=timezone.utc)
            + timedelta(seconds=self._tick)
        ).isoformat()

    async def list_projects(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = access_token
        rows = [deepcopy(r) for r in self._rows.values() if r["user_id"] == user_id]
        rows.sort(key=lambda r: r["updated_at"], reverse=True)
        return rows

    async def get_project(
        self, project_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._rows.get(project_id)
        return deepcopy(row) if row else None

    async def create_project(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        _ = access_token
        now = self._now()
        pid = str(uuid.uuid4())
        row = {
            "id": pid,
            "user_id": user_id,
            "name": payload["name"],
            "description": payload.get("description"),
            "created_at": now,
            "updated_at": now,
        }
        self._rows[pid] = row
        return deepcopy(row)

    async def update_project(
        self, project_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._rows.get(project_id)
        if not row:
            return None
        row.update(payload)
        row["updated_at"] = self._now()
        return deepcopy(row)

    async def delete_project(self, project_id: str, access_token: str) -> bool:
        _ = access_token
        return self._rows.pop(project_id, None) is not None


class FakeConversationRepository:
    """In-memory RLS-scoped stub for `public.conversations` and `public.messages`."""

    def __init__(self) -> None:
        self._convs: dict[str, dict[str, Any]] = {}
        self._msgs: list[dict[str, Any]] = []
        self._tick = 0

    def _now(self) -> str:
        self._tick += 1
        return (
            datetime(2026, 12, 5, tzinfo=timezone.utc)
            + timedelta(seconds=self._tick)
        ).isoformat()

    async def list_conversations(
        self,
        user_id: str,
        access_token: str,
        *,
        project_id: str | None = None,
        search: str | None = None,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        _ = access_token
        rows = [
            deepcopy(c)
            for c in self._convs.values()
            if c["user_id"] == user_id
            and (project_id is None or c["project_id"] == project_id)
            and (
                not search
                or search.strip().lower() in c["title"].lower()
            )
        ]
        rows.sort(key=lambda c: c["updated_at"], reverse=True)
        return rows[:limit]

    async def get_conversation(
        self, conversation_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._convs.get(conversation_id)
        return deepcopy(row) if row else None

    async def create_conversation(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        _ = access_token
        now = self._now()
        cid = str(uuid.uuid4())
        row = {
            "id": cid,
            "user_id": user_id,
            "project_id": payload.get("project_id"),
            "title": payload.get("title", "New Conversation"),
            "active_model_id": payload.get("active_model_id"),
            "created_at": now,
            "updated_at": now,
        }
        self._convs[cid] = row
        return deepcopy(row)

    async def update_conversation(
        self, conversation_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._convs.get(conversation_id)
        if not row:
            return None
        row.update(payload)
        if "updated_at" not in payload:
            row["updated_at"] = self._now()
        return deepcopy(row)

    async def delete_conversation(
        self, conversation_id: str, access_token: str
    ) -> bool:
        _ = access_token
        existed = self._convs.pop(conversation_id, None) is not None
        if existed:
            self._msgs = [
                m for m in self._msgs if m["conversation_id"] != conversation_id
            ]
        return existed

    async def touch_conversation(
        self,
        conversation_id: str,
        access_token: str,
        *,
        active_model_id: str | None = None,
        title: str | None = None,
    ) -> dict[str, Any] | None:
        body: dict[str, Any] = {"updated_at": self._now()}
        if active_model_id is not None:
            body["active_model_id"] = active_model_id
        if title is not None:
            body["title"] = title
        return await self.update_conversation(conversation_id, access_token, body)

    async def list_messages(
        self, conversation_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        _ = access_token
        rows = [
            deepcopy(m)
            for m in self._msgs
            if m["conversation_id"] == conversation_id
        ]
        rows.sort(key=lambda m: m["created_at"])
        return rows

    async def create_message(
        self,
        conversation_id: str,
        user_id: str,
        access_token: str,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        _ = access_token
        now = self._now()
        mid = str(uuid.uuid4())
        row = {
            "id": mid,
            "conversation_id": conversation_id,
            "user_id": user_id,
            "role": payload["role"],
            "content": payload["content"],
            "model_id": payload.get("model_id"),
            "provider_id": payload.get("provider_id"),
            "latency_ms": payload.get("latency_ms"),
            "token_count": payload.get("token_count"),
            "created_at": now,
        }
        self._msgs.append(row)
        return deepcopy(row)


@pytest.fixture()
def workspace_client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    project_repo = FakeProjectRepository()
    conv_repo = FakeConversationRepository()
    service = WorkspaceService(
        project_repository=project_repo,  # type: ignore[arg-type]
        conversation_repository=conv_repo,  # type: ignore[arg-type]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_workspace_service] = lambda: service
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_workspace_routes_require_auth() -> None:
    client = TestClient(app)
    assert client.get("/api/v1/projects").status_code == 401
    assert client.get("/api/v1/conversations").status_code == 401


def test_projects_full_crud(workspace_client: TestClient) -> None:
    headers = {"Authorization": "Bearer user-jwt"}

    created = workspace_client.post(
        "/api/v1/projects",
        headers=headers,
        json={"name": "  Research Notes  ", "description": "RAG workspace"},
    )
    assert created.status_code == 201
    project = created.json()
    assert project["name"] == "Research Notes"
    assert project["description"] == "RAG workspace"
    pid = project["id"]

    listed = workspace_client.get("/api/v1/projects", headers=headers)
    assert listed.status_code == 200
    assert [p["id"] for p in listed.json()] == [pid]

    updated = workspace_client.patch(
        f"/api/v1/projects/{pid}",
        headers=headers,
        json={"name": "AI Architecture"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "AI Architecture"

    missing_patch = workspace_client.patch(
        "/api/v1/projects/nonexistent",
        headers=headers,
        json={"name": "Nope"},
    )
    assert missing_patch.status_code == 404

    deleted = workspace_client.delete(f"/api/v1/projects/{pid}", headers=headers)
    assert deleted.status_code == 204
    assert workspace_client.get("/api/v1/projects", headers=headers).json() == []


def test_conversations_crud_filtering_and_clear_project_id(
    workspace_client: TestClient,
) -> None:
    headers = {"Authorization": "Bearer user-jwt"}

    proj = workspace_client.post(
        "/api/v1/projects", headers=headers, json={"name": "Backend"}
    ).json()

    c1 = workspace_client.post(
        "/api/v1/conversations",
        headers=headers,
        json={
            "title": "FastAPI Design",
            "project_id": proj["id"],
            "active_model_id": "ollama/phi3:mini",
        },
    )
    assert c1.status_code == 201
    c1_id = c1.json()["id"]
    assert c1.json()["project_id"] == proj["id"]
    assert c1.json()["active_model_id"] == "ollama/phi3:mini"

    c2 = workspace_client.post(
        "/api/v1/conversations",
        headers=headers,
        json={"title": "General Chat"},
    )
    assert c2.status_code == 201

    filtered = workspace_client.get(
        f"/api/v1/conversations?project_id={proj['id']}", headers=headers
    )
    assert filtered.status_code == 200
    assert [c["id"] for c in filtered.json()] == [c1_id]

    searched = workspace_client.get(
        "/api/v1/conversations?search=fastapi", headers=headers
    )
    assert searched.status_code == 200
    assert [c["id"] for c in searched.json()] == [c1_id]

    # Explicitly clear project_id back to None
    cleared = workspace_client.patch(
        f"/api/v1/conversations/{c1_id}",
        headers=headers,
        json={"project_id": None},
    )
    assert cleared.status_code == 200
    assert cleared.json()["project_id"] is None

    fetched = workspace_client.get(
        f"/api/v1/conversations/{c1_id}", headers=headers
    )
    assert fetched.status_code == 200
    assert fetched.json()["project_id"] is None

    deleted = workspace_client.delete(
        f"/api/v1/conversations/{c1_id}", headers=headers
    )
    assert deleted.status_code == 204
    assert (
        workspace_client.get(
            f"/api/v1/conversations/{c1_id}", headers=headers
        ).status_code
        == 404
    )


def test_first_user_message_auto_titles_and_truncates_cleanly(
    workspace_client: TestClient,
) -> None:
    headers = {"Authorization": "Bearer user-jwt"}

    conv = workspace_client.post(
        "/api/v1/conversations", headers=headers, json={}
    ).json()
    assert conv["title"] == "New Conversation"
    cid = conv["id"]

    long_prompt = (
        "   Explain   how   PostgreSQL Row Level Security works with Supabase JWT "
        "verification and dynamic local Ollama model routing   "
    )
    m1 = workspace_client.post(
        f"/api/v1/conversations/{cid}/messages",
        headers=headers,
        json={"role": "user", "content": long_prompt},
    )
    assert m1.status_code == 201

    updated_conv = workspace_client.get(
        f"/api/v1/conversations/{cid}", headers=headers
    ).json()
    assert updated_conv["title"] != "New Conversation"
    assert len(updated_conv["title"]) <= 60
    assert updated_conv["title"].endswith("...")
    assert "  " not in updated_conv["title"]

    # Assistant message updates active_model_id but does not overwrite auto-title
    m2 = workspace_client.post(
        f"/api/v1/conversations/{cid}/messages",
        headers=headers,
        json={
            "role": "assistant",
            "content": "Here is how RLS works...",
            "model_id": "ollama/phi3:mini",
            "provider_id": "ollama",
            "latency_ms": 420,
            "token_count": 35,
        },
    )
    assert m2.status_code == 201

    after_assistant = workspace_client.get(
        f"/api/v1/conversations/{cid}", headers=headers
    ).json()
    assert after_assistant["title"] == updated_conv["title"]
    assert after_assistant["active_model_id"] == "ollama/phi3:mini"

    msgs = workspace_client.get(
        f"/api/v1/conversations/{cid}/messages", headers=headers
    )
    assert msgs.status_code == 200
    assert [m["role"] for m in msgs.json()] == ["user", "assistant"]


def test_create_message_on_missing_conversation_returns_404(
    workspace_client: TestClient,
) -> None:
    resp = workspace_client.post(
        "/api/v1/conversations/missing-id/messages",
        headers={"Authorization": "Bearer user-jwt"},
        json={"role": "user", "content": "Hello"},
    )
    assert resp.status_code == 404
