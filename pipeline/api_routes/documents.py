"""Document listing, detail, downloads, deletion and export."""

from __future__ import annotations

import json as _json
import logging
import mimetypes
import re
import urllib.parse
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Request,
)
from pydantic import BaseModel, Field, field_validator

from pipeline.api import (
    AuthDep,
    _create_job,
    _do_index,
    _document_in,
    _document_vector_store,
    _enqueue,
    _exclusive,
    _finish_job,
    _ingest_options,
    _job_slot,
    _now_iso,
    _project_vector_store,
    _runtime,
    _store_in_force,
)
from pipeline.config import Config
from pipeline.doc_ids import check_external_id, external_doc_id
from pipeline.document_store import (
    DocumentStore,
    _sources_to_csv,
)
from pipeline.erasure import erase_document_traces, erase_external_traces
from pipeline.gateway import Attribution
from pipeline.indexer import PipelineEmbedder, make_fts_db
from pipeline.vectorstore import QdrantVectorStore

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

_FULL_ID_RE = re.compile(r"[0-9a-f]{64}")


def _require_full_id(doc_id: str) -> str:
    """*doc_id*, or 400: destructive and cross-project calls take no prefixes."""
    if not _FULL_ID_RE.fullmatch(doc_id):
        raise HTTPException(status_code=400, detail="expected a full document id")
    return doc_id


def _visible_id(doc_id: str, request: Request, project: str | None) -> str:
    """The full id behind *doc_id* (or a prefix); 404 outside *project*, when one is given."""
    store: DocumentStore = request.app.state.document_store
    full = store.find_by_prefix(doc_id) or doc_id
    if project is not None and _document_in(request.app, full, project) is None:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")
    return full


# ---------------------------------------------------------------------------
# Delete document
# ---------------------------------------------------------------------------


@router.delete("/documents/{doc_id}")
def delete_document_api(
    doc_id: str,
    request: Request,
    _auth: AuthDep,
    project: str | None = None,
) -> dict[str, Any]:
    if project is not None:
        doc_id = _visible_id(doc_id, request, project)
    with _exclusive():
        return _delete_document(doc_id, request)


def _delete_document(doc_id: str, request: Request) -> dict[str, Any]:
    config: Config = request.app.state.config
    vector_store: QdrantVectorStore = request.app.state.vector_store
    store: DocumentStore = request.app.state.document_store
    _store = store if config.storage_backend == "database" else None

    from pipeline.versioning import delete_document

    if _store is not None:
        found_id = _store.find_by_prefix(doc_id)
        if found_id is None:
            raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")
        full_doc_id = found_id
        # Its own project's collection, or the vectors would stay behind.
        vector_store = _document_vector_store(request.app, full_doc_id) or vector_store
        every, _named = _versions_of(full_doc_id, config, _store)
        fts_db = make_fts_db(config)
        try:
            for one in every:
                delete_document(one, None, vector_store, fts_db, store=_store)
        finally:
            fts_db.close()
        return {"deleted": full_doc_id, **_also(every)}

    from pipeline.versioning import find_doc_folder

    folder = find_doc_folder(doc_id, config, prefix=True)
    if folder is None:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")

    full_doc_id = _json.loads((folder / "manifest.json").read_text(encoding="utf-8"))["doc_id"]
    vector_store = _document_vector_store(request.app, full_doc_id) or vector_store

    every, _named = _versions_of(full_doc_id, config, None)
    fts_db = make_fts_db(config)
    try:
        delete_document(full_doc_id, folder, vector_store, fts_db)
        for one in every[1:]:  # the other versions of a named document
            delete_document(one, find_doc_folder(one, config), vector_store, fts_db)
    finally:
        fts_db.close()

    return {"deleted": full_doc_id, "folder": folder.name, **_also(every)}


def _also(every: list[str]) -> dict[str, list[str]]:
    """``versions``, when more went than the one asked for."""
    return {"versions": every} if len(every) > 1 else {}


# ---------------------------------------------------------------------------
# Erase document (queued)
# ---------------------------------------------------------------------------


def _run_erase_document(
    job_id: str,
    doc_id: str,
    config: Config,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
    project: str | None = None,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        vector_store = _store_in_force(vector_store, project)
        from pipeline.versioning import delete_document, find_doc_folder

        database = config.storage_backend == "database"
        _store = store if database else None
        # A named document goes with every version of it: nothing of an old one may stay.
        every, named = _versions_of(doc_id, config, _store)
        fts_db = make_fts_db(config)
        try:
            for one in every:
                folder = None if database else find_doc_folder(one, config)
                delete_document(one, folder, vector_store, fts_db, store=_store)
        finally:
            fts_db.close()
        for one in every:
            erase_document_traces(one, config)
        if named is not None:
            # Its saves, whichever version they made or were to make.
            erase_external_traces(*named, config)
        _finish_job(job_id, result={"erased": doc_id, **_also(every)})


def _versions_of(
    doc_id: str, config: Config, store: DocumentStore | None
) -> tuple[list[str], tuple[str, str] | None]:
    """*doc_id*, and when it is a version of a named document (``external_id``), every version
    of that document, *doc_id* first, with its (project, external_id). A version never goes
    alone: the versions are found by their ids in order (``external_versions``)."""
    from pipeline.acquisition import _existing, external_history

    found = _existing(doc_id, config, store)
    manifest = found[0] if found is not None else {}
    external_id, project = manifest.get("external_id"), manifest.get("project")
    if not external_id or not project:
        return [doc_id], None
    named = (str(project), str(external_id))
    versions = [v for v, _m, _f in external_history(*named, config, store)]
    return [doc_id, *(v for v in versions if v != doc_id)], named


@router.post("/documents/{doc_id}/erase")
def erase_document_api(
    doc_id: str, project: str, request: Request, _auth: AuthDep
) -> dict[str, str]:
    """Remove *doc_id* from *project* and everything kb kept about it.

    Unlike DELETE this waits its turn behind running jobs, also removes the saved upload
    and what the jobs recorded, and succeeds when the document is already gone (the ingest
    that would have made it may have failed).
    """
    _require_full_id(doc_id)
    vector_store = _project_vector_store(request.app, project)
    if (
        _document_in(request.app, doc_id, None) is not None
        and _document_in(request.app, doc_id, project) is None
    ):
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")
    job_id = _create_job("erase_document", {"doc_id": doc_id, "project": project})
    _enqueue(
        _run_erase_document,
        job_id,
        doc_id,
        request.app.state.config,
        vector_store,
        request.app.state.document_store,
        project,
    )
    return {"job_id": job_id}


# ---------------------------------------------------------------------------
# Copy document to another project
# ---------------------------------------------------------------------------


class CopyRequest(BaseModel):
    project: str = Field(min_length=1, max_length=64)
    external_id: str

    @field_validator("external_id")
    @classmethod
    def _valid_external_id(cls, v: str) -> str:
        return check_external_id(v)


def _run_copy_document(
    job_id: str,
    doc_id: str,
    req: CopyRequest,
    config: Config,
    embedder: PipelineEmbedder,
    vector_store: QdrantVectorStore,
    store: DocumentStore,
) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        vector_store = _store_in_force(vector_store, req.project)
        from pipeline.acquisition import copy_document

        _store = store if config.storage_backend == "database" else None
        options = _ingest_options()
        copy_id, folder = copy_document(
            doc_id,
            config,
            project=req.project,
            external_id=req.external_id,
            trusted=options.trusted,
            attribution=Attribution(
                task="content_security", trace=job_id, end_user=req.project
            ),
            llm_runtime_config=options.llm_runtime_config,
            store=_store,
        )
        chunks = _do_index(
            folder, config, embedder, vector_store, None, store=_store, doc_id=copy_id
        )
        status = str(store.load_manifest(copy_id).get("status") or "ok")
        _finish_job(job_id, result={"doc_id": copy_id, "chunks": chunks, "status": status})


@router.post("/documents/{doc_id}/copy")
def copy_document_api(
    doc_id: str, req: CopyRequest, request: Request, _auth: AuthDep, project: str
) -> dict[str, str]:
    """Copy *doc_id* of *project* into another project, as its document *external_id*."""
    _require_full_id(doc_id)
    if _document_in(request.app, doc_id, project) is None:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")
    if req.project == project:
        raise HTTPException(status_code=422, detail="the copy must go to another project")
    vector_store = _project_vector_store(request.app, req.project)
    copy_id = external_doc_id(req.project, req.external_id)
    job_id = _create_job(
        "copy_document",
        {"doc_id": copy_id, "project": req.project, "external_id": req.external_id},
    )
    _enqueue(
        _run_copy_document,
        job_id,
        doc_id,
        req,
        request.app.state.config,
        request.app.state.embedder,
        vector_store,
        request.app.state.document_store,
    )
    return {"job_id": job_id, "doc_id": copy_id}


# ---------------------------------------------------------------------------
# Documents list + export
# ---------------------------------------------------------------------------


@router.get("/documents")
def list_documents_api(
    request: Request, _auth: AuthDep, project: str | None = None
) -> dict[str, Any]:
    """The documents of *project* (default: the active project)."""
    store: DocumentStore = request.app.state.document_store
    if project is not None:
        registry_ = getattr(request.app.state, "project_registry", None)
        if registry_ is None or registry_.get(project) is None:
            raise HTTPException(status_code=404, detail=f"Project '{project}' not found")
    docs = store.list_all()
    proj = project if project is not None else _runtime.get("active_project", "")
    if proj:
        from pipeline.projects import ProjectStore

        registry: ProjectStore = request.app.state.project_registry
        proj_list = registry.list()
        default_slug: str | None = proj_list[0].slug if proj_list else None
        docs = [d for d in docs if (d.get("project") or default_slug) == proj]
    return {"documents": docs}


@router.get("/documents/{doc_id}")
def get_document_api(
    doc_id: str,
    request: Request,
    _auth: AuthDep,
    project: str | None = None,
) -> dict[str, Any]:
    store: DocumentStore = request.app.state.document_store
    full_doc_id = _visible_id(doc_id, request, project)

    try:
        manifest = store.load_manifest(full_doc_id)
    except Exception:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found") from None

    try:
        body = store.load_body(full_doc_id)
    except Exception:
        body = ""

    superseded_by: dict[str, Any] | None = None
    successor_id = store.find_superseding(full_doc_id)
    if successor_id is not None:
        try:
            superseded_by = store.load_manifest(successor_id)
        except KeyError:
            superseded_by = None

    # Only filesystem documents have a folder on disk; DB mode returns None.
    source_size: int | None = None
    config: Config = request.app.state.config
    if config.storage_backend != "database":
        from pipeline.versioning import find_doc_folder

        folder = find_doc_folder(full_doc_id, config)
        source_file = str(manifest.get("source_file") or "")
        if folder is not None and source_file:
            sp = folder / Path(source_file).name
            if sp.exists():
                source_size = sp.stat().st_size

    return {
        "manifest": manifest,
        "body": body,
        "superseded_by": superseded_by,
        "source_size": source_size,
    }


@router.get("/documents/{doc_id}/download/original")
def download_document_original_api(
    doc_id: str,
    request: Request,
    _auth: AuthDep,
    project: str | None = None,
) -> Any:
    from fastapi.responses import Response as _Response

    store: DocumentStore = request.app.state.document_store
    full_doc_id = _visible_id(doc_id, request, project)

    try:
        source_bytes, source_name = store.load_source_blob(full_doc_id)
    except Exception:
        raise HTTPException(
            status_code=404,
            detail=f"Document source '{doc_id}' not found",
        ) from None

    safe_name = Path(source_name).name or f"{full_doc_id[:8]}.bin"
    media_type = mimetypes.guess_type(safe_name)[0] or "application/octet-stream"
    quoted_name = urllib.parse.quote(safe_name, safe="")
    return _Response(
        content=source_bytes,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quoted_name}"},
    )


@router.get("/documents/{doc_id}/download/markdown")
def download_document_markdown_api(
    doc_id: str,
    request: Request,
    _auth: AuthDep,
    project: str | None = None,
) -> Any:
    from fastapi.responses import Response as _Response

    from pipeline.normalize import assemble_document

    store: DocumentStore = request.app.state.document_store
    full_doc_id = _visible_id(doc_id, request, project)

    try:
        manifest = store.load_manifest(full_doc_id)
        body = store.load_body(full_doc_id)
    except Exception:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found") from None

    base_name = Path(str(manifest.get("source_file") or "")).stem
    md_name = f"{base_name or full_doc_id[:8]}.md"
    quoted_name = urllib.parse.quote(md_name, safe="")
    return _Response(
        content=assemble_document(manifest, body),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quoted_name}"},
    )


@router.get("/export")
def export_documents(request: Request, _auth: AuthDep) -> Any:
    from fastapi.responses import Response as _Response

    store: DocumentStore = request.app.state.document_store
    docs = store.export_all()
    payload: dict[str, Any] = {
        "export_version": "1",
        "exported_at": _now_iso(),
        "storage_backend": _runtime.get("storage_backend", "filesystem"),
        "document_count": len(docs),
        "documents": docs,
    }
    ts = datetime.now(UTC).strftime("%Y%m%d_%H%M%S")
    return _Response(
        content=_json.dumps(payload, indent=2, ensure_ascii=False),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="kb_export_{ts}.json"'},
    )


@router.get("/export/sources")
def export_sources(
    request: Request,
    _auth: AuthDep,
    fmt: str = Query("json", alias="format"),
    doc_ids: list[str] = Query(default=[]),
) -> Any:
    from fastapi.responses import Response as _Response

    store: DocumentStore = request.app.state.document_store
    rows = store.export_as_ingested_sources()
    if doc_ids:
        id_set = set(doc_ids)
        rows = [r for r in rows if r["source_id"] in id_set]
    ts = datetime.now(UTC).strftime("%Y%m%d_%H%M%S")

    if fmt == "csv":
        csv_bytes = ("﻿" + _sources_to_csv(rows)).encode("utf-8")
        return _Response(
            content=csv_bytes,
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="kb_sources_{ts}.csv"'},
        )

    payload: dict[str, Any] = {
        "export_version": "1",
        "exported_at": _now_iso(),
        "source_count": len(rows),
        "sources": rows,
    }
    return _Response(
        content=_json.dumps(payload, indent=2, ensure_ascii=False),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="kb_sources_{ts}.json"'},
    )
