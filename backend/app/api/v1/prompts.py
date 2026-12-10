"""Saved Prompts API endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.library import (
    SavedPromptCreateRequest,
    SavedPromptResponse,
    SavedPromptUpdateRequest,
)
from app.services.library_service import LibraryService

router = APIRouter(prefix="/prompts")


def get_library_service() -> LibraryService:
    """Provide a LibraryService instance (overridable in tests)."""
    return LibraryService()


@router.get("", response_model=list[SavedPromptResponse])
async def list_prompts(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> list[SavedPromptResponse]:
    """List saved prompts owned by the authenticated user."""
    return await service.list_prompts(current_user)


@router.post(
    "",
    response_model=SavedPromptResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_prompt(
    payload: SavedPromptCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> SavedPromptResponse:
    """Create a saved prompt."""
    return await service.create_prompt(current_user, payload)


@router.patch("/{prompt_id}", response_model=SavedPromptResponse)
async def update_prompt(
    prompt_id: str,
    payload: SavedPromptUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> SavedPromptResponse:
    """Update a saved prompt."""
    return await service.update_prompt(current_user, prompt_id, payload)


@router.delete("/{prompt_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_prompt(
    prompt_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> Response:
    """Delete a saved prompt."""
    await service.delete_prompt(current_user, prompt_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
