"""The log of AI, search and tool requests (pipeline/tracing.py): read by kb-ui's Activity.

The ordinary key (kb-ui's) is shown the runs it could see the work of: none a level made.
kb-api's key is shown every run; kb-api lets only kb's admins read them (kb_api/activity.py).
kb-api also records here what it does itself: an AI agent's call of a tool, its checks of a
reading, and erases what an entry or a file left in the log when the pipeline has no document
of it.
"""

from __future__ import annotations

import logging
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from pipeline import levels, tracing
from pipeline.api import AuthDep, _ledger_factory_from_app, request_actor

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

_ID = r"^[A-Za-z0-9_.:-]{1,64}$"


def _ledger(request: Request) -> Any:
    factory = _ledger_factory_from_app(request)
    if factory is None:
        raise HTTPException(status_code=503, detail="the log needs the ledger")
    return factory


@router.get("/traces")
def list_traces(
    request: Request,
    _auth: AuthDep,
    kind: str = Query(""),
    status: str = Query(""),
    project: str = Query(""),
    doc_id: str = Query(""),
    actor: str = Query(""),
    agent: str = Query(""),
    words: str = Query("", max_length=200),
    interaction_id: int | None = Query(None),
    limit: int = Query(50),
    offset: int = Query(0),
) -> dict[str, Any]:
    """Runs, newest first."""
    return tracing.list_runs(
        _ledger(request),
        levels=levels.by_levels_key(),
        kind=kind,
        status=status,
        project=project,
        doc_id=doc_id,
        actor=actor,
        agent=agent,
        words=words,
        interaction_id=interaction_id,
        limit=limit,
        offset=offset,
    )


class RetentionChange(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # None: the deployment's (KB_TRACE_RETENTION_DAYS) again.
    retention_days: int | None = Field(default=None, ge=1, le=tracing.RETENTION_MAX_DAYS)


def _retention(request: Request) -> dict[str, Any]:
    from pipeline.settings_store import load_rows

    factory = _ledger(request)
    deployment = int(request.app.state.config.trace_retention_days)
    saved = load_rows(factory, [tracing.RETENTION_KEY]).get(tracing.RETENTION_KEY)
    return {
        "retention_days": tracing.retention_days(factory, deployment),
        "deployment_days": deployment,
        "source": "console" if saved else "deployment",
    }


@router.get("/traces/settings")
def trace_settings(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """How long runs are kept, and whose setting that is."""
    return _retention(request)


@router.put("/traces/settings")
def change_trace_settings(
    change: RetentionChange, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    """Keep runs so many days; the next sweep (within six hours) deletes older ones."""
    tracing.save_retention_days(_ledger(request), change.retention_days, request_actor() or "admin")
    return _retention(request)


@router.get("/traces/{run_id}")
def get_trace(run_id: str, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """A run and its steps, their texts in previews."""
    found = tracing.get_run(_ledger(request), run_id, levels=levels.by_levels_key())
    if found is None:
        raise HTTPException(status_code=404, detail="no such run")
    return found


@router.get("/traces/{run_id}/steps/{step_id}")
def get_trace_step(run_id: str, step_id: int, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """A step with its whole texts: a model's call with its prompts and its answer."""
    found = tracing.get_step(_ledger(request), run_id, step_id, levels=levels.by_levels_key())
    if found is None:
        raise HTTPException(status_code=404, detail="no such step")
    return found


class GivenRef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project: str | None = Field(default=None, max_length=64)
    doc_id: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")
    external_id: str | None = Field(default=None, max_length=200)


class GivenRun(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=_ID)
    kind: Literal["agent_tool", "search", "entry_reading", "reading_test"]
    title: str = Field(default="", max_length=300)
    project: str | None = Field(default=None, max_length=64)
    doc_id: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")
    actor: str | None = Field(default=None, max_length=128)
    agent: str | None = Field(default=None, max_length=128)
    refs: list[GivenRef] = Field(default_factory=list, max_length=2000)
    error: str | None = Field(default=None, max_length=2000)
    duration_ms: int = Field(default=0, ge=0)


class GivenStep(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: Literal["tool", "check", "decision"]
    name: str = Field(min_length=1, max_length=128)
    request: Any = None
    response: Any = None
    status: str = Field(default="ok", max_length=16)
    error: str | None = Field(default=None, max_length=4000)
    duration_ms: int = Field(default=0, ge=0)
    refs: list[GivenRef] = Field(default_factory=list, max_length=2000)


class GivenSteps(BaseModel):
    model_config = ConfigDict(extra="forbid")

    run: GivenRun
    steps: list[GivenStep] = Field(default_factory=list, max_length=50)
    finish: bool = False


def _levels_only() -> None:
    if not levels.by_levels_key():
        raise HTTPException(status_code=403, detail="only kb-api records its own steps")


@router.post("/traces/steps")
def record_steps(given: GivenSteps, request: Request, _auth: AuthDep) -> dict[str, int]:
    """kb-api's steps: a tool an AI agent called, the checks of a reading. kb-api's alone."""
    _levels_only()
    kept = tracing.take_from_kb_api(given.model_dump(), _ledger(request))
    return {"kept": kept}


class Forget(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project: str = Field(min_length=1, max_length=64)
    external_ids: list[str] = Field(min_length=1, max_length=1000)


@router.post("/traces/erase")
def erase_traces(given: Forget, request: Request, _auth: AuthDep) -> dict[str, int]:
    """Blank what the log holds of kb-api's entries or files by their own ids: for those the
    pipeline has no document of (never indexed), whose erasure would otherwise not reach it."""
    _levels_only()
    documents = [tracing.external_ref(given.project, x)[1] for x in given.external_ids]
    return {"blanked": tracing.erase(_ledger(request), documents=documents)}
