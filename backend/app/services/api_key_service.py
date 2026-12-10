"""Service layer for encrypted BYOK key management and provider key resolution."""

import logging

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.repositories.api_key_repository import ApiKeyRepository
from app.schemas.keys import (
    ApiKeyMetadataResponse,
    ApiKeyUpsertRequest,
    BYOKProviderId,
)
from app.security.encryption import (
    DecryptionError,
    EncryptionConfigError,
    build_key_hint,
    decrypt_secret,
    encrypt_secret,
)

logger = logging.getLogger("omnichat.services.api_key")


class ApiKeyService:
    """Manages AES-256-GCM BYOK encryption, persistence, and key resolution."""

    def __init__(
        self,
        repository: ApiKeyRepository | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._repo = repository or ApiKeyRepository()
        self._settings = settings or get_settings()

    def get_platform_api_key(self, provider_id: str) -> str | None:
        """Return configured platform-level fallback key for a cloud provider, if any."""
        mapping = {
            "openrouter": self._settings.OPENROUTER_API_KEY,
            "gemini": self._settings.GEMINI_API_KEY,
            "groq": self._settings.GROQ_API_KEY,
            "mistral": self._settings.MISTRAL_API_KEY,
            "nvidia": self._settings.NVIDIA_API_KEY,
            "cohere": self._settings.COHERE_API_KEY,
        }
        raw = mapping.get(provider_id)
        return raw.strip() if isinstance(raw, str) and raw.strip() else None

    async def list_keys(
        self, user: AuthenticatedUser
    ) -> list[ApiKeyMetadataResponse]:
        """List non-sensitive metadata for the user's stored BYOK keys."""
        rows = await self._repo.list_keys(user.id, user.access_token)
        return [ApiKeyMetadataResponse.model_validate(row) for row in rows]

    async def upsert_key(
        self,
        user: AuthenticatedUser,
        provider_id: BYOKProviderId,
        request: ApiKeyUpsertRequest,
    ) -> ApiKeyMetadataResponse:
        """Encrypt the incoming API key with AES-256-GCM and upsert metadata."""
        try:
            encrypted = encrypt_secret(
                request.api_key, self._settings.ENCRYPTION_KEY or ""
            )
        except EncryptionConfigError as exc:
            logger.error("BYOK encryption configuration error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "error": {
                        "code": "encryption_not_configured",
                        "message": "Server encryption key is not configured.",
                    }
                },
            ) from exc

        hint = build_key_hint(request.api_key)
        row = await self._repo.upsert_key(
            user_id=user.id,
            access_token=user.access_token,
            provider_id=provider_id,
            encrypted_key=encrypted,
            key_hint=hint,
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "key_upsert_failed",
                        "message": "Unable to save API key metadata.",
                    }
                },
            )
        return ApiKeyMetadataResponse.model_validate(row)

    async def delete_key(
        self, user: AuthenticatedUser, provider_id: BYOKProviderId
    ) -> None:
        """Delete the user's stored BYOK key for the given provider."""
        await self._repo.delete_key(user.id, user.access_token, provider_id)

    async def resolve_provider_api_key(
        self,
        user_id: str,
        access_token: str,
        provider_id: str,
    ) -> str | None:
        """Resolve user's decrypted BYOK key first, falling back to platform env key."""
        record = await self._repo.get_encrypted_key(user_id, access_token, provider_id)
        if (
            record
            and record.get("is_valid", True)
            and isinstance(record.get("encrypted_key"), str)
            and self._settings.ENCRYPTION_KEY
        ):
            try:
                return decrypt_secret(
                    record["encrypted_key"], self._settings.ENCRYPTION_KEY
                )
            except (DecryptionError, EncryptionConfigError):
                logger.warning(
                    "Failed to decrypt stored BYOK key for provider=%s",
                    provider_id,
                )

        return self.get_platform_api_key(provider_id)
