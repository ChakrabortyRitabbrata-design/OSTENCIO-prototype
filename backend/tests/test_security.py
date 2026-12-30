"""Tests for Host, Origin, config, and token redaction security controls."""

from __future__ import annotations

import logging
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import BackendConfig
from app.core.logging import TokenRedactionFilter
from app.core.security import verify_bearer_token


def test_rejects_unexpected_host_header(
    client: TestClient,
    auth_headers: dict[str, str],
) -> None:
    headers = {**auth_headers, "Host": "evil.example.com"}
    response = client.get("/api/health", headers=headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "UNAUTHORIZED"


def test_rejects_unexpected_origin_header(
    client: TestClient,
    auth_headers: dict[str, str],
) -> None:
    headers = {**auth_headers, "Origin": "https://evil.example.com"}
    response = client.get("/api/health", headers=headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "UNAUTHORIZED"


def test_verify_bearer_token_edge_cases() -> None:
    secret = "s" * 32
    assert verify_bearer_token(f"Bearer {secret}", secret) is True
    assert verify_bearer_token(f"bearer {secret}", secret) is True
    assert verify_bearer_token(None, secret) is False
    assert verify_bearer_token("", secret) is False
    assert verify_bearer_token(f"Basic {secret}", secret) is False
    assert verify_bearer_token("Bearer ", secret) is False
    assert verify_bearer_token(f"Bearer {secret}x", secret) is False


def test_config_rejects_non_loopback_host(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match=r"127\.0\.0\.1"):
        BackendConfig(
            host="0.0.0.0",  # noqa: S104
            port=8000,
            token="t" * 32,
            allowed_hosts=frozenset({"0.0.0.0:8000"}),
            allowed_origins=frozenset(),
            log_dir=tmp_path,
        )


def test_config_rejects_short_token(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="at least 32"):
        BackendConfig(
            host="127.0.0.1",
            port=8000,
            token="short",
            allowed_hosts=frozenset({"127.0.0.1:8000"}),
            allowed_origins=frozenset(),
            log_dir=tmp_path,
        )


def test_token_never_appears_in_repr(tmp_path: Path) -> None:
    secret = "super-secret-" + "x" * 32
    cfg = BackendConfig(
        host="127.0.0.1",
        port=8000,
        token=secret,
        allowed_hosts=frozenset({"127.0.0.1:8000"}),
        allowed_origins=frozenset(),
        log_dir=tmp_path,
    )
    assert secret not in repr(cfg)


def test_logging_filter_redacts_token_and_bearer() -> None:
    secret = "my-runtime-secret-" + "z" * 24
    log_filter = TokenRedactionFilter(secret)
    record = logging.LogRecord(
        name="ostencio",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="Header Authorization: Bearer %s raw=%s",
        args=(secret, secret),
        exc_info=None,
    )
    assert log_filter.filter(record) is True
    rendered = record.getMessage()
    assert secret not in rendered
    assert "[REDACTED]" in rendered
