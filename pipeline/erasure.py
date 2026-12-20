"""What kb keeps about a document besides the document: removed when it is erased.

Saved uploads (kept so a job can be restarted), what jobs recorded (file names, URLs,
errors), the text the jobs' LLM calls were logged with, the steps of the log that hold its text
(pipeline/tracing.py), and the OCR review queue's entry.
"""

from __future__ import annotations

import json
import logging
import shutil
from collections.abc import Callable
from typing import Any

import pipeline.api as core
from pipeline.config import Config

logger = logging.getLogger(__name__)

_KEPT_PARAMS = ("project", "doc_id", "external_id", "actor")


def _erase_jobs(config: Config, matches: Callable[[dict[str, Any]], bool], needle: str) -> None:
    """Blank every finished job *matches* picks; *needle* is in their stored JSON."""
    job_ids: set[str] = set()
    with core._jobs_lock:
        for job in core._jobs.values():
            if job["status"] in core._ACTIVE_JOB_STATES or not matches(job):
                continue
            job_ids.add(str(job["job_id"]))
            core._delete_job_replay_artifact(config, dict(job.get("params") or {}))
            job["params"] = _kept(job)
            job["error"] = "erased" if job.get("error") else None
            job["result"] = None

    if core._job_session_factory is not None:
        from sqlalchemy import select

        from pipeline.db_models import KbJob
        from pipeline.document_store import _session_scope

        with _session_scope(core._job_session_factory) as s:
            rows = s.execute(
                select(KbJob).where(
                    KbJob.status.not_in(sorted(core._ACTIVE_JOB_STATES)),
                    KbJob.params_json.contains(needle, autoescape=True)
                    | KbJob.result_json.contains(needle, autoescape=True),
                )
            ).scalars()
            for row in rows:
                job = core._job_from_row(row)
                if not matches(job):
                    continue
                job_ids.add(str(row.job_id))
                core._delete_job_replay_artifact(config, dict(job.get("params") or {}))
                row.params_json = json.dumps(_kept(job), ensure_ascii=False)
                row.error = "erased" if row.error else None
                row.result_json = None

    _erase_interactions(job_ids)


def _kept(job: dict[str, Any]) -> dict[str, Any]:
    params = job.get("params") or {}
    return {**{k: params[k] for k in _KEPT_PARAMS if params.get(k)}, "erased": True}


def _erase_interactions(turn_ids: set[str]) -> None:
    """Drop the text of LLM calls made for these jobs; the figures stay."""
    if core._ledger_factory is None or not turn_ids:
        return
    from sqlalchemy import update

    from pipeline.db_models import AiInteraction
    from pipeline.document_store import _session_scope

    ids = sorted(turn_ids)
    with _session_scope(core._ledger_factory) as s:
        for start in range(0, len(ids), 500):
            s.execute(
                update(AiInteraction)
                .where(AiInteraction.turn_id.in_(ids[start : start + 500]))
                .values(
                    request_system=None, request_user=None, response_text=None, meta_json=None
                )
            )


def _erase_reviews(config: Config, doc_ids: list[str]) -> None:
    for doc_id in doc_ids:
        shutil.rmtree(config.review_dir / doc_id[:8], ignore_errors=True)


def _erase_log(documents: list[str], projects: list[str]) -> None:
    """Blank the steps of the log that hold their text, whatever run they belong to: a search
    that found it, a tool's answer, a reading (pipeline/tracing.py)."""
    from pipeline import tracing

    tracing.erase(core._ledger_factory, documents=documents, projects=projects)


def _erase_documents_calls(doc_ids: list[str]) -> None:
    """The texts of model calls about these documents, by the document they name."""
    if core._ledger_factory is None or not doc_ids:
        return
    from sqlalchemy import update

    from pipeline.db_models import AiInteraction
    from pipeline.document_store import _session_scope

    with _session_scope(core._ledger_factory) as s:
        for start in range(0, len(doc_ids), 500):
            s.execute(
                update(AiInteraction)
                .where(AiInteraction.doc_id.in_(doc_ids[start : start + 500]))
                .values(
                    request_system=None,
                    request_user=None,
                    response_text=None,
                    error=None,
                    meta_json=None,
                )
            )


def erase_document_traces(doc_id: str, config: Config) -> None:
    """Remove what kb kept about *doc_id* besides the document itself."""

    def about(job: dict[str, Any]) -> bool:
        params, result = job.get("params") or {}, job.get("result") or {}
        return doc_id in (params.get("doc_id"), result.get("doc_id"))

    _erase_jobs(config, about, doc_id)
    _erase_interactions({doc_id, doc_id[:16]})
    _erase_documents_calls([doc_id])
    _erase_log([doc_id], [])
    _erase_reviews(config, [doc_id])
    logger.info("Erased the traces of document %s", doc_id[:8])


def erase_project_traces(project: str, doc_ids: list[str], config: Config) -> None:
    """Remove what kb kept about a whole project and its documents."""

    def about(job: dict[str, Any]) -> bool:
        return (job.get("params") or {}).get("project") == project

    _erase_jobs(config, about, project)
    _erase_interactions({i for doc_id in doc_ids for i in (doc_id, doc_id[:16])})
    _erase_documents_calls(doc_ids)
    _erase_log(doc_ids, [project])
    _erase_reviews(config, doc_ids)
    logger.info("Erased the traces of a project and its %d documents", len(doc_ids))


def erase_external_traces(project: str, external_id: str, config: Config) -> None:
    """Remove what the jobs that saved the document *external_id* of *project* kept, whichever
    version they made or were to make: a job is queued with the id of the next version, which
    it does not make when the content is the same, or when it fails."""

    def about(job: dict[str, Any]) -> bool:
        params = job.get("params") or {}
        return params.get("external_id") == external_id and params.get("project") == project

    _erase_jobs(config, about, external_id)
