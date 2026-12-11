"""Background work that is done again and again, each kind in a task of its own."""

from __future__ import annotations

import asyncio
import contextlib
import logging
from collections.abc import Awaitable, Callable

logger = logging.getLogger(__name__)


class Repeating:
    """Does *work* now and then, every *secs*, or sooner when told to."""

    def __init__(self, what: str, secs: float, work: Callable[[], Awaitable[None]]) -> None:
        self._what, self._secs, self._work = what, secs, work
        self._wake = asyncio.Event()
        self._task: asyncio.Task[None] | None = None

    def start(self) -> None:
        self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        if self._task is not None:
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task

    def soon(self) -> None:
        self._wake.set()

    async def _run(self) -> None:
        while True:
            self._wake.clear()
            try:
                await self._work()
            except Exception:  # it must not stop
                logger.exception("%s failed", self._what)
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(self._wake.wait(), self._secs)
