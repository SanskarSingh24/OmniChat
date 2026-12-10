"""Projects API endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.workspace import (
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)
from app.services.workspace_service import WorkspaceService

router = APIRouter(prefix="/projects")


def get_workspace_service() -> WorkspaceService:
    """Provide a WorkspaceService instance (overridable in tests)."""
    return WorkspaceService()


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> list[ProjectResponse]:
    """List projects owned by the authenticated user."""
    return await service.list_projects(current_user)


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_project(
    payload: ProjectCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> ProjectResponse:
    """Create a new workspace project."""
    return await service.create_project(current_user, payload)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> ProjectResponse:
    """Update an existing workspace project."""
    return await service.update_project(current_user, project_id, payload)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WorkspaceService = Depends(get_workspace_service),
) -> Response:
    """Delete a workspace project."""
    await service.delete_project(current_user, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
