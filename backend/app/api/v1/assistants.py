"""Custom Assistants API endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.api.v1.prompts import get_library_service
from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.library import (
    CustomAssistantCreateRequest,
    CustomAssistantResponse,
    CustomAssistantUpdateRequest,
)
from app.services.library_service import LibraryService

router = APIRouter(prefix="/assistants")


@router.get("", response_model=list[CustomAssistantResponse])
async def list_assistants(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> list[CustomAssistantResponse]:
    """List custom assistants owned by the authenticated user."""
    return await service.list_assistants(current_user)


@router.post(
    "",
    response_model=CustomAssistantResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_assistant(
    payload: CustomAssistantCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> CustomAssistantResponse:
    """Create a custom assistant."""
    return await service.create_assistant(current_user, payload)


@router.patch("/{assistant_id}", response_model=CustomAssistantResponse)
async def update_assistant(
    assistant_id: str,
    payload: CustomAssistantUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> CustomAssistantResponse:
    """Update a custom assistant."""
    return await service.update_assistant(current_user, assistant_id, payload)


@router.delete("/{assistant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_assistant(
    assistant_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: LibraryService = Depends(get_library_service),
) -> Response:
    """Delete a custom assistant."""
    await service.delete_assistant(current_user, assistant_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
