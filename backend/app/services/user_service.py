"""Business logic for user profiles and inference preferences."""

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    UserPreferencesResponse,
    UserPreferencesUpdateRequest,
    UserProfileResponse,
    UserProfileUpdateRequest,
)


class UserService:
    """Orchestrates profile and preference operations with server-side invariants."""

    def __init__(self, repository: UserRepository | None = None) -> None:
        self._repo = repository or UserRepository()

    @staticmethod
    def _not_found() -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {
                    "code": "profile_not_found",
                    "message": "User profile not found.",
                }
            },
        )

    async def get_profile(self, user: AuthenticatedUser) -> UserProfileResponse:
        """Retrieve the authenticated user's profile with OAuth metadata fallbacks."""
        row = await self._repo.get_profile(user.id, user.access_token)
        if not row:
            raise self._not_found()

        enriched = dict(row)
        if not enriched.get("email") and user.email:
            enriched["email"] = user.email
        if not enriched.get("display_name") and user.display_name:
            enriched["display_name"] = user.display_name
        if not enriched.get("avatar_url") and user.avatar_url:
            enriched["avatar_url"] = user.avatar_url

        return UserProfileResponse.model_validate(enriched)

    async def update_profile(
        self,
        user: AuthenticatedUser,
        request: UserProfileUpdateRequest,
    ) -> UserProfileResponse:
        """Update allowed profile metadata fields (`display_name`, `avatar_url`)."""
        updates = request.model_dump(exclude_unset=True)
        row = await self._repo.update_profile(user.id, user.access_token, updates)
        if not row:
            raise self._not_found()
        return UserProfileResponse.model_validate(row)

    async def get_preferences(
        self, user: AuthenticatedUser
    ) -> UserPreferencesResponse:
        """Retrieve the authenticated user's mode, privacy, and onboarding settings."""
        row = await self._repo.get_profile(user.id, user.access_token)
        if not row:
            raise self._not_found()
        return UserPreferencesResponse.model_validate(row)

    async def update_preferences(
        self,
        user: AuthenticatedUser,
        request: UserPreferencesUpdateRequest,
    ) -> UserPreferencesResponse:
        """Update preferences while enforcing OmniChat's mode-unlocking rules."""
        updates = request.model_dump(exclude_unset=True)

        selected_mode = updates.get("selected_mode")
        if selected_mode == "local":
            updates["enabled_modes"] = ["local", "instant"]
        elif selected_mode == "instant":
            updates["enabled_modes"] = ["instant"]

        row = await self._repo.update_profile(user.id, user.access_token, updates)
        if not row:
            raise self._not_found()
        return UserPreferencesResponse.model_validate(row)
