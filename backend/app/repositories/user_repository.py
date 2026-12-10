"""Repository for reading and updating `public.profiles` via user-scoped RLS."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient

_ALLOWED_PROFILE_FIELDS = frozenset(
    {
        "display_name",
        "avatar_url",
        "selected_mode",
        "enabled_modes",
        "default_model",
        "privacy_mode",
        "onboarding_completed",
        "hide_getting_started_guide",
    }
)


class UserRepository:
    """Data-access layer for user profiles and preferences."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def get_profile(
        self, user_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single profile row using the user's JWT so RLS is enforced."""
        rows = await self._client.select(
            "profiles",
            params={"id": f"eq.{user_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_profile(
        self,
        user_id: str,
        access_token: str,
        payload: dict[str, Any],
    ) -> dict[str, Any] | None:
        """Update allowed profile columns using the user's JWT so RLS is enforced."""
        sanitized = {
            k: v for k, v in payload.items() if k in _ALLOWED_PROFILE_FIELDS
        }
        if not sanitized:
            return await self.get_profile(user_id, access_token)

        rows = await self._client.update(
            "profiles",
            params={"id": f"eq.{user_id}"},
            json_body=sanitized,
            access_token=access_token,
        )
        return rows[0] if rows else None
