"""The log of what AI, searches and AI agents asked and were answered (the pipeline's
pipeline/tracing.py), for kb's admins: the levels' runs too, which only kb-api's key reaches.

kb-ui's Activity page reads it here when the installation has levels; kb's administrators
(AI Management) alone may, whatever spaces they belong to.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Query

from kb_api.asking import Asks
from kb_api.errors import not_allowed, not_found

router = APIRouter(prefix="/v1")


def _admin(ask: Asks) -> None:
    if not ask.access.kb_admin:
        raise not_allowed()


@router.get("/activity")
async def runs(
    ask: Asks,
    kind: str = Query("", max_length=32),
    status: str = Query("", max_length=16),
    project: str = Query("", max_length=64),
    doc_id: str = Query("", max_length=64),
    actor: str = Query("", max_length=128),
    agent: str = Query("", max_length=128),
    words: str = Query("", max_length=200),
    interaction_id: int | None = Query(None),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> dict[str, Any]:
    """Runs, newest first."""
    _admin(ask)
    given = {
        "kind": kind, "status": status, "project": project, "doc_id": doc_id, "actor": actor,
        "agent": agent, "words": words,
    }  # fmt: skip
    params: dict[str, Any] = {k: v for k, v in given.items() if v}
    if interaction_id is not None:
        params["interaction_id"] = interaction_id
    return await ask.kb.pipeline.traces({**params, "limit": limit, "offset": offset})


@router.get("/activity/{run_id}")
async def run(run_id: str, ask: Asks) -> dict[str, Any]:
    """A run with its steps."""
    _admin(ask)
    return _found(await ask.kb.pipeline.trace(_id(run_id)))


@router.get("/activity/{run_id}/steps/{step_id}")
async def step(run_id: str, step_id: int, ask: Asks) -> dict[str, Any]:
    """A step with its whole texts."""
    _admin(ask)
    return _found(await ask.kb.pipeline.trace(_id(run_id), step_id))


def _id(run_id: str) -> str:
    if not run_id or len(run_id) > 64 or not all(c.isalnum() or c in "_.:-" for c in run_id):
        raise not_found()
    return run_id


def _found(answer: dict[str, Any] | None) -> dict[str, Any]:
    if answer is None:
        raise not_found()
    return answer
