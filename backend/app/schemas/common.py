"""Common API schemas aligned with shared/ and docs/05_BACKEND_SCHEMA.md."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict


class ApiErrorBody(BaseModel):
    model_config = ConfigDict(frozen=True)

    code: str
    message: str
    details: dict[str, Any] = {}


class ApiErrorResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    error: ApiErrorBody


class HealthResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    status: Literal["ok"]
    version: str
    protocol_version: int
