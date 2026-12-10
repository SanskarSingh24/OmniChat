"""User-scoped RLS repository for `public.conversations` and `public.messages`."""

from datetime import datetime, timezone
from typing import Any

from app.database.supabase_client import SupabaseRestClient


class ConversationRepository:
    """Data-access layer for conversations and messages using RLS-enforced PostgREST."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def list_conversations(
        self,
        user_id: str,
        access_token: str,
        *,
        project_id: str | None = None,
        search: str | None = None,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        """List user conversations ordered by `updated_at` descending."""
        params: dict[str, str] = {
            "user_id": f"eq.{user_id}",
            "select": "*",
            "order": "updated_at.desc",
            "limit": str(limit),
        }
        if project_id:
            params["project_id"] = f"eq.{project_id}"
        if search and search.strip():
            params["title"] = f"ilike.*{search.strip()}*"

        return await self._client.select(
            "conversations",
            params=params,
            access_token=access_token,
        )

    async def get_conversation(
        self, conversation_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single conversation by ID (scoped by Supabase RLS)."""
        rows = await self._client.select(
            "conversations",
            params={"id": f"eq.{conversation_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def create_conversation(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Create a new conversation owned by `user_id`."""
        rows = await self._client.insert(
            "conversations",
            json_body={"user_id": user_id, **payload},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_conversation(
        self, conversation_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update a conversation's metadata."""
        if not payload:
            return await self.get_conversation(conversation_id, access_token)
        rows = await self._client.update(
            "conversations",
            params={"id": f"eq.{conversation_id}"},
            json_body=payload,
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_conversation(
        self, conversation_id: str, access_token: str
    ) -> bool:
        """Delete a conversation by ID and return whether a row was deleted."""
        rows = await self._client.delete(
            "conversations",
            params={"id": f"eq.{conversation_id}"},
            access_token=access_token,
        )
        return len(rows) > 0

    async def touch_conversation(
        self,
        conversation_id: str,
        access_token: str,
        *,
        active_model_id: str | None = None,
        title: str | None = None,
    ) -> dict[str, Any] | None:
        """Bump `updated_at` (and optionally update `active_model_id` / `title`)."""
        body: dict[str, Any] = {
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        if active_model_id is not None:
            body["active_model_id"] = active_model_id
        if title is not None:
            body["title"] = title
        return await self.update_conversation(conversation_id, access_token, body)

    async def list_messages(
        self, conversation_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        """List messages for a conversation ordered chronologically (`created_at.asc`)."""
        return await self._client.select(
            "messages",
            params={
                "conversation_id": f"eq.{conversation_id}",
                "select": "*",
                "order": "created_at.asc",
            },
            access_token=access_token,
        )

    async def create_message(
        self,
        conversation_id: str,
        user_id: str,
        access_token: str,
        payload: dict[str, Any],
    ) -> dict[str, Any] | None:
        """Insert a message into a conversation."""
        rows = await self._client.insert(
            "messages",
            json_body={
                "conversation_id": conversation_id,
                "user_id": user_id,
                **payload,
            },
            access_token=access_token,
        )
        return rows[0] if rows else None
