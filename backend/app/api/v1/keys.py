"""BYOK API key management endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.keys import (
    ApiKeyMetadataResponse,
    ApiKeyUpsertRequest,
    BYOKProviderId,
)
from app.services.api_key_service import ApiKeyService

router = APIRouter(prefix="/keys")


def get_api_key_service() -> ApiKeyService:
    """Provide an ApiKeyService instance (overridable in tests)."""
    return ApiKeyService()


@router.get("", response_model=list[ApiKeyMetadataResponse])
async def list_my_api_keys(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ApiKeyService = Depends(get_api_key_service),
) -> list[ApiKeyMetadataResponse]:
    """List non-sensitive BYOK metadata for the authenticated user."""
    return await service.list_keys(current_user)


@router.put("/{provider_id}", response_model=ApiKeyMetadataResponse)
async def upsert_my_api_key(
    provider_id: BYOKProviderId,
    payload: ApiKeyUpsertRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ApiKeyService = Depends(get_api_key_service),
) -> ApiKeyMetadataResponse:
    """Encrypt and store (or replace) a BYOK API key for the specified provider."""
    return await service.upsert_key(current_user, provider_id, payload)


@router.delete("/{provider_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_api_key(
    provider_id: BYOKProviderId,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ApiKeyService = Depends(get_api_key_service),
) -> Response:
    """Delete the authenticated user's BYOK key for the specified provider."""
    await service.delete_key(current_user, provider_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
