"""Unit tests for AES-256-GCM BYOK encryption utilities."""

import base64
import os

import pytest

from app.security.encryption import (
    DecryptionError,
    EncryptionConfigError,
    build_key_hint,
    decrypt_secret,
    encrypt_secret,
    load_encryption_key,
)


def _make_b64_key(urlsafe: bool = True) -> str:
    raw = os.urandom(32)
    return (
        base64.urlsafe_b64encode(raw).decode("ascii")
        if urlsafe
        else base64.b64encode(raw).decode("ascii")
    )


def test_load_encryption_key_supports_standard_and_urlsafe_base64() -> None:
    urlsafe_key = _make_b64_key(urlsafe=True)
    standard_key = _make_b64_key(urlsafe=False)

    assert len(load_encryption_key(urlsafe_key)) == 32
    assert len(load_encryption_key(standard_key)) == 32


def test_load_encryption_key_rejects_missing_or_wrong_length() -> None:
    with pytest.raises(EncryptionConfigError):
        load_encryption_key(None)

    with pytest.raises(EncryptionConfigError):
        load_encryption_key("   ")

    short_key = base64.urlsafe_b64encode(b"too-short").decode("ascii")
    with pytest.raises(EncryptionConfigError):
        load_encryption_key(short_key)

    with pytest.raises(EncryptionConfigError):
        load_encryption_key("!!!not-base64!!!")


def test_encrypt_and_decrypt_round_trip_with_unique_nonces() -> None:
    key = _make_b64_key()
    secret = "gsk_super_secret_api_key_12345"

    token_one = encrypt_secret(secret, key)
    token_two = encrypt_secret(secret, key)

    assert token_one != token_two
    assert secret not in token_one
    assert decrypt_secret(token_one, key) == secret
    assert decrypt_secret(token_two, key) == secret


def test_decrypt_rejects_tampered_ciphertext_or_wrong_key() -> None:
    key = _make_b64_key()
    other_key = _make_b64_key()
    token = encrypt_secret("AIzaSyDummySecretValue9876", key)

    raw = bytearray(base64.urlsafe_b64decode(token))
    raw[-1] ^= 0xFF
    tampered = base64.urlsafe_b64encode(bytes(raw)).decode("ascii")

    with pytest.raises(DecryptionError):
        decrypt_secret(tampered, key)

    with pytest.raises(DecryptionError):
        decrypt_secret(token, other_key)


def test_build_key_hint() -> None:
    assert build_key_hint("sk-or-v1-abcdef1234") == "...1234"
    assert build_key_hint("  abcd  ") == "...abcd"
    assert build_key_hint("abc") == "****"
    assert build_key_hint("") == "****"
