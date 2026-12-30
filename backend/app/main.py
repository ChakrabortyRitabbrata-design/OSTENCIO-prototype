"""CLI entry point for the OSTENCIO local backend."""

from __future__ import annotations

import signal
import sys
from types import FrameType

import uvicorn

from app.app_factory import create_app
from app.core.config import load_config_from_env
from app.core.lifecycle import start_parent_watchdog
from app.core.logging import configure_logging


def main() -> int:
    try:
        config = load_config_from_env()
    except ValueError as exc:
        print(f"Configuration error: {exc}", file=sys.stderr, flush=True)
        return 2

    logger = configure_logging(config.log_dir, config.token)
    app = create_app(config)

    uvicorn_config = uvicorn.Config(
        app=app,
        host=config.host,
        port=config.port,
        log_level="warning",
        access_log=False,
        server_header=False,
        date_header=False,
    )
    server = uvicorn.Server(uvicorn_config)

    def request_shutdown() -> None:
        server.should_exit = True

    def _signal_handler(signum: int, _frame: FrameType | None) -> None:
        logger.info("Received signal %s; shutting down", signum)
        request_shutdown()

    signal.signal(signal.SIGTERM, _signal_handler)
    signal.signal(signal.SIGINT, _signal_handler)

    stop_event = start_parent_watchdog(
        parent_pid=config.parent_pid,
        watch_stdin=config.watch_stdin,
        on_parent_exit=request_shutdown,
        logger=logger,
    )

    logger.info("Starting backend on %s:%s", config.host, config.port)
    try:
        server.run()
    finally:
        stop_event.set()
        logger.info("Backend stopped")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
