"""Shared pytest fixtures to keep unit tests isolated from local `.env` files."""

from collections.abc import Iterator

import pytest

from app.core.config import Settings, get_settings


@pytest.fixture(autouse=True)
def _isolate_settings_from_dotenv(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[None]:
    """Prevent `Settings()` from reading developer `.env` secrets during tests."""
    original_env_file = Settings.model_config.get("env_file")
    Settings.model_config["env_file"] = None
    for env_key in (
        "OPENROUTER_API_KEY",
        "GEMINI_API_KEY",
        "GROQ_API_KEY",
        "MISTRAL_API_KEY",
        "NVIDIA_API_KEY",
        "COHERE_API_KEY",
    ):
        monkeypatch.delenv(env_key, raising=False)
    get_settings.cache_clear()
    try:
        yield
    finally:
        Settings.model_config["env_file"] = original_env_file
        get_settings.cache_clear()
