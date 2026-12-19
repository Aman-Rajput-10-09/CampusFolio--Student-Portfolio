import pytest
from jose import JWTError

from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hashing_and_verification():
    raw = "StrongPass#2026"
    hashed = hash_password(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_jwt_create_and_decode():
    token = create_access_token({"sub": "user-123", "role": "student"})
    payload = decode_access_token(token)
    assert payload["sub"] == "user-123"
    assert payload["role"] == "student"
    assert "exp" in payload


def test_jwt_decode_invalid_token_raises():
    with pytest.raises(JWTError):
        decode_access_token("not-a-valid-token")
