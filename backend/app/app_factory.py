"""FastAPI application factory."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.api.health import router as health_router
from app.core.config import BackendConfig
from app.core.contracts import load_contracts
from app.core.security import LocalAuthMiddleware
from app.schemas.common import ApiErrorBody, ApiErrorResponse


def _build_error_json(status_code: int, code: str, message: str) -> JSONResponse:
    payload = ApiErrorResponse(
        error=ApiErrorBody(code=code, message=message, details={})
    ).model_dump()
    return JSONResponse(status_code=status_code, content=payload)


def create_app(config: BackendConfig) -> FastAPI:
    contracts = load_contracts()
    app = FastAPI(
        title="OSTENCIO Backend",
        version=contracts.app_version,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    app.add_middleware(
        LocalAuthMiddleware,
        token=config.token,
        allowed_hosts=config.allowed_hosts,
        allowed_origins=config.allowed_origins,
    )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        code = "NOT_FOUND" if exc.status_code == 404 else "VALIDATION_ERROR"
        message = str(exc.detail) if exc.detail else "Request failed."
        return _build_error_json(exc.status_code, code, message)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request,
        _exc: RequestValidationError,
    ) -> JSONResponse:
        return _build_error_json(422, "VALIDATION_ERROR", "Invalid request payload.")

    app.include_router(health_router)
    return app
