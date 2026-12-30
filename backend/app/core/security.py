"""HTTP security middleware enforcing Host, Origin, and Bearer token checks."""

from __future__ import annotations

import hmac
from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

from app.schemas.common import ApiErrorBody, ApiErrorResponse


def _error_response(status_code: int, code: str, message: str) -> JSONResponse:
    payload = ApiErrorResponse(
        error=ApiErrorBody(code=code, message=message, details={})
    ).model_dump()
    return JSONResponse(status_code=status_code, content=payload)


def verify_bearer_token(authorization_header: str | None, expected_token: str) -> bool:
    if not authorization_header:
        return False
    parts = authorization_header.split(" ", 1)
    if len(parts) != 2:
        return False
    scheme, provided_token = parts
    if scheme.lower() != "bearer" or not provided_token:
        return False
    return hmac.compare_digest(provided_token.encode("utf-8"), expected_token.encode("utf-8"))


class LocalAuthMiddleware(BaseHTTPMiddleware):
    """Rejects unexpected Host/Origin headers and unauthenticated requests."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        token: str,
        allowed_hosts: frozenset[str],
        allowed_origins: frozenset[str],
    ) -> None:
        super().__init__(app)
        self._token = token
        self._allowed_hosts = frozenset(h.lower() for h in allowed_hosts)
        self._allowed_origins = frozenset(o.lower() for o in allowed_origins)

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        host = request.headers.get("host", "").strip().lower()
        if not host or host not in self._allowed_hosts:
            return _error_response(403, "UNAUTHORIZED", "Unexpected Host header.")

        origin = request.headers.get("origin")
        if origin is not None and origin.strip().lower() not in self._allowed_origins:
            return _error_response(403, "UNAUTHORIZED", "Unexpected Origin header.")

        authorization = request.headers.get("authorization")
        if not verify_bearer_token(authorization, self._token):
            return _error_response(
                401,
                "UNAUTHORIZED",
                "Invalid or missing authentication token.",
            )

        return await call_next(request)
