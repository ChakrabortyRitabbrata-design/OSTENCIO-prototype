"""Shared pytest fixtures."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.app_factory import create_app
from app.core.config import BackendConfig

TEST_TOKEN = "test-token-" + "a" * 32


@pytest.fixture
def backend_config(tmp_path: Path) -> BackendConfig:
    return BackendConfig(
        host="127.0.0.1",
        port=47831,
        token=TEST_TOKEN,
        allowed_hosts=frozenset({"testserver", "127.0.0.1", "127.0.0.1:47831"}),
        allowed_origins=frozenset(),
        log_dir=tmp_path / "logs",
    )


@pytest.fixture
def client(backend_config: BackendConfig) -> TestClient:
    app = create_app(backend_config)
    return TestClient(app)


@pytest.fixture
def auth_headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {TEST_TOKEN}"}
