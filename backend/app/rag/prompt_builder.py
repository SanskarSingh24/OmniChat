"""Deterministic RAG prompt and numbered citation builder."""

from app.providers.base import ChatMessage
from app.schemas.documents import CitationItem, RetrievedChunk

_MAX_EXCERPT_LEN = 220


def _build_excerpt(text: str, max_len: int = _MAX_EXCERPT_LEN) -> str:
    """Collapse whitespace and cap snippet length cleanly."""
    normalized = " ".join(text.split())
    if len(normalized) <= max_len:
        return normalized
    cutoff = normalized[: max_len - 3].rstrip()
    return f"{cutoff}..."


def build_rag_context(
    chunks: list[RetrievedChunk],
) -> tuple[str, list[CitationItem]]:
    """Build a grounded system instruction and 1-based numbered citation list."""
    if not chunks:
        return "", []

    citations: list[CitationItem] = []
    source_blocks: list[str] = []

    for idx, chunk in enumerate(chunks, start=1):
        raw_page = chunk.metadata.get("page") if isinstance(chunk.metadata, dict) else None
        page = raw_page if isinstance(raw_page, int) else None
        location_label = (
            f"Page {page}" if page is not None else f"Chunk {chunk.chunk_index + 1}"
        )

        citation = CitationItem(
            index=idx,
            chunk_id=chunk.chunk_id,
            document_id=chunk.document_id,
            filename=chunk.filename,
            chunk_index=chunk.chunk_index,
            page=page,
            similarity=round(float(chunk.similarity), 4),
            excerpt=_build_excerpt(chunk.content),
        )
        citations.append(citation)

        source_blocks.append(
            f"[{idx}] {chunk.filename} ({location_label})\n{chunk.content.strip()}"
        )

    rag_system_prompt = (
        "You have access to excerpts from the user's attached documents below.\n"
        "Follow these grounding rules strictly:\n"
        "1. Answer using the provided document excerpts whenever they are relevant.\n"
        "2. Cite supporting sources inline using bracketed numbers like [1], [2], etc. "
        "matching the numbered excerpts below.\n"
        "3. If the attached documents do not contain enough information to answer "
        "a question, explicitly state that the documents do not cover it instead of "
        "fabricating facts.\n\n"
        "Document Excerpts:\n"
        + "\n\n".join(source_blocks)
    )

    return rag_system_prompt, citations


def inject_rag_context(
    messages: list[ChatMessage], rag_system_prompt: str
) -> list[ChatMessage]:
    """Return a new message list with `rag_system_prompt` merged or prepended."""
    if not rag_system_prompt:
        return list(messages)

    if messages and messages[0].role == "system":
        merged_system = ChatMessage(
            role="system",
            content=f"{messages[0].content}\n\n{rag_system_prompt}",
        )
        return [merged_system, *messages[1:]]

    return [
        ChatMessage(role="system", content=rag_system_prompt),
        *messages,
    ]
