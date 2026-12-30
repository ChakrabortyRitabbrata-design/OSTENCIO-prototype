"""Local rotating logging with secret token redaction."""

from __future__ import annotations

import logging
import re
from logging.handlers import RotatingFileHandler
from pathlib import Path

_BEARER_RE = re.compile(r"(?i)bearer\s+[A-Za-z0-9._\-~+/]+=*")
_REDACTED = "[REDACTED]"


class TokenRedactionFilter(logging.Filter):
    """Strips bearer tokens and the active runtime token from log records."""

    def __init__(self, secret_token: str) -> None:
        super().__init__()
        self._secret_token = secret_token

    def _scrub(self, value: str) -> str:
        scrubbed = _BEARER_RE.sub(f"Bearer {_REDACTED}", value)
        if self._secret_token and self._secret_token in scrubbed:
            scrubbed = scrubbed.replace(self._secret_token, _REDACTED)
        return scrubbed

    def filter(self, record: logging.LogRecord) -> bool:
        msg = record.getMessage()
        scrubbed = self._scrub(msg)
        if scrubbed != msg:
            record.msg = scrubbed
            record.args = ()
        return True


def configure_logging(log_dir: Path, secret_token: str) -> logging.Logger:
    logger = logging.getLogger("ostencio")
    logger.setLevel(logging.INFO)
    logger.handlers.clear()
    logger.propagate = False

    formatter = logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
    redaction_filter = TokenRedactionFilter(secret_token)

    try:
        log_dir.mkdir(parents=True, exist_ok=True)
        file_handler = RotatingFileHandler(
            log_dir / "backend.log",
            maxBytes=2 * 1024 * 1024,
            backupCount=3,
            encoding="utf-8",
        )
        file_handler.setFormatter(formatter)
        file_handler.addFilter(redaction_filter)
        logger.addHandler(file_handler)
    except OSError:
        # Fall back to stderr only if the log directory is not writable.
        pass

    stream_handler = logging.StreamHandler()
    stream_handler.setFormatter(formatter)
    stream_handler.addFilter(redaction_filter)
    logger.addHandler(stream_handler)

    return logger
