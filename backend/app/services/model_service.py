"""Service layer for provider metadata and unified model registry listing."""

from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.repositories.api_key_repository import ApiKeyRepository
from app.repositories.model_repository import ModelRepository
from app.repositories.user_repository import UserRepository
from app.schemas.models import ModelResponse, ProviderResponse
from app.services.api_key_service import ApiKeyService


class ModelService:
    """Computes provider key availability and unified mode-filtered model lists."""

    def __init__(
        self,
        model_repository: ModelRepository | None = None,
        api_key_repository: ApiKeyRepository | None = None,
        user_repository: UserRepository | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._model_repo = model_repository or ModelRepository()
        self._key_repo = api_key_repository or ApiKeyRepository()
        self._user_repo = user_repository or UserRepository()
        self._key_helper = ApiKeyService(
            repository=self._key_repo, settings=self._settings
        )

    async def _user_key_providers(self, user: AuthenticatedUser) -> set[str]:
        rows = await self._key_repo.list_keys(user.id, user.access_token)
        return {
            str(row["provider_id"])
            for row in rows
            if row.get("provider_id") and row.get("is_valid", True)
        }

    async def list_providers(
        self, user: AuthenticatedUser
    ) -> list[ProviderResponse]:
        """List enabled providers annotated with `has_user_key` and `has_platform_key`."""
        providers = await self._model_repo.list_providers(user.access_token)
        user_key_providers = await self._user_key_providers(user)

        results: list[ProviderResponse] = []
        for provider in providers:
            provider_id = str(provider["id"])
            access_mode = provider.get("access_mode")
            has_user_key = provider_id in user_key_providers
            has_platform_key = (
                access_mode == "cloud"
                and self._key_helper.get_platform_api_key(provider_id) is not None
            )
            results.append(
                ProviderResponse.model_validate(
                    {
                        **provider,
                        "has_user_key": has_user_key,
                        "has_platform_key": has_platform_key,
                    }
                )
            )
        return results

    async def list_models(self, user: AuthenticatedUser) -> list[ModelResponse]:
        """Return a single unified list of models filtered by user's `enabled_modes`."""
        profile = await self._user_repo.get_profile(user.id, user.access_token)
        raw_modes = profile.get("enabled_modes") if profile else None
        enabled_modes = (
            raw_modes
            if isinstance(raw_modes, list) and raw_modes
            else ["instant"]
        )
        allow_local = "local" in enabled_modes

        models = await self._model_repo.list_models(user.access_token)
        user_key_providers = await self._user_key_providers(user)

        results: list[ModelResponse] = []
        for model in models:
            access_mode = model.get("access_mode")
            if access_mode == "local" and not allow_local:
                continue

            provider_id = str(model["provider_id"])
            has_user_key = provider_id in user_key_providers
            has_platform_key = (
                access_mode == "cloud"
                and self._key_helper.get_platform_api_key(provider_id) is not None
            )
            requires_user_key = (
                access_mode == "cloud"
                and not has_user_key
                and not has_platform_key
            )

            results.append(
                ModelResponse.model_validate(
                    {
                        **model,
                        "requires_user_key": requires_user_key,
                    }
                )
            )
        return results
