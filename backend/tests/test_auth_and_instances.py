import asyncio

import httpx

from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_api_key,
    hash_password,
    verify_password,
)
from app.main import app


def test_password_hashing() -> None:
    hashed = hash_password("super-secret-123")
    assert hashed != "super-secret-123"
    assert verify_password("super-secret-123", hashed) is True
    assert verify_password("wrong-password", hashed) is False


def test_jwt_roundtrip() -> None:
    token = create_access_token(subject="user-123", role="user")
    payload = decode_access_token(token)
    assert payload["sub"] == "user-123"
    assert payload["role"] == "user"


def test_api_key_generation() -> None:
    raw, key_hash = generate_api_key()
    assert raw.startswith("fc_")
    assert len(key_hash) == 64


def test_instances_requires_auth() -> None:
    async def _call() -> httpx.Response:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            return await client.get("/api/v1/instances")

    response = asyncio.run(_call())
    assert response.status_code == 401
