"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.core.contracts import load_contracts
from app.schemas.common import HealthResponse

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    contracts = load_contracts()
    return HealthResponse(
        status="ok",
        version=contracts.app_version,
        protocol_version=contracts.protocol_version,
    )
