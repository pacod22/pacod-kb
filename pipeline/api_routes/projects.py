"""Qdrant collections and project registry endpoints."""

from __future__ import annotations

import json as _json
import logging
import shutil
from typing import Any

from fastapi import (
    APIRouter,
    FastAPI,
    HTTPException,
    Request,
)
from pydantic import BaseModel, Field

import pipeline.api as core
from pipeline import levels
from pipeline.api import (
    AuthDep,
    _collection_moving,
    _create_job,
    _enqueue,
    _exclusive,
    _finish_job,
    _job_busy,
    _job_slot,
    _record_move,
    _runtime,
    _switch_active_project,
)
from pipeline.config import Config
from pipeline.document_store import (
    DocumentStore,
)
from pipeline.indexer import make_fts_db
from pipeline.vectorstore import QdrantVectorStore, copy_collection

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

# ---------------------------------------------------------------------------
# Collections
# ---------------------------------------------------------------------------


@router.get("/collections")
def list_collections(request: Request, _auth: AuthDep) -> dict[str, Any]:
    vector_store: QdrantVectorStore = request.app.state.vector_store
    cols = vector_store.client.get_collections().collections
    return {
        "collections": [
            {"name": c.name, "points_count": getattr(c, "points_count", None)}
            for c in cols
            if levels.visible(c.name)
        ],
        "active": _runtime.get("active_collection"),
    }


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------


class CreateProjectRequest(BaseModel):
    name: str
    description: str = ""
    collection_name: str = ""


class UpdateProjectRequest(BaseModel):
    collection_name: str


@router.get("/projects")
def list_projects(request: Request, _auth: AuthDep) -> dict[str, Any]:
    from dataclasses import asdict

    from pipeline.projects import ProjectStore

    registry: ProjectStore = request.app.state.project_registry
    store: DocumentStore = request.app.state.document_store
    registry_projects = registry.list()
    default_slug = registry_projects[0].slug if registry_projects else None
    all_docs = store.list_all()
    counts: dict[str, int] = {}
    for doc in all_docs:
        p = str(doc.get("project") or "") or (default_slug or "")
        if p:
            counts[p] = counts.get(p, 0) + 1
    projects = [{**asdict(p), "doc_count": counts.get(p.slug, 0)} for p in registry_projects]
    return {"projects": projects, "active": _runtime.get("active_project")}


@router.post("/projects")
def create_project(
    req: CreateProjectRequest,
    request: Request,
    _auth: AuthDep,
) -> dict[str, Any]:
    from dataclasses import asdict

    from pipeline.projects import ProjectStore

    registry: ProjectStore = request.app.state.project_registry
    try:
        project = registry.create(req.name, req.description, req.collection_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    # Auto-create the Qdrant collection for this project
    vector_store: QdrantVectorStore = request.app.state.vector_store
    try:
        core.QdrantVectorStore(vector_store.client, project.collection_name)
    except Exception:
        pass
    return {"project": asdict(project)}


@router.patch("/projects/{slug}")
def update_project(
    slug: str,
    req: UpdateProjectRequest,
    request: Request,
    _auth: AuthDep,
) -> dict[str, Any]:
    from dataclasses import asdict

    from pipeline.projects import ProjectStore

    if _job_busy():
        raise HTTPException(status_code=409, detail="a job is currently running")

    registry: ProjectStore = request.app.state.project_registry
    project = registry.get(slug)
    if project is None:
        raise HTTPException(status_code=404, detail=f"Project '{slug}' not found")
    if _runtime.get("active_project") == slug:
        raise HTTPException(
            status_code=409,
            detail="cannot change collection for the active project",
        )

    store: DocumentStore = request.app.state.document_store
    projects = registry.list()
    default_slug = projects[0].slug if projects else None
    doc_count = 0
    for doc in store.list_all():
        if (doc.get("project") or default_slug) == slug:
            doc_count += 1
    if doc_count > 0:
        raise HTTPException(
            status_code=409,
            detail="cannot change collection for a project that already has documents",
        )

    try:
        updated = registry.update_collection_name(slug, req.collection_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    vector_store: QdrantVectorStore = request.app.state.vector_store
    try:
        core.QdrantVectorStore(vector_store.client, updated.collection_name)
    except Exception:
        pass
    return {"project": asdict(updated)}


class MovingCollection(BaseModel):
    collection_name: str = Field(min_length=1, max_length=64)


@router.post("/projects/{slug}/collection")
def move_collection(
    slug: str, req: MovingCollection, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    """A level's collection under another name (kb-api's, which names a space's collection
    after the space: kb_api/spaces.py collection_name). Every point is copied into the new
    collection, the counts compared, the project pointed at it and the old one deleted.
    Nothing is written to the project meanwhile: 409 while any job is queued or running, and
    a request for its vector store is 409 until it is done. Done already: nothing happens.
    kb-api's key alone, a level alone: to the others no such project."""
    from dataclasses import asdict

    from pipeline.projects import _slug, is_level

    registry = request.app.state.project_registry
    project = registry.get(slug) if levels.by_levels_key() and is_level(slug) else None
    if project is None:
        raise HTTPException(status_code=404, detail=f"Project '{slug}' not found")
    new = req.collection_name
    if _slug(new) != new or not is_level(new):
        raise HTTPException(
            status_code=400,
            detail="A level's collection is named kbl_… in small letters, digits, _ and -, "
            "at most 50 of them.",
        )
    if project.collection_name == new:
        return {"project": asdict(project), "points": None}
    if any(p.collection_name == new for p in registry.list() if p.slug != slug):
        raise HTTPException(
            status_code=400, detail=f"Collection '{new}' is already assigned to another project"
        )
    client = request.app.state.vector_store.client
    old = project.collection_name
    with _collection_moving(slug), _exclusive():
        try:
            points = copy_collection(client, old, new)
        except RuntimeError as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        moved = registry.update_collection_name(slug, new)
        _record_move(slug, old, new)
        if client.collection_exists(old):
            client.delete_collection(old)
    # Its names may hold a person's: the log has the project and the count alone.
    logger.info("Project %s: its collection moved under its new name (%d points)", slug, points)
    return {"project": asdict(moved), "points": points}


@router.delete("/projects/{slug}")
def delete_project_api(
    slug: str,
    request: Request,
    _auth: AuthDep,
) -> dict[str, Any]:
    from pipeline.projects import ProjectStore

    registry: ProjectStore = request.app.state.project_registry
    project = registry.get(slug)
    if project is None:
        raise HTTPException(status_code=404, detail=f"Project '{slug}' not found")
    with _exclusive():
        return _delete_project(slug, project, request.app)


def _documents_of(slug: str, app: FastAPI) -> list[str]:
    """Ids of the documents tagged with project *slug*."""
    return [str(d["doc_id"]) for d in app.state.document_store.list_all()
            if d.get("project") == slug]


def _run_erase_project(job_id: str, slug: str, app: FastAPI) -> None:
    with _job_slot(job_id) as acquired:
        if not acquired:
            return
        from pipeline.erasure import erase_project_traces

        project = app.state.project_registry.get(slug)
        doc_ids = _documents_of(slug, app)
        if project is not None:
            _delete_project(slug, project, app, keep_registered=True)
            # _delete_project passes over what it could not remove; an erasure must not.
            client = app.state.vector_store.client
            if _documents_of(slug, app) or client.collection_exists(project.collection_name):
                raise RuntimeError(f"project '{slug}' could not be erased completely")
        erase_project_traces(slug, doc_ids, app.state.config)
        if project is not None:
            # Last: until everything is gone, the project is there to erase again.
            app.state.project_registry.delete(slug)
        _finish_job(job_id, result={"erased": slug, "documents": len(doc_ids)})


@router.post("/projects/{slug}/erase")
def erase_project_api(slug: str, request: Request, _auth: AuthDep) -> dict[str, str]:
    """Remove a project, its documents and everything kb kept about them.

    Unlike DELETE this waits its turn behind running jobs and also removes saved uploads
    and what the jobs recorded. Not for the active project.
    """
    registry = request.app.state.project_registry
    if registry.get(slug) is None:
        raise HTTPException(status_code=404, detail=f"Project '{slug}' not found")
    if _runtime.get("active_project") == slug or registry.list()[0].slug == slug:
        raise HTTPException(
            status_code=409, detail="the active or default project cannot be erased"
        )
    job_id = _create_job("erase_project", {"project": slug})
    _enqueue(_run_erase_project, job_id, slug, request.app)
    return {"job_id": job_id}


def _delete_project(
    slug: str, project: Any, app: FastAPI, *, keep_registered: bool = False
) -> dict[str, Any]:
    registry = app.state.project_registry

    config: Config = app.state.config
    vector_store: QdrantVectorStore = app.state.vector_store
    projects = registry.list()
    default_slug = projects[0].slug if projects else None

    # 1. Drop all FTS5 entries for this project
    fts_db = make_fts_db(config)
    try:
        fts_db.drop_by_project(slug)
    finally:
        fts_db.close()

    # 2. Delete the Qdrant collection (swallow errors — may not exist yet)
    try:
        vector_store.client.delete_collection(project.collection_name)
    except Exception:
        pass

    # 3. Delete all document records / folders for this project
    store: DocumentStore = app.state.document_store
    _store = store if config.storage_backend == "database" else None
    if _store is not None:
        all_docs = store.list_all()
        for doc in all_docs:
            if (doc.get("project") or default_slug) == slug:
                try:
                    _store.delete(doc["doc_id"])
                except Exception:
                    pass
    else:
        docs_dir = config.documents_dir
        if docs_dir.exists():
            for folder in list(docs_dir.iterdir()):
                mf = folder / "manifest.json"
                if not mf.exists():
                    continue
                try:
                    data = _json.loads(mf.read_text(encoding="utf-8"))
                    if (data.get("project") or default_slug) == slug:
                        shutil.rmtree(folder)
                except Exception:
                    pass

    # 4. Remove from registry
    if keep_registered:
        return {"deleted": slug}
    registry.delete(slug)

    # 5. If deleted project was active, reset to first remaining or clear
    if _runtime.get("active_project") == slug:
        remaining = registry.list()
        if remaining:
            _switch_active_project(remaining[0].slug, app)
        else:
            _runtime["active_project"] = ""
            _runtime["active_collection"] = ""

    return {"deleted": slug}
