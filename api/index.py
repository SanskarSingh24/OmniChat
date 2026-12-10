"""Vercel Serverless ASGI entrypoint re-exporting the FastAPI app."""

from pathlib import Path
import sys

_ROOT_DIR = Path(__file__).resolve().parent.parent
_BACKEND_DIR = _ROOT_DIR / "backend"

if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.main import app  # noqa: E402, F401
