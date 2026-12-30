"""Tests verifying backend contracts match shared/schemas/contracts.json."""

from __future__ import annotations

from app.core.contracts import load_contracts


def test_contracts_load_expected_defaults() -> None:
    contracts = load_contracts()
    assert contracts.protocol_version == 1
    assert contracts.bind_host == "127.0.0.1"
    assert contracts.health_path == "/api/health"
    assert contracts.ws_events_path == "/ws/events"
    assert contracts.ws_host_path == "/ws/host"
    assert contracts.pipe_max_message_bytes == 65536
    assert contracts.error_codes["UNAUTHORIZED"] == 401
    assert contracts.settings_defaults["muted"] is True
    assert contracts.settings_defaults["default_scaling"] == "fill"
