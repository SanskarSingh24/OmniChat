"""Smoke and health endpoint tests for OmniChat API."""

from datetime import datetime

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_returns_service_links() -> None:
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {
        "service": "OmniChat API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }


def test_health_endpoint_returns_ok() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "omnichat-api"
    assert payload["python_version"] == "3.12"
    assert payload["version"] == "1.1.0"
    assert payload["environment"] == "development"
    # Verify timestamp is valid ISO-8601 UTC string
    parsed = datetime.fromisoformat(payload["timestamp"])
    assert parsed.tzinfo is not None


def test_cors_allows_default_frontend_origin() -> None:
    response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_settings_support_comma_separated_and_vercel_wildcard() -> None:
    import re
    from app.core.config import Settings

    cfg = Settings(
        FRONTEND_URL="http://localhost:5173",
        CORS_ORIGINS="http://localhost:5173, https://*.vercel.app",
    )
    assert "http://localhost:5173" in cfg.cors_origins_list
    assert "https://*.vercel.app" not in cfg.cors_origins_list
    assert cfg.cors_origin_regex is not None
    assert re.match(cfg.cors_origin_regex, "https://omnichat-demo.vercel.app")
    assert not re.match(cfg.cors_origin_regex, "https://evil.example.com")
