"""Shared contract loader backed by shared/schemas/contracts.json."""

from __future__ import annotations

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path


@dataclass(frozen=True, slots=True)
class Contracts:
    protocol_version: int
    app_version: str
    bind_host: str
    health_path: str
    ws_events_path: str
    ws_host_path: str
    ws_auth_type: str
    pipe_max_message_bytes: int
    error_codes: dict[str, int]
    wallpaper_types: tuple[str, ...]
    scaling_modes: tuple[str, ...]
    playback_states: tuple[str, ...]
    pause_reasons: tuple[str, ...]
    settings_defaults: dict[str, object]


def _default_contracts_path() -> Path:
    return Path(__file__).resolve().parents[3] / "shared" / "schemas" / "contracts.json"


@lru_cache(maxsize=1)
def load_contracts(path: Path | None = None) -> Contracts:
    target = path or _default_contracts_path()
    raw = json.loads(target.read_text(encoding="utf-8"))
    api = raw["api"]
    ws = raw["ws"]
    pipe = raw["pipe"]
    return Contracts(
        protocol_version=int(raw["protocolVersion"]),
        app_version=str(raw["appVersion"]),
        bind_host=str(api["bindHost"]),
        health_path=str(api["healthPath"]),
        ws_events_path=str(ws["eventsPath"]),
        ws_host_path=str(ws["hostPath"]),
        ws_auth_type=str(ws["authType"]),
        pipe_max_message_bytes=int(pipe["maxMessageBytes"]),
        error_codes={str(k): int(v) for k, v in raw["errorCodes"].items()},
        wallpaper_types=tuple(str(v) for v in raw["wallpaperTypes"]),
        scaling_modes=tuple(str(v) for v in raw["scalingModes"]),
        playback_states=tuple(str(v) for v in raw["playbackStates"]),
        pause_reasons=tuple(str(v) for v in raw["pauseReasons"]),
        settings_defaults=dict(raw["settingsDefaults"]),
    )
