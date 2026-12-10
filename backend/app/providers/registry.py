"""Cloud provider adapter registry."""

import httpx

from app.providers.base import BaseCloudProvider, ProviderError
from app.providers.gemini import GeminiProvider
from app.providers.groq import GroqProvider
from app.providers.openai_compat import OpenAICompatibleProvider
from app.providers.openrouter import OpenRouterProvider

_PROVIDER_CLASSES: dict[str, type[BaseCloudProvider]] = {
    "openrouter": OpenRouterProvider,
    "groq": GroqProvider,
    "gemini": GeminiProvider,
}

_OPENAI_COMPAT_PROVIDERS: dict[str, tuple[str, str]] = {
    "mistral": ("Mistral AI", "https://api.mistral.ai/v1/chat/completions"),
    "nvidia": ("NVIDIA NIM", "https://integrate.api.nvidia.com/v1/chat/completions"),
    "cohere": ("Cohere", "https://api.cohere.ai/compatibility/v1/chat/completions"),
}


def is_supported_cloud_provider(provider_id: str) -> bool:
    """Return True if a cloud provider adapter is registered."""
    return (
        provider_id in _PROVIDER_CLASSES
        or provider_id in _OPENAI_COMPAT_PROVIDERS
    )


def get_provider(
    provider_id: str,
    *,
    client: httpx.AsyncClient | None = None,
) -> BaseCloudProvider:
    """Instantiate a registered cloud provider adapter."""
    provider_cls = _PROVIDER_CLASSES.get(provider_id)
    if provider_cls is not None:
        return provider_cls(client=client)

    compat_spec = _OPENAI_COMPAT_PROVIDERS.get(provider_id)
    if compat_spec is not None:
        display_name, endpoint = compat_spec
        return OpenAICompatibleProvider(
            provider_id=provider_id,
            endpoint=endpoint,
            display_name=display_name,
            client=client,
        )

    raise ProviderError(
        provider_id=provider_id,
        status_code=None,
        category="model_unavailable",
        message=f"Unsupported cloud provider '{provider_id}'.",
        retryable=False,
    )
