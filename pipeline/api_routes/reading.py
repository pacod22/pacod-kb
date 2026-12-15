"""Advanced reading: kb-api has a turn of the reader done (pipeline/reading.py). The job only
reads and asks the model, so it runs beside the job worker that changes things; kb-api follows
it at /jobs/{id} as any other.

The turn runs a version of the reader (pipeline/agents): the one kb-api names, else the
published one; one of a retired template runs the published one instead. Which it is, and what
of it kb-api applies itself (the tools, the decisions, the budget), is the answer's ``agent``,
which kb-api keeps for the reading's later turns."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Request

from pipeline import levels
from pipeline.agents.effective import Reading, resolve
from pipeline.agents.store import RetiredVersionError, Variant, load_compiled
from pipeline.api import (
    AuthDep,
    _create_job,
    _document_in,
    _enqueue_side,
    _finish_job,
    _gateway_from_app,
    _ledger_factory_from_app,
    _set_running,
)
from pipeline.config import Config
from pipeline.document_store import DocumentStore
from pipeline.gateway import Gateway
from pipeline.reading import TurnFailedError, TurnRequest, run_turn

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()


def _run_turn(
    job_id: str,
    req: TurnRequest,
    config: Config,
    store: DocumentStore,
    gateway: Gateway,
    ledger: Any | None,
    actor: str | None,
    reading: Reading,
) -> None:
    from pipeline import tracing
    from pipeline.runtime_config import get_runtime_config

    _set_running(job_id)
    run_id = req.run_id or job_id
    try:
        with tracing.run_scope(
            run_id,
            "reading_test" if req.test else "entry_reading",
            level=True,
            project=req.project,
            doc_id=req.doc_id,
            actor=actor,
            title=req.file_name,
            agent_version=reading.version_id,
        ):
            result = run_turn(
                req,
                store=store,
                config=config,
                gateway=gateway,
                session_factory=ledger,
                runtime=get_runtime_config(ledger),
                trace=run_id,
                actor=actor,
                reading=reading,
            )
    except Exception as exc:
        logger.warning("A turn of reading %s failed: %s", req.doc_id[:8], exc)
        # What the calls made before it went wrong used, to be counted all the same.
        spent = (
            {"usage": exc.usage, "model": exc.model, "final": exc.final, "agent": reading.agent()}
            if isinstance(exc, TurnFailedError)
            else None
        )
        _finish_job(job_id, error=str(exc)[:500] or type(exc).__name__, result=spent)
        return
    _finish_job(job_id, result=result)


def _reading(ledger: Any | None, version_id: int | None, *, test: bool = False) -> Reading:
    """The settings of a turn by version *version_id* (None, or a retired one: the published
    one; for a *test*, the dev one, which must be there)."""
    from pipeline.runtime_config import get_runtime_config

    variant: Variant = "dev" if test else "prod"
    try:
        compiled = load_compiled(ledger, version_id, variant=variant)
    except RetiredVersionError:
        compiled = load_compiled(ledger, None, variant=variant)
    except LookupError:
        raise HTTPException(
            status_code=404, detail=f"no version {version_id} of the reader"
        ) from None
    if compiled is None and test:
        raise HTTPException(
            status_code=409,
            detail="There is no dev version of the reader to test: deploy the draft to dev in "
            "the Agent editor first.",
        )
    return resolve(compiled, session_factory=ledger, runtime=get_runtime_config(ledger))


@router.post("/reading/turn", status_code=202)
def reading_turn(req: TurnRequest, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Start a turn of the reader on a document; kb-api's alone."""
    if not levels.by_levels_key():
        raise HTTPException(status_code=403, detail="only kb-api has documents read for entries")
    if _document_in(request.app, req.doc_id, req.project) is None:
        raise HTTPException(status_code=404, detail="no such document in that project")
    ledger = _ledger_factory_from_app(request)
    reading = _reading(ledger, req.agent_version, test=req.test)
    params: dict[str, Any] = {
        "project": req.project,
        "doc_id": req.doc_id,
        "turn": req.turn,
        "agent_version": reading.version_id,
    }
    job_id = _create_job("reading_turn", params)
    _enqueue_side(
        _run_turn,
        job_id,
        req,
        request.app.state.config,
        request.app.state.document_store,
        _gateway_from_app(request),
        ledger,
        params.get("actor"),
        reading,
    )
    return {"job_id": job_id, "agent": reading.agent()}
