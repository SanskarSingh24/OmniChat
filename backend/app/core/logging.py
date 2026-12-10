"""Structured standard-library logging configuration with secret redaction."""

import logging
import re
import sys
from datetime import datetime, timezone

_SECRET_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(Bearer\s+)[A-Za-z0-9._\-]+", re.IGNORECASE),
    re.compile(r"(apikey\s*[=:]\s*)[^\s,;\"']+", re.IGNORECASE),
    re.compile(r"\b(?:sk-or-v1-|sk-|gsk_|AIza)[A-Za-z0-9_\-]{8,}"),
)


def _redact_secrets(text: str) -> str:
    """Mask common credential and API key patterns from log output."""
    sanitized = text
    for pattern in _SECRET_PATTERNS:
        sanitized = pattern.sub(
            lambda m: f"{m.group(1)}[REDACTED]" if m.lastindex else "[REDACTED]",
            sanitized,
        )
    return sanitized


class SecretRedactionFilter(logging.Filter):
    """Filter that prevents API keys or bearer tokens from reaching log handlers."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _redact_secrets(record.msg)
        if record.args:
            if isinstance(record.args, tuple):
                record.args = tuple(
                    _redact_secrets(arg) if isinstance(arg, str) else arg
                    for arg in record.args
                )
            elif isinstance(record.args, dict):
                record.args = {
                    k: _redact_secrets(v) if isinstance(v, str) else v
                    for k, v in record.args.items()
                }
        return True


class ISO8601Formatter(logging.Formatter):
    """Formatter emitting UTC ISO-8601 timestamps, level, logger name, and message."""

    def formatTime(self, record: logging.LogRecord, datefmt: str | None = None) -> str:
        dt = datetime.fromtimestamp(record.created, tz=timezone.utc)
        return dt.isoformat()


def configure_logging(level: int = logging.INFO) -> None:
    """Configure root logging with ISO timestamps and secret redaction."""
    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    formatter = ISO8601Formatter(
        fmt="%(asctime)s | %(levelname)s | %(name)s | %(message)s"
    )

    if not root_logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(formatter)
        handler.addFilter(SecretRedactionFilter())
        root_logger.addHandler(handler)
    else:
        for handler in root_logger.handlers:
            handler.setFormatter(formatter)
            if not any(isinstance(f, SecretRedactionFilter) for f in handler.filters):
                handler.addFilter(SecretRedactionFilter())
