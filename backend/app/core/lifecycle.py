"""Parent process watchdog so the backend exits if Electron dies."""

from __future__ import annotations

import ctypes
import logging
import os
import sys
import threading
import time
from collections.abc import Callable

_SYNCHRONIZE = 0x00100000
_WAIT_OBJECT_0 = 0x00000000
_WAIT_TIMEOUT = 0x00000102
_WAIT_FAILED = 0xFFFFFFFF


def _watch_parent_pid_windows(
    parent_pid: int,
    stop_event: threading.Event,
    on_parent_exit: Callable[[], None],
    logger: logging.Logger,
) -> None:
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(_SYNCHRONIZE, False, parent_pid)
    if not handle:
        logger.warning("Parent process %s already exited or inaccessible", parent_pid)
        on_parent_exit()
        return
    try:
        while not stop_event.is_set():
            result = kernel32.WaitForSingleObject(handle, 500)
            if result == _WAIT_TIMEOUT:
                continue
            if result in (_WAIT_OBJECT_0, _WAIT_FAILED):
                logger.info("Parent process %s exited; shutting down", parent_pid)
                on_parent_exit()
                return
    finally:
        kernel32.CloseHandle(handle)


def _watch_parent_pid_posix(
    parent_pid: int,
    stop_event: threading.Event,
    on_parent_exit: Callable[[], None],
    logger: logging.Logger,
) -> None:
    while not stop_event.is_set():
        try:
            os.kill(parent_pid, 0)
        except OSError:
            logger.info("Parent process %s exited; shutting down", parent_pid)
            on_parent_exit()
            return
        time.sleep(0.5)


def start_parent_watchdog(
    *,
    parent_pid: int | None,
    watch_stdin: bool,
    on_parent_exit: Callable[[], None],
    logger: logging.Logger,
) -> threading.Event:
    """Start daemon threads that invoke on_parent_exit when the parent terminates."""
    stop_event = threading.Event()

    if parent_pid is not None:
        target = _watch_parent_pid_windows if sys.platform == "win32" else _watch_parent_pid_posix
        pid_thread = threading.Thread(
            target=target,
            args=(parent_pid, stop_event, on_parent_exit, logger),
            name="parent-pid-watchdog",
            daemon=True,
        )
        pid_thread.start()

    if watch_stdin:

        def _watch_stdin() -> None:
            try:
                while not stop_event.is_set():
                    chunk = sys.stdin.buffer.read(1)
                    if chunk == b"":
                        logger.info("Parent stdin closed; shutting down")
                        on_parent_exit()
                        return
            except (OSError, ValueError):
                if not stop_event.is_set():
                    logger.info("Parent stdin unavailable; shutting down")
                    on_parent_exit()

        stdin_thread = threading.Thread(
            target=_watch_stdin,
            name="parent-stdin-watchdog",
            daemon=True,
        )
        stdin_thread.start()

    return stop_event
