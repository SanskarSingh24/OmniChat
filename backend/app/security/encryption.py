"""AES-256-GCM encryption utilities for Bring Your Own Key (BYOK) credentials."""

import base64
import binascii
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

_NONCE_BYTES = 12
_KEY_BYTES = 32


class EncryptionConfigError(RuntimeError):
    """Raised when the master ENCRYPTION_KEY is missing or malformed."""


class DecryptionError(RuntimeError):
    """Raised when ciphertext decryption or authentication fails."""


def load_encryption_key(key_b64: str | None) -> bytes:
    """Decode a base64 or urlsafe-base64 key and validate 32-byte (256-bit) length."""
    if not key_b64 or not key_b64.strip():
        raise EncryptionConfigError("ENCRYPTION_KEY is not configured.")

    normalized = key_b64.strip().replace("-", "+").replace("_", "/")
    padding = "=" * (-len(normalized) % 4)
    try:
        key = base64.b64decode(normalized + padding, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise EncryptionConfigError("ENCRYPTION_KEY must be valid base64.") from exc

    if len(key) != _KEY_BYTES:
        raise EncryptionConfigError(
            "ENCRYPTION_KEY must decode to exactly 32 bytes (256 bits)."
        )
    return key


def encrypt_secret(plaintext: str, key_b64: str) -> str:
    """Encrypt a UTF-8 secret with AES-256-GCM using a fresh 12-byte random nonce."""
    key = load_encryption_key(key_b64)
    nonce = os.urandom(_NONCE_BYTES)
    aesgcm = AESGCM(key)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)
    return base64.urlsafe_b64encode(nonce + ciphertext).decode("ascii")


def decrypt_secret(token: str, key_b64: str) -> str:
    """Decrypt an AES-256-GCM token produced by `encrypt_secret`."""
    key = load_encryption_key(key_b64)
    if not token or not token.strip():
        raise DecryptionError("Encrypted secret token is empty.")

    token_str = token.strip()
    padding = "=" * (-len(token_str) % 4)
    try:
        raw = base64.urlsafe_b64decode(token_str + padding)
    except (binascii.Error, ValueError) as exc:
        raise DecryptionError("Encrypted secret token is malformed.") from exc

    if len(raw) <= _NONCE_BYTES:
        raise DecryptionError("Encrypted secret token is truncated.")

    nonce = raw[:_NONCE_BYTES]
    ciphertext = raw[_NONCE_BYTES:]

    try:
        plaintext_bytes = AESGCM(key).decrypt(nonce, ciphertext, None)
        return plaintext_bytes.decode("utf-8")
    except (InvalidTag, ValueError, UnicodeDecodeError) as exc:
        raise DecryptionError("Failed to decrypt or authenticate secret.") from exc


def build_key_hint(secret: str) -> str:
    """Return only the last 4 characters prefixed with `...`, or `****` if shorter."""
    cleaned = secret.strip()
    if len(cleaned) < 4:
        return "****"
    return f"...{cleaned[-4:]}"
