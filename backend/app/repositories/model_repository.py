"""Repository for reading enabled providers and models from Supabase."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient


class ModelRepository:
    """User-scoped read access for `public.ai_providers` and `public.ai_models`."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def list_providers(self, access_token: str) -> list[dict[str, Any]]:
        """Fetch enabled AI providers."""
        return await self._client.select(
            "ai_providers",
            params={
                "is_enabled": "eq.true",
                "select": "*",
                "order": "id.asc",
            },
            access_token=access_token,
        )

    async def list_models(self, access_token: str) -> list[dict[str, Any]]:
        """Fetch enabled AI models."""
        return await self._client.select(
            "ai_models",
            params={
                "is_enabled": "eq.true",
                "select": "*",
                "order": "display_name.asc",
            },
            access_token=access_token,
        )
