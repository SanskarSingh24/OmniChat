"""User-scoped RLS repository for `public.projects`."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient


class ProjectRepository:
    """Data-access layer for user projects using RLS-enforced PostgREST."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def list_projects(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        """List projects owned by the user, ordered by `updated_at` descending."""
        return await self._client.select(
            "projects",
            params={
                "user_id": f"eq.{user_id}",
                "select": "*",
                "order": "updated_at.desc",
            },
            access_token=access_token,
        )

    async def get_project(
        self, project_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single project by ID (scoped by Supabase RLS)."""
        rows = await self._client.select(
            "projects",
            params={"id": f"eq.{project_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def create_project(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Insert a new project owned by `user_id`."""
        rows = await self._client.insert(
            "projects",
            json_body={"user_id": user_id, **payload},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_project(
        self, project_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update an existing project (scoped by Supabase RLS)."""
        if not payload:
            return await self.get_project(project_id, access_token)
        rows = await self._client.update(
            "projects",
            params={"id": f"eq.{project_id}"},
            json_body=payload,
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_project(self, project_id: str, access_token: str) -> bool:
        """Delete a project by ID and return whether a row was deleted."""
        rows = await self._client.delete(
            "projects",
            params={"id": f"eq.{project_id}"},
            access_token=access_token,
        )
        return len(rows) > 0
