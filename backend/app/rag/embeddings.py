"""768-dim embedding service with Gemini primary and deterministic pure-Python fallback."""

import hashlib
import logging
import math
import re
from typing import Any

import httpx

from app.services.api_key_service import ApiKeyService

logger = logging.getLogger("omnichat.rag.embeddings")

EMBEDDING_DIM = 768
_GEMINI_EMBED_MODEL = "models/gemini-embedding-001"
_GEMINI_BATCH_URL = (
    "https://generativelanguage.googleapis.com/v1beta/"
    "models/gemini-embedding-001:batchEmbedContents"
)
_GEMINI_SINGLE_URL = (
    "https://generativelanguage.googleapis.com/v1beta/"
    "models/gemini-embedding-001:embedContent"
)
_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _l2_normalize(vec: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    if norm <= 0.0:
        return [0.0] * len(vec)
    return [v / norm for v in vec]


def hash_embed_text(text: str, dim: int = EMBEDDING_DIM) -> list[float]:
    """Deterministic L2-normalized hashed token + char-trigram projection."""
    vec = [0.0] * dim
    lowered = text.lower().strip()
    if not lowered:
        return vec

    features: list[tuple[str, float]] = []
    tokens = _TOKEN_RE.findall(lowered)
    for tok in tokens:
        features.append((f"w:{tok}", 2.0))
        padded = f"<{tok}>"
        if len(padded) >= 3:
            for i in range(len(padded) - 2):
                features.append((f"c:{padded[i : i + 3]}", 1.0))

    if not features:
        features.append((f"raw:{lowered[:64]}", 1.0))

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "big") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[idx] += sign * weight

    return _l2_normalize(vec)


def format_pgvector(vec: list[float]) -> str:
    """Serialize a float vector into PostgreSQL pgvector text literal `[0.123456,...]`."""
    return "[" + ",".join(f"{v:.6f}" for v in vec) + "]"


class EmbeddingService:
    """Generates 768-dim embeddings via Gemini API or pure-Python local hash fallback."""

    def __init__(
        self,
        *,
        api_key_service: ApiKeyService | None = None,
        http_client: httpx.AsyncClient | None = None,
        timeout: float = 20.0,
    ) -> None:
        self._api_key_service = api_key_service or ApiKeyService()
        self._http_client = http_client
        self._timeout = timeout

    async def _post_json(
        self, url: str, headers: dict[str, str], payload: dict[str, Any]
    ) -> dict[str, Any]:
        if self._http_client is not None:
            resp = await self._http_client.post(url, headers=headers, json=payload)
        else:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data if isinstance(data, dict) else {}

    async def _embed_with_gemini_batch(
        self, texts: list[str], api_key: str
    ) -> list[list[float]]:
        headers = {
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        }
        vectors: list[list[float]] = []
        batch_size = 50
        for start in range(0, len(texts), batch_size):
            batch = texts[start : start + batch_size]
            payload = {
                "requests": [
                    {
                        "model": _GEMINI_EMBED_MODEL,
                        "content": {"parts": [{"text": text}]},
                        "outputDimensionality": EMBEDDING_DIM,
                    }
                    for text in batch
                ]
            }
            data = await self._post_json(_GEMINI_BATCH_URL, headers, payload)
            embeddings = data.get("embeddings")
            if not isinstance(embeddings, list) or len(embeddings) != len(batch):
                raise ValueError("Unexpected Gemini batchEmbedContents response")
            for item in embeddings:
                values = item.get("values") if isinstance(item, dict) else None
                if not isinstance(values, list) or len(values) != EMBEDDING_DIM:
                    raise ValueError("Unexpected Gemini embedding dimension")
                vectors.append([float(v) for v in values])
        return vectors

    async def _embed_with_gemini_single(
        self, text: str, api_key: str
    ) -> list[float]:
        headers = {
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        }
        payload = {
            "model": _GEMINI_EMBED_MODEL,
            "content": {"parts": [{"text": text}]},
            "outputDimensionality": EMBEDDING_DIM,
        }
        data = await self._post_json(_GEMINI_SINGLE_URL, headers, payload)
        emb = data.get("embedding")
        values = emb.get("values") if isinstance(emb, dict) else None
        if not isinstance(values, list) or len(values) != EMBEDDING_DIM:
            raise ValueError("Unexpected Gemini embedContent response")
        return [float(v) for v in values]

    async def embed_texts(
        self,
        texts: list[str],
        *,
        user_id: str,
        access_token: str,
    ) -> tuple[list[list[float]], str]:
        """Embed chunk texts and return `(vectors, embedding_mode)`."""
        if not texts:
            return [], "local_hash"

        gemini_key = await self._api_key_service.resolve_provider_api_key(
            user_id, access_token, "gemini"
        )
        if gemini_key:
            try:
                vectors = await self._embed_with_gemini_batch(texts, gemini_key)
                return vectors, "gemini"
            except Exception as exc:
                logger.warning(
                    "Gemini batch embedding failed (%s); falling back to local_hash",
                    type(exc).__name__,
                )

        return [hash_embed_text(t, EMBEDDING_DIM) for t in texts], "local_hash"

    async def embed_query(
        self,
        query: str,
        *,
        user_id: str,
        access_token: str,
    ) -> tuple[list[float], str]:
        """Embed a single search query and return `(vector, embedding_mode)`."""
        gemini_key = await self._api_key_service.resolve_provider_api_key(
            user_id, access_token, "gemini"
        )
        if gemini_key:
            try:
                vec = await self._embed_with_gemini_single(query, gemini_key)
                return vec, "gemini"
            except Exception as exc:
                logger.warning(
                    "Gemini query embedding failed (%s); falling back to local_hash",
                    type(exc).__name__,
                )

        return hash_embed_text(query, EMBEDDING_DIM), "local_hash"
