"""kb-api's background loop. What a round does is tested where it matters
(test_kb_api_spaces.py, test_kb_api_documents.py, test_kb_api_leavers.py)."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from typing import Any

import pytest

from kb_api import worker as worker_module
from kb_api.errors import unavailable
from kb_api.worker import Worker


class _Db:
    async def run(self, _work: Any) -> None:
        return None


class _Identity:
    client = None

    def on_event(self, _listener: Any) -> None:
        return None


def _worker() -> Worker:
    return Worker(_Db(), _Identity(), None)  # type: ignore[arg-type]


def _rounds(
    monkeypatch: pytest.MonkeyPatch, *results: bool | Exception
) -> tuple[Worker, list[float], Callable[[int], Awaitable[None]]]:
    """A worker whose rounds end with *results* (then nothing to do); when each began."""
    worker, began, left = _worker(), [], list(results)
    another = asyncio.Event()

    async def _round() -> bool:
        began.append(asyncio.get_running_loop().time())
        another.set()
        result = left.pop(0) if left else False
        if isinstance(result, Exception):
            raise result
        return result

    async def _until(count: int) -> None:
        async with asyncio.timeout(5):
            while len(began) < count:
                another.clear()
                await another.wait()

    monkeypatch.setattr(worker, "round", _round)
    return worker, began, _until


def test_it_goes_on_while_something_is_unfinished(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(worker_module, "BUSY_SECS", 0.01)
    monkeypatch.setattr(worker_module, "IDLE_SECS", 3600.0)
    worker, began, until = _rounds(monkeypatch, True, RuntimeError("a bug"), True, False)

    async def _go() -> None:
        worker.start()
        await until(4)
        await asyncio.sleep(0.05)
        assert len(began) == 4  # idle now
        worker.wake()
        await until(5)
        worker._on_event({"kind": "binding.removed"})
        await until(6)
        await worker.stop()

    asyncio.run(_go())


def test_a_failing_step_is_tried_less_and_less_often(monkeypatch: pytest.MonkeyPatch) -> None:
    clock = 100.0
    monkeypatch.setattr(worker_module.time, "monotonic", lambda: clock)
    worker, tried = _worker(), []

    async def _step() -> None:
        tried.append(clock)
        if clock < 200:
            raise unavailable("It")

    async def _go() -> None:
        nonlocal clock
        while clock < 300:
            await worker._try("step", _step)
            clock += 1
        await worker._try("another", _step)

    asyncio.run(_go())
    waits = [b - a for a, b in zip(tried, tried[1:], strict=False)]
    assert waits[:6] == [2, 4, 8, 16, 32, 64]
    # Once it worked, it is done whenever it is due.
    assert set(waits[6:-1]) == {1}


def test_the_longest_wait(monkeypatch: pytest.MonkeyPatch) -> None:
    worker = _worker()

    async def _fails() -> None:
        raise RuntimeError("a bug")

    for _ in range(20):
        worker._later = {k: (0.0, w) for k, (_, w) in worker._later.items()}
        asyncio.run(worker._try("step", _fails))
    assert worker._later["step"][1] == worker_module.RETRY_MAX_SECS
