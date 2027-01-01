"""Password hashing and signed, expiring session tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time

from fastapi import HTTPException, status

from app.core.config import settings


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)
    return f"pbkdf2_sha256$600000${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str | None) -> bool:
    try:
        algorithm, rounds, salt, expected = (encoded or "").split("$")
        if algorithm != "pbkdf2_sha256" or not 100_000 <= int(rounds) <= 2_000_000:
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds))
        return hmac.compare_digest(actual, bytes.fromhex(expected))
    except (TypeError, ValueError):
        return False


def _key() -> bytes:
    if len(settings.auth_secret) < 32:
        raise HTTPException(status_code=503, detail="Authentication signing key is not configured")
    return settings.auth_secret.encode()


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def issue_token(role: str, username: str, *, session_id: str | None = None, expires_at: int | None = None) -> str:
    header = _b64(b'{"alg":"HS256","typ":"JWT"}')
    claims = {"sub": username, "role": role, "exp": expires_at if expires_at is not None else int(time.time()) + 3600}
    if session_id:
        claims["sid"] = session_id
    payload = _b64(json.dumps(claims, separators=(",", ":")).encode())
    signed = f"{header}.{payload}"
    return f"{signed}.{_b64(hmac.new(_key(), signed.encode(), hashlib.sha256).digest())}"


def verified_claims(token: str) -> dict:
    try:
        header, payload, signature = token.split(".")
        signed = f"{header}.{payload}"
        expected = _b64(hmac.new(_key(), signed.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(signature, expected):
            raise ValueError("signature")
        metadata = json.loads(base64.urlsafe_b64decode(header + "=" * (-len(header) % 4)))
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if metadata != {"alg": "HS256", "typ": "JWT"} or not isinstance(claims.get("exp"), int) or claims["exp"] <= time.time():
            raise ValueError("expired or invalid")
        if not isinstance(claims.get("sub"), str) or not claims["sub"] or not isinstance(claims.get("role"), str) or not claims["role"]:
            raise ValueError("claims")
        return claims
    except (ValueError, UnicodeDecodeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from None


def parse_token(token: str) -> tuple[str, str]:
    claims = verified_claims(token)
    return claims["role"], claims["sub"]
