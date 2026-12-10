"""Lightweight document text extraction for PDF, DOCX, CSV, and TXT files."""

import csv
import io
from typing import Any

from docx import Document as DocxDocument
from pypdf import PdfReader

ALLOWED_MIME_TYPES: frozenset[str] = frozenset(
    {
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/csv",
        "text/plain",
    }
)


class DocumentParseError(Exception):
    """Raised when a document cannot be parsed or yields no extractable text."""


def _parse_pdf(file_bytes: bytes, filename: str) -> list[dict[str, Any]]:
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
    except Exception as exc:
        raise DocumentParseError("Failed to read PDF file.") from exc

    sections: list[dict[str, Any]] = []
    for page_num, page in enumerate(reader.pages, start=1):
        try:
            raw = page.extract_text() or ""
        except Exception:
            raw = ""
        text = raw.strip()
        if text:
            sections.append(
                {
                    "text": text,
                    "metadata": {"page": page_num, "source": filename},
                }
            )
    return sections


def _parse_docx(file_bytes: bytes, filename: str) -> list[dict[str, Any]]:
    try:
        doc = DocxDocument(io.BytesIO(file_bytes))
    except Exception as exc:
        raise DocumentParseError("Failed to read DOCX file.") from exc

    blocks: list[str] = []
    for para in doc.paragraphs:
        cleaned = para.text.strip()
        if cleaned:
            blocks.append(cleaned)

    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                blocks.append(" | ".join(cells))

    combined = "\n\n".join(blocks).strip()
    if not combined:
        return []
    return [
        {
            "text": combined,
            "metadata": {"page": None, "source": filename},
        }
    ]


def _parse_csv(file_bytes: bytes, filename: str) -> list[dict[str, Any]]:
    decoded = file_bytes.decode("utf-8", errors="replace")
    reader = csv.reader(io.StringIO(decoded))
    rows = [
        [cell.strip() for cell in row]
        for row in reader
        if any(cell.strip() for cell in row)
    ]
    if not rows:
        return []

    headers = rows[0]
    lines: list[str] = ["Columns: " + " | ".join(headers)]
    for idx, row in enumerate(rows[1:], start=1):
        pairs = [
            f"{headers[col_i] if col_i < len(headers) and headers[col_i] else f'col_{col_i + 1}'}: {val}"
            for col_i, val in enumerate(row)
            if val
        ]
        if pairs:
            lines.append(f"Row {idx}: " + "; ".join(pairs))

    combined = "\n".join(lines).strip()
    if not combined:
        return []
    return [
        {
            "text": combined,
            "metadata": {"page": None, "source": filename},
        }
    ]


def _parse_txt(file_bytes: bytes, filename: str) -> list[dict[str, Any]]:
    text = file_bytes.decode("utf-8", errors="replace").strip()
    if not text:
        return []
    return [
        {
            "text": text,
            "metadata": {"page": None, "source": filename},
        }
    ]


def extract_text(
    file_bytes: bytes, mime_type: str, filename: str
) -> list[dict[str, Any]]:
    """Extract structured text sections from supported document bytes."""
    if mime_type not in ALLOWED_MIME_TYPES:
        raise DocumentParseError(f"Unsupported MIME type '{mime_type}'.")

    if not file_bytes:
        raise DocumentParseError("Uploaded file is empty.")

    if mime_type == "application/pdf":
        sections = _parse_pdf(file_bytes, filename)
    elif (
        mime_type
        == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ):
        sections = _parse_docx(file_bytes, filename)
    elif mime_type == "text/csv":
        sections = _parse_csv(file_bytes, filename)
    else:
        sections = _parse_txt(file_bytes, filename)

    if not sections:
        raise DocumentParseError("No extractable text found in document.")
    return sections
