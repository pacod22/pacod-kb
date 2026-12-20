"""Index maintenance jobs: reindex, rebuild, watch, dropzone scan."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from fastapi import (
    APIRouter,
    BackgroundTasks,
    HTTPException,
    Request,
)

from pipeline.api import (
    AuthDep,
    _create_job,
    _document_vector_store,
    _enqueue,
    _finish_job,
    _job_busy,
    _job_progress_cb,
    _job_slot,
    _project_vector_store,
    _require_write_target,
    _runtime,
    _update_job_progress,
)
from pipeline.config import Config
from pipeline.document_store import (
    AmbiguousDocPrefixError,
    DocumentStore,
    InvalidDocPrefixError,
)
from pipeline.indexer import PipelineEmbedder, make_fts_db
from pipeline.vectorstore import QdrantVectorStore

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

# ---------------------------------------------------------------------------
# Reindex
# ---------------------------------------------------------------------------


def _run_reindex(
    job_id: str,
    doc_id: str,
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        _store = store if config.storage_backend == "database" else None
        from pipeline.indexer import index_document

        fts_db = make_fts_db(config)
        try:
            if _store is not None:
                full_id = _store.find_by_prefix(doc_id) or doc_id
                manifest = _store.load_manifest(full_id)
                body = _store.load_body(full_id)
                chunks = index_document(
                    None,
                    config,
                    embedder,
                    vector_store,
                    fts_db,
                    doc_data=(manifest, body),
                    progress_cb=_job_progress_cb(job_id),
                )
                _store.update_manifest(full_id, chunk_count=len(chunks))
                _finish_job(job_id, result={"doc_id": full_id[:8], "chunks": len(chunks)})
            else:
                from pipeline.versioning import find_doc_folder

                folder = find_doc_folder(doc_id, config, prefix=True)
                if folder is None:
                    _finish_job(job_id, error=f"document '{doc_id}' not found")
                    return
                chunks = index_document(
                    folder,
                    config,
                    embedder,
                    vector_store,
                    fts_db,
                    progress_cb=_job_progress_cb(job_id),
                )
                _finish_job(job_id, result={"folder": folder.name, "chunks": len(chunks)})
        finally:
            fts_db.close()


def _queue_reindex(request: Request, job_id: str, doc_id: str) -> None:
    """Queue a re-index into the document's own project, not whichever is active."""
    app = request.app
    vector_store: QdrantVectorStore | None = None
    try:
        full_id = app.state.document_store.find_by_prefix(doc_id)
        if full_id is not None:
            vector_store = _document_vector_store(app, full_id)
    except (InvalidDocPrefixError, AmbiguousDocPrefixError):
        pass  # the job reports it
    _enqueue(
        _run_reindex,
        job_id,
        doc_id,
        app.state.config,
        app.state.embedder,
        vector_store or app.state.vector_store,
        app.state.document_store,
    )


@router.post("/reindex/{doc_id}")
def reindex(
    doc_id: str,
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
) -> dict[str, str]:
    _require_write_target(request)
    job_id = _create_job("reindex", {"doc_id": doc_id})
    _queue_reindex(request, job_id, doc_id)
    return {"job_id": job_id}


# ---------------------------------------------------------------------------
# Rebuild
# ---------------------------------------------------------------------------


def _run_rebuild(
    job_id: str,
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
    project: str | None = None,
    all_projects: bool = False,
    registry: Any = None,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        _update_job_progress(job_id, current=0, total=0, message="rebuild started")
        _store = store if config.storage_backend == "database" else None
        from pipeline.versioning import rebuild_all_projects, rebuild_index

        def _progress(cur: int, total: int, msg: str) -> None:
            _update_job_progress(job_id, current=cur, total=total, message=msg)

        projects = registry.list() if registry is not None else []
        default_slug = projects[0].slug if projects else None
        fts_db = make_fts_db(config)
        try:
            if all_projects and registry is not None:
                ok, err = rebuild_all_projects(
                    config,
                    embedder,
                    vector_store.client,
                    fts_db,
                    registry,
                    store=_store,
                    progress_cb=_progress,
                )
            else:
                ok, err = rebuild_index(
                    config,
                    embedder,
                    vector_store,
                    fts_db,
                    store=_store,
                    progress_cb=_progress,
                    project=project,
                    default_project=default_slug,
                )
        finally:
            fts_db.close()
        _finish_job(job_id, result={"ok": ok, "errors": err})


@router.post("/rebuild")
def rebuild(
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
    all_projects: bool = False,
    project: str | None = None,
) -> dict[str, str]:
    """Rebuild *project*'s index (default: the active project's), or every project's with
    ``?all_projects=true``."""
    if _job_busy():
        raise HTTPException(status_code=409, detail="another job is already running")
    params = _rebuild_params({"all_projects": all_projects, "project": project})
    if project:
        _project_vector_store(request.app, project)  # 404 before a job exists
    job_id = _create_job("rebuild", params)
    _queue_rebuild(background_tasks, request, job_id, params)
    return {"job_id": job_id}


def _rebuild_params(params: dict[str, Any]) -> dict[str, Any]:
    """Resolve rebuild scope; never allow an unscoped (all-into-one) rebuild.

    Jobs recorded before per-project rebuilds have no ``project`` param, so
    they fall back to the active project.
    """
    all_projects = bool(params.get("all_projects", False))
    project = params.get("project") or _runtime.get("active_project") or None
    if not all_projects and not project:
        raise HTTPException(
            status_code=409, detail="no active project — select a project before rebuilding"
        )
    return {"project": project, "all_projects": all_projects}


def _queue_rebuild(
    background_tasks: BackgroundTasks, request: Request, job_id: str, params: dict[str, Any]
) -> None:
    vector_store: QdrantVectorStore = request.app.state.vector_store
    project = params.get("project")
    if project and not params.get("all_projects"):
        # A rebuild drops the collection first: it must be that project's, not whichever
        # project happens to be active when an old job is restarted.
        vector_store = _project_vector_store(request.app, project)
    _enqueue(
        _run_rebuild,
        job_id,
        request.app.state.config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
        params.get("project"),
        bool(params.get("all_projects", False)),
        request.app.state.project_registry,
    )


# ---------------------------------------------------------------------------
# Watch
# ---------------------------------------------------------------------------


def _project_or_refuse(project: str | None) -> str:
    if not project:
        raise ValueError("no active project to add to")
    return project


def _run_watch(
    job_id: str,
    watch_file: str | None,
    config: Config,
    project: str | None = None,
) -> None:
    """The sources of watch.json, read again through kb-api (pipeline/watch.py). It does not
    wait for the readings: they are jobs of this queue too."""
    with _job_slot(job_id, locked=False) as acquired:
        if not acquired:
            return
        _update_job_progress(job_id, current=0, total=0, message="watch started")
        from pipeline.kb_api_client import KbApi
        from pipeline.watch import watch_sources

        wf = Path(watch_file) if watch_file else config.kb_root / "watch.json"
        if not wf.resolve().is_relative_to(config.kb_root.resolve()):
            raise ValueError("watch_file must be inside KB_ROOT")
        results = watch_sources(
            wf,
            _kb_api("watch", KbApi),
            _project_or_refuse(project),
            progress_cb=lambda cur, total, msg: _update_job_progress(
                job_id, current=cur, total=total, message=msg
            ),
        )
        _finish_job(job_id, result={"sources": results})


def _kb_api(tool: str, kind: Any) -> Any:
    """kb-api for the operator's *tool*; a job that cannot ask it fails, saying why."""
    from pipeline.kb_api_client import KbApiError

    try:
        return kind.from_env(tool)
    except KbApiError as exc:
        raise ValueError(exc.message) from exc


@router.post("/watch")
def watch(
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
    watch_file: str | None = None,
) -> dict[str, str]:
    _require_write_target(request)
    project = _runtime.get("active_project") or None
    job_id = _create_job("watch", {"watch_file": watch_file, "project": project})
    _enqueue(_run_watch, job_id, watch_file, request.app.state.config, project)
    return {"job_id": job_id}


# ---------------------------------------------------------------------------
# Dropzone scan
# ---------------------------------------------------------------------------


def dropzone_counts(results: list[dict[str, Any]]) -> dict[str, int]:
    """How many files a scan sent, kb-api refused, and left waiting."""
    counts: dict[str, int] = {"sent": 0, "refused": 0, "waiting": 0}
    for r in results:
        s = str(r.get("status", "refused"))
        counts[s] = counts.get(s, 0) + 1
    return counts


def _run_dropzone_scan(job_id: str, config: Config, project: str | None = None) -> None:
    with _job_slot(job_id, locked=False) as acquired:
        if not acquired:
            return
        _update_job_progress(job_id, current=0, total=0, message="dropzone scan started")
        from pipeline.dropzone import scan_dropzone
        from pipeline.kb_api_client import KbApi, KbApiError

        try:
            results = scan_dropzone(
                config,
                _kb_api("dropzone", KbApi),
                _project_or_refuse(project),
                progress_cb=lambda cur, total, msg: _update_job_progress(
                    job_id, current=cur, total=total, message=msg
                ),
            )
        except KbApiError as exc:
            raise ValueError(exc.message) from exc
        _finish_job(
            job_id, result={"files": results, "source": "manual", **dropzone_counts(results)}
        )


@router.post("/dropzone/scan")
def scan_dropzone_api(
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
) -> dict[str, str]:
    _require_write_target(request)
    project = _runtime.get("active_project") or None
    job_id = _create_job("dropzone_scan", {"source": "manual", "project": project})
    _enqueue(_run_dropzone_scan, job_id, request.app.state.config, project)
    return {"job_id": job_id}
