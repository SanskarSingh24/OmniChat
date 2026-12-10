"""User-scoped RLS repository for `public.saved_prompts` and `public.custom_assistants`."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient


class LibraryRepository:
    """Data-access layer for Saved Prompts and Custom Assistants."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    # ------------------------------------------------------------------
    # Saved Prompts
    # ------------------------------------------------------------------

    async def list_prompts(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        """List saved prompts ordered by `created_at` descending."""
        return await self._client.select(
            "saved_prompts",
            params={
                "user_id": f"eq.{user_id}",
                "select": "*",
                "order": "created_at.desc",
            },
            access_token=access_token,
        )

    async def get_prompt(
        self, prompt_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single saved prompt by ID (scoped by RLS)."""
        rows = await self._client.select(
            "saved_prompts",
            params={"id": f"eq.{prompt_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def create_prompt(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Create a saved prompt owned by `user_id`."""
        rows = await self._client.insert(
            "saved_prompts",
            json_body={"user_id": user_id, **payload},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_prompt(
        self, prompt_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update a saved prompt (scoped by RLS)."""
        if not payload:
            return await self.get_prompt(prompt_id, access_token)
        rows = await self._client.update(
            "saved_prompts",
            params={"id": f"eq.{prompt_id}"},
            json_body=payload,
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_prompt(self, prompt_id: str, access_token: str) -> bool:
        """Delete a saved prompt and return whether a row was removed."""
        rows = await self._client.delete(
            "saved_prompts",
            params={"id": f"eq.{prompt_id}"},
            access_token=access_token,
        )
        return len(rows) > 0

    # ------------------------------------------------------------------
    # Custom Assistants
    # ------------------------------------------------------------------

    async def list_assistants(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        """List custom assistants ordered by `created_at` descending."""
        return await self._client.select(
            "custom_assistants",
            params={
                "user_id": f"eq.{user_id}",
                "select": "*",
                "order": "created_at.desc",
            },
            access_token=access_token,
        )

    async def get_assistant(
        self, assistant_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single custom assistant by ID (scoped by RLS)."""
        rows = await self._client.select(
            "custom_assistants",
            params={"id": f"eq.{assistant_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def create_assistant(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Create a custom assistant owned by `user_id`."""
        rows = await self._client.insert(
            "custom_assistants",
            json_body={"user_id": user_id, **payload},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_assistant(
        self, assistant_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update a custom assistant (scoped by RLS)."""
        if not payload:
            return await self.get_assistant(assistant_id, access_token)
        rows = await self._client.update(
            "custom_assistants",
            params={"id": f"eq.{assistant_id}"},
            json_body=payload,
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_assistant(
        self, assistant_id: str, access_token: str
    ) -> bool:
        """Delete a custom assistant and return whether a row was removed."""
        rows = await self._client.delete(
            "custom_assistants",
            params={"id": f"eq.{assistant_id}"},
            access_token=access_token,
        )
        return len(rows) > 0
