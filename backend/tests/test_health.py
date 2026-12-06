import asyncio
from unittest.mock import MagicMock

import httpx

from app.core.database import get_db
from app.main import app


def _get(path: str) -> httpx.Response:
    async def _call() -> httpx.Response:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            return await client.get(path)

    return asyncio.run(_call())


def test_health_check() -> None:
    response = _get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness_check_success() -> None:
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        response = _get("/api/v1/ready")
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ready"
        assert body["database"] == "connected"
        assert body["redis"] in {"connected", "degraded"}
        mock_db.execute.assert_called_once()
    finally:
        app.dependency_overrides.clear()


def test_request_id_and_metrics_endpoint() -> None:
    response = _get("/api/v1/health")
    assert "x-request-id" in response.headers

    metrics_response = _get("/metrics")
    assert metrics_response.status_code == 200
    assert "minicimp_http_requests_total" in metrics_response.text


def test_dashboard_root_returns_html() -> None:
    response = _get("/")
    assert response.status_code == 200
    assert "Mini CIMP" in response.text
    assert "/assets/" in response.text


def test_dashboard_serves_built_vite_assets() -> None:
    import re

    root_response = _get("/")
    match = re.search(r'src="(/assets/[^"]+\.js)"', root_response.text)
    assert match is not None
    asset_response = _get(match.group(1))
    assert asset_response.status_code == 200
    assert "javascript" in asset_response.headers.get("content-type", "")


def test_readiness_check_db_failure() -> None:
    mock_db = MagicMock()
    mock_db.execute.side_effect = RuntimeError("db down")
    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        response = _get("/api/v1/ready")
        assert response.status_code == 503
        assert response.json()["status"] == "unavailable"
    finally:
        app.dependency_overrides.clear()
