"""User profile and preferences API routes."""

from fastapi import APIRouter, Depends

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.user import (
    UserPreferencesResponse,
    UserPreferencesUpdateRequest,
    UserProfileResponse,
    UserProfileUpdateRequest,
)
from app.services.user_service import UserService

router = APIRouter(prefix="/users")


def get_user_service() -> UserService:
    """Provide a UserService instance (overridable in tests)."""
    return UserService()


@router.get("/me", response_model=UserProfileResponse)
async def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> UserProfileResponse:
    """Return the authenticated user's profile."""
    return await user_service.get_profile(current_user)


@router.patch("/me", response_model=UserProfileResponse)
async def update_my_profile(
    payload: UserProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> UserProfileResponse:
    """Update the authenticated user's display name or avatar URL."""
    return await user_service.update_profile(current_user, payload)


@router.get("/me/preferences", response_model=UserPreferencesResponse)
async def get_my_preferences(
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> UserPreferencesResponse:
    """Return the authenticated user's mode, privacy, and onboarding preferences."""
    return await user_service.get_preferences(current_user)


@router.patch("/me/preferences", response_model=UserPreferencesResponse)
async def update_my_preferences(
    payload: UserPreferencesUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> UserPreferencesResponse:
    """Update preferences and enforce OmniChat's unified mode rules."""
    return await user_service.update_preferences(current_user, payload)
