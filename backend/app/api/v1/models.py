"""Unified AI provider and model registry endpoints."""

from fastapi import APIRouter, Depends

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.models import ModelResponse, ProviderResponse
from app.services.model_service import ModelService

router = APIRouter()


def get_model_service() -> ModelService:
    """Provide a ModelService instance (overridable in tests)."""
    return ModelService()


@router.get("/providers", response_model=list[ProviderResponse])
async def list_providers(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ModelService = Depends(get_model_service),
) -> list[ProviderResponse]:
    """Return enabled providers annotated with user and platform key availability."""
    return await service.list_providers(current_user)


@router.get("/models", response_model=list[ModelResponse])
async def list_models(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ModelService = Depends(get_model_service),
) -> list[ModelResponse]:
    """Return a single flat unified list of models filtered by user's enabled_modes."""
    return await service.list_models(current_user)
