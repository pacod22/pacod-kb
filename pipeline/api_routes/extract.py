"""Advanced reading: kb-api has a round of finding the entries in a document done
(pipeline/extraction.py). The job only reads and asks the model, so it runs beside the job
worker that changes things; kb-api follows it at /jobs/{id} as any other.

The round runs a version of the reading agent (pipeline/agents): the one kb-api names, else
the published one. Which it is, and what of it kb-api applies itself (the rounds, the tries of
a round), is the answer's ``agent``, which kb-api keeps for the reading's later rounds."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Request

from pipeline import levels
from pipeline.agents.effective import Reading, resolve
from pipeline.agents.store import load_compiled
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
from pipeline.extraction import ExtractRequest, RoundFailedError, run_round
from pipeline.gateway import Gateway

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()


def _run_extract(
    job_id: str,
    req: ExtractRequest,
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
            result = run_round(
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
        logger.warning("Advanced reading of %s failed: %s", req.doc_id[:8], exc)
        # What the calls made before it went wrong used, to be counted all the same.
        spent = (
            {"usage": exc.usage, "model": exc.model, "final": exc.final, "agent": reading.agent()}
            if isinstance(exc, RoundFailedError)
            else None
        )
        _finish_job(job_id, error=str(exc)[:500] or type(exc).__name__, result=spent)
        return
    _finish_job(job_id, result=result)


def _reading(ledger: Any | None, version_id: int | None, *, test: bool = False) -> Reading:
    """The settings of a round by version *version_id* (None: the published one; for a
    *test*, the dev one, which must be there)."""
    from pipeline.runtime_config import get_runtime_config

    try:
        compiled = load_compiled(ledger, version_id, variant="dev" if test else "prod")
    except LookupError:
        raise HTTPException(
            status_code=404, detail=f"no version {version_id} of the reading agent"
        ) from None
    if compiled is None and test:
        raise HTTPException(
            status_code=409,
            detail="There is no dev version of the reading agent to test: deploy the draft "
            "to dev in the Agent editor first.",
        )
    return resolve(compiled, session_factory=ledger, runtime=get_runtime_config(ledger))


@router.post("/extract", status_code=202)
def extract(req: ExtractRequest, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Start a round of advanced reading of a document; kb-api's alone."""
    if not levels.by_levels_key():
        raise HTTPException(status_code=403, detail="only kb-api has documents read for entries")
    if _document_in(request.app, req.doc_id, req.project) is None:
        raise HTTPException(status_code=404, detail="no such document in that project")
    ledger = _ledger_factory_from_app(request)
    reading = _reading(ledger, req.agent_version, test=req.test)
    params: dict[str, Any] = {
        "project": req.project,
        "doc_id": req.doc_id,
        "round": req.round,
        "agent_version": reading.version_id,
    }
    job_id = _create_job("extract", params)
    _enqueue_side(
        _run_extract,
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
