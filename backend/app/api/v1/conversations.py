"""Conversations and Messages API endpoints."""

from fastapi import APIRouter, Depends, Query, Response, status

from app.api.v1.projects import get_workspace_service
from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.workspace import (
    ConversationCreateRequest,
    ConversationResponse,
    ConversationUpdateRequest,
    MessageCreateRequest,
    MessageResponse,
)
from app.services.workspace_service import WorkspaceService

router = APIRouter(prefix="/conversations")


@router.get("", response_model=list[ConversationResponse])
async def list_conversations(
    project_id: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> list[ConversationResponse]:
    """List conversations owned by the authenticated user."""
    return await service.list_conversations(
        current_user,
        project_id=project_id,
        search=search,
        limit=limit,
    )


@router.post(
    "",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    payload: ConversationCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> ConversationResponse:
    """Create a new persistent conversation."""
    return await service.create_conversation(current_user, payload)


@router.get("/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> ConversationResponse:
    """Get a single conversation by ID."""
    return await service.get_conversation(current_user, conversation_id)


@router.patch("/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: str,
    payload: ConversationUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> ConversationResponse:
    """Update conversation title, project assignment, or active model."""
    return await service.update_conversation(
        current_user, conversation_id, payload
    )


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> Response:
    """Delete a conversation and its messages."""
    await service.delete_conversation(current_user, conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{conversation_id}/messages", response_model=list[MessageResponse])
async def list_messages(
    conversation_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> list[MessageResponse]:
    """List chronological messages for a conversation."""
    return await service.list_messages(current_user, conversation_id)


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_message(
    conversation_id: str,
    payload: MessageCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> MessageResponse:
    """Persist a message and auto-title/touch the parent conversation."""
    return await service.create_message(current_user, conversation_id, payload)
