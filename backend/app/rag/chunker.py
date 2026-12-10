"""Text chunking utilities preserving source and page metadata."""

from typing import Any

_SEPARATORS: tuple[str, ...] = ("\n\n", "\n", ". ", " ")


def _split_recursive(
    text: str,
    chunk_size: int,
    separators: tuple[str, ...] = _SEPARATORS,
) -> list[str]:
    """Split text into pieces <= `chunk_size` preferring natural boundaries."""
    cleaned = text.strip()
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    if not separators:
        return [
            cleaned[i : i + chunk_size].strip()
            for i in range(0, len(cleaned), chunk_size)
            if cleaned[i : i + chunk_size].strip()
        ]

    sep = separators[0]
    parts = cleaned.split(sep)
    if len(parts) == 1:
        return _split_recursive(cleaned, chunk_size, separators[1:])

    pieces: list[str] = []
    current = ""

    for part in parts:
        candidate = f"{current}{sep}{part}" if current else part
        if len(candidate) <= chunk_size:
            current = candidate
        else:
            if current:
                pieces.append(current.strip())
                current = ""
            if len(part) <= chunk_size:
                current = part
            else:
                pieces.extend(_split_recursive(part, chunk_size, separators[1:]))

    if current.strip():
        pieces.append(current.strip())
    return pieces


def _apply_overlap(pieces: list[str], chunk_size: int, chunk_overlap: int) -> list[str]:
    if chunk_overlap <= 0 or len(pieces) <= 1:
        return pieces

    overlapped: list[str] = [pieces[0]]
    for prev, curr in zip(pieces, pieces[1:]):
        tail = prev[-chunk_overlap:].lstrip()
        if tail and len(tail) + 1 + len(curr) <= chunk_size:
            overlapped.append(f"{tail} {curr}".strip())
        else:
            overlapped.append(curr)
    return overlapped


def chunk_sections(
    sections: list[dict[str, Any]],
    chunk_size: int = 1000,
    chunk_overlap: int = 150,
) -> list[dict[str, Any]]:
    """Split extracted sections into indexed chunks preserving metadata."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")

    effective_overlap = max(0, min(chunk_overlap, chunk_size // 2))
    chunks: list[dict[str, Any]] = []
    chunk_index = 0

    for section in sections:
        text = str(section.get("text", "")).strip()
        if not text:
            continue
        metadata = dict(section.get("metadata") or {})

        base_pieces = _split_recursive(text, chunk_size)
        final_pieces = _apply_overlap(base_pieces, chunk_size, effective_overlap)

        for piece in final_pieces:
            if not piece:
                continue
            chunks.append(
                {
                    "chunk_index": chunk_index,
                    "content": piece,
                    "metadata": dict(metadata),
                }
            )
            chunk_index += 1

    return chunks
