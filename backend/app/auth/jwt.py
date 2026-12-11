"""Supabase JWT verification via asymmetric JWKS."""

from dataclasses import dataclass
from functools import lru_cache
import logging

import jwt
from fastapi import HTTPException, status
from jwt import PyJWKClient

from app.core.config import get_settings

logger = logging.getLogger("omnichat.auth.jwt")


@dataclass(frozen=True, slots=True)
class AuthenticatedUser:
    """Verified Supabase user identity extracted from a Bearer JWT."""

    id: str
    email: str | None
    access_token: str
    display_name: str | None = None
    avatar_url: str | None = None


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    """Return a cached PyJWKClient for the given Supabase JWKS endpoint."""
    return PyJWKClient(jwks_url, cache_keys=True)


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={
            "error": {
                "code": "invalid_or_expired_token",
                "message": "Invalid or expired authentication token.",
            }
        },
        headers={"WWW-Authenticate": "Bearer"},
    )


def verify_supabase_jwt(token: str) -> AuthenticatedUser:
    """Verify a Supabase JWT using asymmetric JWKS (ES256 / RS256) and standard claims."""
    if not token or not token.strip():
        raise _unauthorized()

    settings = get_settings()
    if not settings.SUPABASE_URL:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "error": {
                    "code": "supabase_not_configured",
                    "message": "Authentication service is not configured.",
                }
            },
        )

    base_url = settings.SUPABASE_URL.rstrip("/")
    jwks_url = f"{base_url}/auth/v1/.well-known/jwks.json"
    expected_issuer = f"{base_url}/auth/v1"

    try:
        jwk_client = _get_jwk_client(jwks_url)
        signing_key = jwk_client.get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=expected_issuer,
            leeway=30,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
    except jwt.PyJWTError as exc:
        logger.debug("Supabase JWT verification failed: %s", type(exc).__name__)
        raise _unauthorized() from exc
    except Exception as exc:
        logger.warning("JWKS key resolution error: %s", type(exc).__name__)
        raise _unauthorized() from exc

    user_id = payload.get("sub")
    if not isinstance(user_id, str) or not user_id.strip():
        raise _unauthorized()

    raw_email = payload.get("email")
    email = raw_email if isinstance(raw_email, str) else None

    display_name: str | None = None
    avatar_url: str | None = None
    raw_meta = payload.get("user_metadata")
    if isinstance(raw_meta, dict):
        for key in (
            "display_name",
            "full_name",
            "name",
            "user_name",
            "preferred_username",
        ):
            candidate = raw_meta.get(key)
            if isinstance(candidate, str) and candidate.strip():
                display_name = candidate.strip()[:100]
                break

        for avatar_key in ("avatar_url", "picture"):
            candidate_avatar = raw_meta.get(avatar_key)
            if isinstance(candidate_avatar, str) and candidate_avatar.strip():
                avatar_url = candidate_avatar.strip()[:2048]
                break

    return AuthenticatedUser(
        id=user_id,
        email=email,
        access_token=token,
        display_name=display_name,
        avatar_url=avatar_url,
    )
