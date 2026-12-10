"""Repository for user-scoped RLS operations on `public.user_api_keys`."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient


class ApiKeyRepository:
    """Data-access layer for encrypted BYOK provider keys."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def list_keys(
        self, user_id: str, access_token: str
    ) -> list[dict[str, Any]]:
        """List non-sensitive BYOK key metadata for the authenticated user."""
        return await self._client.select(
            "user_api_keys",
            params={
                "user_id": f"eq.{user_id}",
                "select": "provider_id,key_hint,is_valid,created_at,updated_at",
                "order": "provider_id.asc",
            },
            access_token=access_token,
        )

    async def upsert_key(
        self,
        user_id: str,
        access_token: str,
        provider_id: str,
        encrypted_key: str,
        key_hint: str,
    ) -> dict[str, Any] | None:
        """Store or replace an encrypted BYOK key under `(user_id, provider_id)`."""
        rows = await self._client.upsert(
            "user_api_keys",
            json_body={
                "user_id": user_id,
                "provider_id": provider_id,
                "encrypted_key": encrypted_key,
                "key_hint": key_hint,
                "is_valid": True,
            },
            on_conflict="user_id,provider_id",
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def get_encrypted_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> dict[str, Any] | None:
        """Fetch an encrypted BYOK key record for internal server-side decryption."""
        rows = await self._client.select(
            "user_api_keys",
            params={
                "user_id": f"eq.{user_id}",
                "provider_id": f"eq.{provider_id}",
                "select": "provider_id,encrypted_key,is_valid",
            },
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> bool:
        """Delete the user's BYOK key for the given provider."""
        rows = await self._client.delete(
            "user_api_keys",
            params={
                "user_id": f"eq.{user_id}",
                "provider_id": f"eq.{provider_id}",
            },
            access_token=access_token,
        )
        return len(rows) > 0
