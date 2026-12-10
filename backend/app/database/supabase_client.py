"""Async Supabase PostgREST & Storage client using httpx with explicit RLS and service-role modes."""

import logging
from typing import Any
from urllib.parse import quote

import httpx
from fastapi import HTTPException, status

from app.core.config import Settings, get_settings

logger = logging.getLogger("omnichat.database.supabase")


class SupabaseRestClient:
    """Lightweight async PostgREST client against `{SUPABASE_URL}/rest/v1`."""

    def __init__(self, settings: Settings | None = None, timeout: float = 10.0) -> None:
        self._settings = settings or get_settings()
        self._timeout = timeout

    def _base_rest_url(self) -> str:
        if not self._settings.SUPABASE_URL:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "error": {
                        "code": "supabase_not_configured",
                        "message": "Supabase URL is not configured.",
                    }
                },
            )
        return f"{self._settings.SUPABASE_URL.rstrip('/')}/rest/v1"

    def _build_headers(
        self,
        *,
        access_token: str | None = None,
        use_service_role: bool = False,
        extra_headers: dict[str, str] | None = None,
    ) -> dict[str, str]:
        if use_service_role:
            service_key = self._settings.SUPABASE_SERVICE_ROLE_KEY
            if not service_key:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail={
                        "error": {
                            "code": "supabase_not_configured",
                            "message": "Supabase service role key is not configured.",
                        }
                    },
                )
            headers = {
                "apikey": service_key,
                "Authorization": f"Bearer {service_key}",
            }
        else:
            anon_key = self._settings.SUPABASE_ANON_KEY
            if not anon_key or not access_token:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE
                    if not anon_key
                    else status.HTTP_401_UNAUTHORIZED,
                    detail={
                        "error": {
                            "code": "supabase_not_configured"
                            if not anon_key
                            else "invalid_or_expired_token",
                            "message": "Supabase anonymous key is not configured."
                            if not anon_key
                            else "Missing user access token.",
                        }
                    },
                )
            headers = {
                "apikey": anon_key,
                "Authorization": f"Bearer {access_token}",
            }

        headers["Accept"] = "application/json"
        headers["Content-Type"] = "application/json"
        if extra_headers:
            headers.update(extra_headers)
        return headers

    async def request(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        json_body: dict[str, Any] | list[dict[str, Any]] | None = None,
        access_token: str | None = None,
        use_service_role: bool = False,
        extra_headers: dict[str, str] | None = None,
    ) -> Any:
        """Execute an authenticated PostgREST request without logging credentials."""
        url = f"{self._base_rest_url()}/{table.lstrip('/')}"
        headers = self._build_headers(
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers=extra_headers,
        )

        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                response = await client.request(
                    method=method.upper(),
                    url=url,
                    params=params,
                    json=json_body,
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            logger.error("Supabase PostgREST timeout on %s %s", method.upper(), table)
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail={
                    "error": {
                        "code": "database_timeout",
                        "message": "Database request timed out.",
                    }
                },
            ) from exc
        except httpx.HTTPError as exc:
            logger.error("Supabase PostgREST transport error on %s %s", method.upper(), table)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "database_unreachable",
                        "message": "Unable to reach database service.",
                    }
                },
            ) from exc

        if response.status_code >= 400:
            logger.warning(
                "Supabase PostgREST error %s on %s %s",
                response.status_code,
                method.upper(),
                table,
            )
            if response.status_code in (401, 403):
                raise HTTPException(
                    status_code=response.status_code,
                    detail={
                        "error": {
                            "code": "database_access_denied",
                            "message": "Database authorization failed.",
                        }
                    },
                )
            if response.status_code == 400:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "error": {
                            "code": "database_bad_request",
                            "message": "Invalid database query or payload.",
                        }
                    },
                )
            if response.status_code == 404:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "error": {
                            "code": "resource_not_found",
                            "message": "Requested resource was not found.",
                        }
                    },
                )
            if response.status_code == 409:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "error": {
                            "code": "resource_conflict",
                            "message": "Database constraint conflict.",
                        }
                    },
                )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "database_error",
                        "message": "Database request failed.",
                    }
                },
            )

        if not response.content:
            return None
        return response.json()

    async def select(
        self,
        table: str,
        *,
        params: dict[str, str] | None = None,
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> list[dict[str, Any]]:
        """Select rows from a PostgREST table."""
        data = await self.request(
            "GET",
            table,
            params=params,
            access_token=access_token,
            use_service_role=use_service_role,
        )
        return data if isinstance(data, list) else []

    async def insert(
        self,
        table: str,
        *,
        json_body: dict[str, Any] | list[dict[str, Any]],
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> list[dict[str, Any]]:
        """Insert one or more rows into a PostgREST table and return representations."""
        data = await self.request(
            "POST",
            table,
            json_body=json_body,
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers={"Prefer": "return=representation"},
        )
        return data if isinstance(data, list) else []

    async def update(
        self,
        table: str,
        *,
        params: dict[str, str],
        json_body: dict[str, Any],
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> list[dict[str, Any]]:
        """Update matching rows in a PostgREST table and return representations."""
        data = await self.request(
            "PATCH",
            table,
            params=params,
            json_body=json_body,
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers={"Prefer": "return=representation"},
        )
        return data if isinstance(data, list) else []

    async def upsert(
        self,
        table: str,
        *,
        json_body: dict[str, Any],
        on_conflict: str,
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> list[dict[str, Any]]:
        """Upsert a row in a PostgREST table and return representations."""
        data = await self.request(
            "POST",
            table,
            params={"on_conflict": on_conflict},
            json_body=json_body,
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers={
                "Prefer": "resolution=merge-duplicates,return=representation"
            },
        )
        return data if isinstance(data, list) else []

    async def delete(
        self,
        table: str,
        *,
        params: dict[str, str],
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> list[dict[str, Any]]:
        """Delete matching rows in a PostgREST table and return deleted rows."""
        data = await self.request(
            "DELETE",
            table,
            params=params,
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers={"Prefer": "return=representation"},
        )
        return data if isinstance(data, list) else []

    async def rpc(
        self,
        function_name: str,
        payload: dict[str, Any],
        access_token: str | None = None,
        *,
        use_service_role: bool = False,
    ) -> Any:
        """Invoke a PostgreSQL RPC function via `{SUPABASE_URL}/rest/v1/rpc/{function_name}`."""
        return await self.request(
            "POST",
            f"rpc/{function_name.lstrip('/')}",
            json_body=payload,
            access_token=access_token,
            use_service_role=use_service_role,
        )

    async def count(
        self,
        table: str,
        *,
        params: dict[str, str] | None = None,
        access_token: str | None = None,
        use_service_role: bool = False,
    ) -> int:
        """Return exact row count for a PostgREST table using `Prefer: count=exact`."""
        url = f"{self._base_rest_url()}/{table.lstrip('/')}"
        headers = self._build_headers(
            access_token=access_token,
            use_service_role=use_service_role,
            extra_headers={"Prefer": "count=exact"},
        )
        query_params = {"select": "id", "limit": "1", **(params or {})}
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.get(url, params=query_params, headers=headers)
        if response.status_code >= 400:
            logger.warning(
                "Supabase PostgREST count error %s on %s",
                response.status_code,
                table,
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "database_error",
                        "message": "Database count query failed.",
                    }
                },
            )
        content_range = response.headers.get("content-range", "")
        if "/" in content_range:
            total_part = content_range.split("/")[-1].strip()
            if total_part.isdigit():
                return int(total_part)
        data = response.json()
        return len(data) if isinstance(data, list) else 0

    def _base_storage_url(self) -> str:
        if not self._settings.SUPABASE_URL:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "error": {
                        "code": "supabase_not_configured",
                        "message": "Supabase URL is not configured.",
                    }
                },
            )
        return f"{self._settings.SUPABASE_URL.rstrip('/')}/storage/v1/object"

    async def download_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> bytes:
        """Download bytes from Supabase Storage using the user's JWT so RLS applies."""
        safe_path = quote(storage_path.lstrip("/"), safe="/")
        url = f"{self._base_storage_url()}/{quote(bucket, safe='')}/{safe_path}"
        headers = self._build_headers(access_token=access_token)
        headers.pop("Content-Type", None)
        headers["Accept"] = "*/*"

        try:
            async with httpx.AsyncClient(timeout=max(self._timeout, 30.0)) as client:
                response = await client.get(url, headers=headers)
        except httpx.TimeoutException as exc:
            logger.error("Supabase Storage download timeout for path=%s", storage_path)
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail={
                    "error": {
                        "code": "storage_timeout",
                        "message": "Timed out downloading document from storage.",
                    }
                },
            ) from exc
        except httpx.HTTPError as exc:
            logger.error("Supabase Storage transport error on download")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "storage_unreachable",
                        "message": "Unable to reach Supabase Storage.",
                    }
                },
            ) from exc

        if response.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "error": {
                        "code": "storage_object_not_found",
                        "message": "Uploaded document was not found in storage.",
                    }
                },
            )
        if response.status_code >= 400:
            logger.warning("Supabase Storage download failed with HTTP %s", response.status_code)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "storage_download_failed",
                        "message": "Failed to download document from storage.",
                    }
                },
            )
        return response.content

    async def delete_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> None:
        """Best-effort delete of an object in Supabase Storage using the user's JWT."""
        safe_path = quote(storage_path.lstrip("/"), safe="/")
        url = f"{self._base_storage_url()}/{quote(bucket, safe='')}/{safe_path}"
        headers = self._build_headers(access_token=access_token)
        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                resp = await client.delete(url, headers=headers)
                if resp.status_code >= 400 and resp.status_code != 404:
                    logger.warning(
                        "Non-fatal Storage delete returned HTTP %s", resp.status_code
                    )
        except Exception as exc:
            logger.warning(
                "Non-fatal Storage delete failure: %s", type(exc).__name__
            )
