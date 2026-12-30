"""Tests for GET /api/health."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_returns_ok_with_valid_token(
    client: TestClient,
    auth_headers: dict[str, str],
) -> None:
    response = client.get("/api/health", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "version": "0.1.0",
        "protocol_version": 1,
    }


def test_health_requires_token(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 401
    body = response.json()
    assert body["error"]["code"] == "UNAUTHORIZED"


def test_health_rejects_wrong_token(client: TestClient) -> None:
    response = client.get("/api/health", headers={"Authorization": "Bearer wrong-token"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "UNAUTHORIZED"
