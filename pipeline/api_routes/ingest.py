"""Ingestion endpoints: single URL, URL batch, file upload."""

from __future__ import annotations

import asyncio
import dataclasses
import logging
import os
import shutil
import tempfile
import unicodedata
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import (
    APIRouter,
    BackgroundTasks,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
)
from pydantic import BaseModel, Field, field_validator, model_validator

from pipeline.api import (
    AuthDep,
    _create_job,
    _do_index,
    _enqueue,
    _finish_job,
    _ingest_options,
    _job_progress_cb,
    _job_slot,
    _require_visible_document,
    _runtime,
    _save_upload_replay,
    _store_in_force,
    _update_job,
    _update_job_progress,
    _write_target,
)
from pipeline.config import Config
from pipeline.doc_ids import check_external_id, external_version_id
from pipeline.document_store import (
    DocumentStore,
)
from pipeline.gateway import Attribution
from pipeline.indexer import PipelineEmbedder, make_fts_db
from pipeline.parsers.web import require_http_url
from pipeline.vectorstore import QdrantVectorStore

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

# ---------------------------------------------------------------------------
# Ingest URL
# ---------------------------------------------------------------------------


def _tri_state(value: str) -> bool | None:
    """A form's auto/true/false: ``auto`` (or blank) is None — the dashboard's switch decides."""
    v = value.strip().lower()
    if v in ("auto", ""):
        return None
    if v in ("true", "1", "on", "yes"):
        return True
    if v in ("false", "0", "off", "no"):
        return False
    raise HTTPException(status_code=422, detail=f"expected auto, true or false, got {value!r}")


def _without_ai(config: Config, params: dict[str, Any]) -> Config:
    """*config* for an ingest; with ``no_ai``, one under which no text goes to an AI provider
    (neither to convert it nor for the security scan's second opinion)."""
    if not params.get("no_ai"):
        return config
    return dataclasses.replace(
        config, llm_converter_enabled=False, content_security_llm_enabled=False
    )


def _attribution(job_id: str, params: dict[str, Any]) -> Attribution:
    """What the gateway records for this job's LLM calls: who asked, the job, the project."""
    return Attribution(
        task="document_conversion",
        user_id=params.get("actor"),
        trace=job_id,
        end_user=params.get("project") or _runtime.get("active_project") or None,
    )


def _check_external(
    external_id: str | None,
    project: str | None,
    supersedes: str | None,
    skip_index: bool,
    keep_history: bool = False,
) -> None:
    """ValueError unless the options of an ingest with an ``external_id`` fit together."""
    if external_id is None:
        if keep_history:
            raise ValueError("keep_history needs an external_id")
        return
    check_external_id(external_id)
    if not project:
        raise ValueError("external_id needs a project")
    if supersedes and not keep_history:
        # Its versions are its own: keep_history supersedes the current one, and its first
        # version may take the place of a document of no name.
        raise ValueError("a document with an external_id names its versions itself")
    if skip_index:
        # Its old chunks would keep answering searches for a text that is gone.
        raise ValueError("a document with an external_id is always indexed")


def _versions(
    params: dict[str, Any], config: Config, store: DocumentStore
) -> tuple[str, str | None]:
    """Where an ingest of a named document goes: the id it will have (the current version's,
    or with ``keep_history`` the next one's), and the version it supersedes then."""
    from pipeline.acquisition import external_versions

    _store = store if config.storage_backend == "database" else None
    project, external_id = str(params["project"]), str(params["external_id"])
    versions = external_versions(project, external_id, config, _store)
    if not versions:
        return external_version_id(project, external_id, 0), None
    if params.get("keep_history"):
        return external_version_id(project, external_id, len(versions)), versions[-1][0]
    return versions[-1][0], None


def _named(params: dict[str, Any], app: Any) -> dict[str, str]:
    """The document id, when the caller named the document: known before the job runs, unless
    it turns out unchanged (then the job's result names the current version)."""
    if not params.get("external_id"):
        return {}
    doc_id, _prior = _versions(params, app.state.config, app.state.document_store)
    return {"doc_id": doc_id}


def _queued(job_id: str, params: dict[str, Any]) -> dict[str, str]:
    return {"job_id": job_id, **({"doc_id": params["doc_id"]} if params.get("doc_id") else {})}


def _settle_versions(
    params: dict[str, Any],
    doc_id: str,
    chunks: int,
    config: Config,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    """Once a version of a named document is indexed, every other version of it still current
    is superseded, as ``_do_index`` supersedes on the shared path. Not only the one before: a
    version held back by the security scan, or with no text, superseded none, and the next one
    that is indexed makes up for it."""
    if not params.get("external_id") or not chunks:
        return
    from pipeline.acquisition import external_history
    from pipeline.versioning import supersede_document

    _store = store if config.storage_backend == "database" else None
    versions = external_history(str(params["project"]), str(params["external_id"]), config, _store)
    stale = [v for v, manifest, _f in versions if v != doc_id and not manifest.get("valid_until")]
    if not stale:
        return
    today = datetime.now(UTC).date().isoformat()
    fts_db = make_fts_db(config)
    try:
        for one in stale:
            supersede_document(one, today, config, vector_store, fts_db, store=_store)
    finally:
        fts_db.close()


class IngestUrlRequest(BaseModel):
    url: str

    @field_validator("url")
    @classmethod
    def _http_only(cls, v: str) -> str:
        return require_http_url(v)

    doc_type: str = "generic"
    source_version: str = ""
    supersedes: str | None = None
    skip_index: bool = False
    json_convert: bool = True
    llm_convert: bool | None = None
    validate_language: bool | None = None
    trusted: bool = False
    # Where the document goes; the active project when not given.
    project: str | None = None
    # The caller's own name for the document, unique in the project: replaces, never adds.
    external_id: str | None = None
    # Never fetch from a non-public address, whatever WEB_FETCH_ALLOW_PRIVATE says.
    public_only: bool = False
    # Send nothing of it to an AI provider, whatever the dashboard's switches say.
    no_ai: bool = False
    # With external_id: a changed document becomes a new version and the current one is
    # superseded (kept for as_of and include_historical), instead of being replaced.
    keep_history: bool = False
    # False: indexed for keyword search alone, with no vectors in the vector store.
    vectors: bool = True

    @model_validator(mode="after")
    def _external(self) -> IngestUrlRequest:
        _check_external(
            self.external_id, self.project, self.supersedes, self.skip_index, self.keep_history
        )
        return self


def _run_ingest_url(
    job_id: str,
    params: dict[str, Any],
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        vector_store = _store_in_force(vector_store, params.get("project"))
        from pipeline.acquisition import ingest_document

        _store = store if config.storage_backend == "database" else None
        options = _ingest_options(
            llm_convert=False if params.get("no_ai") else params.get("llm_convert"),
            validate_language=params.get("validate_language"),
            trusted=bool(params.get("trusted", False)),
        )
        _update_job_progress(job_id, current=0, total=0, message="fetching & parsing source")
        doc_id, folder = ingest_document(
            params["url"],
            _without_ai(config, params),
            url_only=True,
            doc_type=params["doc_type"],
            source_version=params["source_version"],
            supersedes=params["supersedes"],
            store=_store,
            json_convert=params.get("json_convert", True),
            **options.kwargs(),
            project=params.get("project") or _runtime.get("active_project") or None,
            public_only=bool(params.get("public_only", False)),
            external_id=params.get("external_id"),
            attribution=_attribution(job_id, params),
            keep_history=bool(params.get("keep_history")),
            vectors=params.get("vectors") is not False,
        )
        chunks = 0
        if not params["skip_index"]:
            chunks = _do_index(
                folder,
                config,
                embedder,
                vector_store,
                None if params.get("external_id") else params["supersedes"],
                store=_store,
                doc_id=doc_id,
                progress_cb=_job_progress_cb(job_id),
            )
            _settle_versions(params, doc_id, chunks, config, vector_store, store)
        folder_name = folder.name if folder is not None else None
        _finish_job(job_id, result={"doc_id": doc_id, "folder": folder_name, "chunks": chunks})


@router.post("/ingest/url")
def ingest_url(
    req: IngestUrlRequest,
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
) -> dict[str, str]:
    if req.supersedes:
        _require_visible_document(request, req.supersedes)
    project, vector_store = _write_target(request, req.project)
    params = {**req.model_dump(), "project": project}
    params.update(_named(params, request.app))
    job_id = _create_job("ingest_url", params)
    _enqueue(
        _run_ingest_url,
        job_id,
        params,
        request.app.state.config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
    )
    return _queued(job_id, params)


# ---------------------------------------------------------------------------
# Ingest URLs (batch)
# ---------------------------------------------------------------------------


class IngestUrlsRequest(BaseModel):
    urls: list[str]
    doc_type: str = "generic"
    source_version: str = ""
    skip_index: bool = False
    vectors: bool = True
    llm_convert: bool | None = None
    validate_language: bool | None = None
    trusted: bool = False
    project: str | None = None
    public_only: bool = False


def _run_ingest_urls(
    job_id: str,
    params: dict[str, Any],
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        vector_store = _store_in_force(vector_store, params.get("project"))
        counts: dict[str, int] = {"ingested": 0, "skipped": 0, "error": 0}
        url_results: list[dict[str, Any]] = []
        urls = [str(u).strip() for u in params["urls"] if str(u).strip()]
        total_urls = len(urls)
        _update_job_progress(job_id, current=0, total=total_urls, message="ingest started")
        _store = store if config.storage_backend == "database" else None
        options = _ingest_options(
            llm_convert=params.get("llm_convert"),
            validate_language=params.get("validate_language"),
            trusted=bool(params.get("trusted", False)),
        )
        from pipeline.acquisition import ingest_document

        for idx, url in enumerate(urls, start=1):
            try:
                doc_id, folder = ingest_document(
                    url,
                    config,
                    url_only=True,
                    doc_type=params["doc_type"],
                    source_version=params["source_version"],
                    store=_store,
                    **options.kwargs(),
                    project=params.get("project") or _runtime.get("active_project") or None,
                    public_only=bool(params.get("public_only", False)),
                    attribution=_attribution(job_id, params),
                    vectors=params.get("vectors") is not False,
                )
                chunks = 0
                if not params["skip_index"]:
                    chunks = _do_index(
                        folder,
                        config,
                        embedder,
                        vector_store,
                        None,
                        store=_store,
                        doc_id=doc_id,
                    )
                url_results.append(
                    {"url": url, "status": "ingested", "doc_id": doc_id[:8], "chunks": chunks}
                )
                counts["ingested"] += 1
            except Exception as exc:
                msg = str(exc)
                # Treat SHA-256 dedup ("already ingested") as skipped, not error
                if "already ingested" in msg:
                    url_results.append({"url": url, "status": "skipped"})
                    counts["skipped"] += 1
                else:
                    url_results.append({"url": url, "status": "error", "error": msg})
                    counts["error"] += 1
            _update_job_progress(
                job_id,
                current=idx,
                total=total_urls,
                message=f"processed {idx}/{total_urls} urls",
            )
        _finish_job(job_id, result={"urls": url_results, **counts})


@router.post("/ingest/urls")
def ingest_urls(
    req: IngestUrlsRequest,
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
) -> dict[str, str]:
    if not req.urls:
        raise HTTPException(status_code=422, detail="urls list is empty")
    project, vector_store = _write_target(request, req.project)
    params = {**req.model_dump(), "project": project}
    job_id = _create_job("ingest_urls", params)
    _enqueue(
        _run_ingest_urls,
        job_id,
        params,
        request.app.state.config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
    )
    return {"job_id": job_id}


# ---------------------------------------------------------------------------
# Ingest file
# ---------------------------------------------------------------------------


def _run_ingest_file(
    job_id: str,
    tmp_path: str,
    params: dict[str, Any],
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    # The upload's temp directory is removed whether or not the job ran.
    try:
        with _job_slot(job_id) as acquired:
            if not acquired:
                return
            vector_store = _store_in_force(vector_store, params.get("project"))
            from pipeline.acquisition import ingest_document

            _store = store if config.storage_backend == "database" else None
            options = _ingest_options(
                llm_convert=False if params.get("no_ai") else params.get("llm_convert"),
                validate_language=params.get("validate_language"),
                trusted=bool(params.get("trusted", False)),
            )
            _update_job_progress(job_id, current=0, total=0, message="parsing document")
            doc_id, folder = ingest_document(
                tmp_path,
                _without_ai(config, params),
                doc_type=params["doc_type"],
                source_version=params["source_version"],
                supersedes=params["supersedes"],
                store=_store,
                json_convert=params.get("json_convert", True),
                **options.kwargs(),
                project=params.get("project") or _runtime.get("active_project") or None,
                external_id=params.get("external_id"),
                attribution=_attribution(job_id, params),
                keep_history=bool(params.get("keep_history")),
                vectors=params.get("vectors") is not False,
            )
            chunks = 0
            if not params["skip_index"]:
                chunks = _do_index(
                    folder,
                    config,
                    embedder,
                    vector_store,
                    None if params.get("external_id") else params["supersedes"],
                    store=_store,
                    doc_id=doc_id,
                    progress_cb=_job_progress_cb(job_id),
                )
                _settle_versions(params, doc_id, chunks, config, vector_store, store)
            folder_name = folder.name if folder is not None else None
            _finish_job(job_id, result={"doc_id": doc_id, "folder": folder_name, "chunks": chunks})
    finally:
        shutil.rmtree(Path(tmp_path).parent, ignore_errors=True)


_UPLOAD_MAX_BYTES = int(os.environ.get("UPLOAD_MAX_BYTES", str(200 * 1024 * 1024)))


async def _read_upload_capped(file: UploadFile) -> bytes:
    """Read an upload in chunks, refusing anything over UPLOAD_MAX_BYTES (413)."""
    buf = bytearray()
    while chunk := await file.read(1024 * 1024):
        buf.extend(chunk)
        if len(buf) > _UPLOAD_MAX_BYTES:
            raise HTTPException(status_code=413, detail=f"upload exceeds {_UPLOAD_MAX_BYTES} bytes")
    return bytes(buf)


@router.post("/ingest/file")
async def ingest_file(
    background_tasks: BackgroundTasks,
    request: Request,
    _auth: AuthDep,
    file: UploadFile = File(...),
    doc_type: str = Form("generic"),
    source_version: str = Form(""),
    supersedes: str | None = Form(None),
    skip_index: bool = Form(False),
    trusted: bool = Form(False),
    json_convert: bool = Form(True),
    llm_convert: str = Form("auto"),
    validate_language: str = Form("auto"),
    project: str | None = Form(None),
    external_id: str | None = Form(None),
    no_ai: bool = Form(False),
    keep_history: bool = Form(False),
    vectors: bool = Form(True),
) -> dict[str, str]:
    try:
        _check_external(external_id, project, supersedes, skip_index, keep_history)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if supersedes:
        await asyncio.to_thread(_require_visible_document, request, supersedes)
    target, vector_store = await asyncio.to_thread(_write_target, request, project)
    config: Config = request.app.state.config
    raw_name = file.filename or "upload"
    filename = unicodedata.normalize(
        "NFC", raw_name.encode("utf-8", errors="replace").decode("utf-8")
    )
    safe_name = Path(filename).name or "upload"
    content = await _read_upload_capped(file)
    tmp_dir = tempfile.mkdtemp()
    tmp_path = str(Path(tmp_dir) / safe_name)
    await asyncio.to_thread(Path(tmp_path).write_bytes, content)
    _llm_convert = _tri_state(llm_convert)
    _validate_language = _tri_state(validate_language)
    params: dict[str, Any] = {
        "filename": safe_name,
        "doc_type": doc_type,
        "source_version": source_version,
        "supersedes": supersedes,
        "skip_index": skip_index,
        "trusted": trusted,
        "json_convert": json_convert,
        "llm_convert": _llm_convert,
        "validate_language": _validate_language,
        "project": target,
        "external_id": external_id,
        "no_ai": no_ai,
        "keep_history": keep_history,
        "vectors": vectors,
    }
    params.update(await asyncio.to_thread(_named, params, request.app))
    job_id = _create_job("ingest_file", params)
    replay_relpath = _save_upload_replay(
        config,
        job_id=job_id,
        filename=safe_name,
        content=content,
    )
    params["replay_relpath"] = replay_relpath
    _update_job(job_id, params=dict(params))

    _enqueue(
        _run_ingest_file,
        job_id,
        tmp_path,
        params,
        config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
    )
    return _queued(job_id, params)


# ---------------------------------------------------------------------------
# Ingest text
# ---------------------------------------------------------------------------


class IngestTextRequest(BaseModel):
    """A short text another program keeps, stored as one Markdown document."""

    text: str = Field(min_length=1, max_length=1_000_000)
    title: str = Field(min_length=1, max_length=500)
    project: str = Field(min_length=1, max_length=64)
    external_id: str
    doc_type: str = Field(default="generic", max_length=64)
    language: str = Field(default="unknown", max_length=8)
    source_uri: str = Field(default="", max_length=2000)
    trusted: bool = False

    @field_validator("external_id")
    @classmethod
    def _valid_external_id(cls, v: str) -> str:
        return check_external_id(v)


def _run_ingest_text(
    job_id: str,
    req: IngestTextRequest,
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        vector_store = _store_in_force(vector_store, req.project)
        from pipeline.acquisition import ingest_text

        _store = store if config.storage_backend == "database" else None
        doc_id, folder = ingest_text(
            req.text,
            config,
            title=req.title,
            project=req.project,
            external_id=req.external_id,
            doc_type=req.doc_type,
            language=req.language,
            source_uri=req.source_uri,
            trusted=_ingest_options(trusted=req.trusted).trusted,
            store=_store,
        )
        chunks = _do_index(
            folder, config, embedder, vector_store, None, store=_store, doc_id=doc_id
        )
        named = {"project": req.project, "external_id": req.external_id}
        _settle_versions(named, doc_id, chunks, config, vector_store, store)
        status = str(store.load_manifest(doc_id).get("status") or "ok")
        _finish_job(job_id, result={"doc_id": doc_id, "chunks": chunks, "status": status})


@router.post("/ingest/text")
def ingest_text_api(req: IngestTextRequest, request: Request, _auth: AuthDep) -> dict[str, str]:
    """Store a text as the document *external_id* of a project, replacing it.

    The job's record names the document but holds neither its title nor its text, so the
    job cannot be restarted: send the text again.
    """
    _project, vector_store = _write_target(request, req.project)
    params: dict[str, Any] = {"project": req.project, "external_id": req.external_id}
    params.update(_named(params, request.app))
    job_id = _create_job("ingest_text", params)
    _enqueue(
        _run_ingest_text,
        job_id,
        req,
        request.app.state.config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
    )
    return _queued(job_id, params)
