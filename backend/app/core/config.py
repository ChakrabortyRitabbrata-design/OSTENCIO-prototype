"""Runtime configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from app.core.contracts import load_contracts

LOOPBACK_HOST = "127.0.0.1"
MIN_TOKEN_LENGTH = 32


def default_log_dir() -> Path:
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        return Path(local_app_data) / "OSTENCIO" / "logs"
    return Path.home() / ".ostencio" / "logs"


@dataclass(frozen=True, slots=True)
class BackendConfig:
    host: str
    port: int
    token: str = field(repr=False)
    allowed_hosts: frozenset[str]
    allowed_origins: frozenset[str]
    log_dir: Path
    parent_pid: int | None = None
    watch_stdin: bool = False

    def __post_init__(self) -> None:
        if self.host != LOOPBACK_HOST:
            raise ValueError(f"Backend must bind to {LOOPBACK_HOST}, got {self.host!r}")
        if not (1 <= self.port <= 65535):
            raise ValueError(f"Port must be between 1 and 65535, got {self.port}")
        if len(self.token) < MIN_TOKEN_LENGTH:
            raise ValueError(f"OSTENCIO_TOKEN must be at least {MIN_TOKEN_LENGTH} characters")


def load_config_from_env() -> BackendConfig:
    contracts = load_contracts()
    host = os.environ.get("OSTENCIO_HOST", contracts.bind_host).strip()
    raw_port = os.environ.get("OSTENCIO_PORT", "").strip()
    if not raw_port:
        raise ValueError("OSTENCIO_PORT environment variable is required")
    port = int(raw_port)

    token = os.environ.get("OSTENCIO_TOKEN", "").strip()
    if not token:
        raise ValueError("OSTENCIO_TOKEN environment variable is required")

    raw_parent_pid = os.environ.get("OSTENCIO_PARENT_PID", "").strip()
    parent_pid = int(raw_parent_pid) if raw_parent_pid else None
    if parent_pid is not None and parent_pid <= 0:
        raise ValueError("OSTENCIO_PARENT_PID must be a positive integer")

    watch_stdin = os.environ.get("OSTENCIO_WATCH_STDIN", "").strip() == "1"

    raw_log_dir = os.environ.get("OSTENCIO_LOG_DIR", "").strip()
    log_dir = Path(raw_log_dir) if raw_log_dir else default_log_dir()

    allowed_hosts = frozenset({LOOPBACK_HOST, f"{LOOPBACK_HOST}:{port}"})

    return BackendConfig(
        host=host,
        port=port,
        token=token,
        allowed_hosts=allowed_hosts,
        allowed_origins=frozenset(),
        log_dir=log_dir,
        parent_pid=parent_pid,
        watch_stdin=watch_stdin,
    )
