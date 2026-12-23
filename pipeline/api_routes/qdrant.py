"""Qdrant's collections, for the UI's Qdrant pages: list, browse, search, export, create, rename,
delete, and snapshots.

**Which collections are kb's.** Qdrant may be shared with other products (pacod-qdrant on
pacod-net: pacod-ap keeps its pacod_* collections there). These routes show and touch only
kb's: names that start with ``KB_QDRANT_COLLECTION_PREFIX`` (default ``kb_``; kb's default
collection is kb_chunks), and the collections kb's projects own, whose names may predate the
prefix. Never a level's (``kbl_``) to the ordinary key or kb-ui's: what an organisation, a
workspace or a person keeps is not for the holders of kb's platform roles. kb-api's key reads a
level's too (list, look, browse, a point, search, export), for kb's administrators, whom kb-api
alone lets read them and records doing so (kb_api/vector_collections.py); nobody changes one
here, it changes with its space's documents. Anything else is a 404, as if it did not exist. An
empty prefix allows every collection but the levels' (a Qdrant of kb's own).

**Either mode.** The routes use the pipeline's own Qdrant client, so they work with an embedded
Qdrant too; snapshots alone need a server (``QDRANT_MODE=server``), whose HTTP API they use, and
answer 409 without one.

**Who may do what** is the UI's to decide, as for every route of the pipeline: viewers read
and search; editors create collections and snapshots, and delete points (by id, or a document's
by ``doc_id``); admins delete and rename collections, delete superseded points, and delete and
restore snapshots. A collection a project owns is deleted or renamed with its project, not here
(409).
"""

from __future__ import annotations

import json
import logging
import os
import re
import uuid
from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime
from typing import Annotated, Any, Literal
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from qdrant_client import QdrantClient
from qdrant_client.models import (
    CreateAlias,
    CreateAliasOperation,
    DeleteAlias,
    DeleteAliasOperation,
    Distance,
    FieldCondition,
    Filter,
    FilterSelector,
    IsNullCondition,
    MatchValue,
    PayloadField,
    PointIdsList,
    PointStruct,
    VectorParams,
)

from pipeline import levels
from pipeline.api import AuthDep
from pipeline.api_routes.query import QueryRequest, query
from pipeline.config import Config
from pipeline.projects import LEVEL_PREFIX, is_level

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter(prefix="/qdrant/collections")

# "all" stops here, so a large collection cannot fill the UI's memory; next_offset goes on.
_BROWSE_ALL_MAX = 10_000
_SNAPSHOT = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$")
_DISTANCES = {"Cosine": Distance.COSINE, "Dot": Distance.DOT, "Euclid": Distance.EUCLID}


def collection_prefix() -> str:
    return os.environ.get("KB_QDRANT_COLLECTION_PREFIX", "kb_").strip()


def _client(request: Request) -> QdrantClient:
    client: QdrantClient = request.app.state.vector_store.client
    return client


def _owners(request: Request, *, levels_too: bool = False) -> dict[str, str]:
    """Collection -> the slug of the project that owns it; levels' left out, unless
    *levels_too*."""
    registry = getattr(request.app.state, "project_registry", None)
    projects = registry.list() if registry is not None else []
    return {
        p.collection_name: p.slug
        for p in projects
        if levels_too or not is_level(p.collection_name)
    }


def _is_kbs(name: str, owners: dict[str, str]) -> bool:
    prefix = collection_prefix()
    return not is_level(name) and (not prefix or name.startswith(prefix) or name in owners)


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail="Collection not found")


def kb_collection(collection: str, request: Request) -> str:
    """The path's collection, when it is kb's and exists (else 404)."""
    if not _is_kbs(collection, _owners(request)):
        raise _not_found()
    if not _client(request).collection_exists(collection):
        raise _not_found()
    return collection


KbCollection = Annotated[str, Depends(kb_collection)]


def readable_collection(collection: str, request: Request, _auth: AuthDep) -> str:
    """The path's collection, when the caller may read it and it exists (else 404): kb's, and
    to kb-api a level's too. After the key check, which says who is asking."""
    if levels.by_levels_key() and is_level(collection):
        if not _client(request).collection_exists(collection):
            raise _not_found()
        return collection
    return kb_collection(collection, request)


ReadableCollection = Annotated[str, Depends(readable_collection)]


def _new_name(request: Request, name: str) -> str:
    """A name for a new collection: kb's prefix, no level's, none taken (400, 409)."""
    name = name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name the collection.")
    if is_level(name):
        raise HTTPException(
            status_code=400, detail=f"Names starting with {LEVEL_PREFIX} are reserved."
        )
    prefix = collection_prefix()
    if prefix and not name.startswith(prefix):
        raise HTTPException(
            status_code=400,
            detail=f"Collection names start with {prefix}: the Qdrant server may be shared, and "
            "only kb's collections are shown.",
        )
    if _client(request).collection_exists(name):
        raise HTTPException(status_code=409, detail=f"There is a collection {name} already.")
    return name


def _not_a_projects(request: Request, collection: str) -> None:
    """409 for a collection a project owns: it goes, or changes, with its project."""
    slug = _owners(request).get(collection)
    if slug is not None:
        raise HTTPException(
            status_code=409,
            detail=f"The project {slug} keeps its documents here: change or delete the project.",
        )


def _vectors(info: Any) -> tuple[int, Distance]:
    """Size and distance of a collection's vectors (the first, when they are named)."""
    params = info.config.params.vectors
    if isinstance(params, dict):
        params = next(iter(params.values()))
    return int(params.size), params.distance


def _point(record: Any) -> dict[str, Any]:
    p = dict(record.payload or {})
    return {
        "id": str(record.id),
        "chunk_id": p.get("chunk_id", ""),
        "source_id": p.get("source_id", ""),
        "title": p.get("title", ""),
        "heading_path": p.get("heading_path", []),
        "heading_level": p.get("heading_level", 0),
        "sequence": p.get("sequence", 0),
        "valid_until": p.get("valid_until"),
        "extraction_method": p.get("extraction_method", ""),
        "confidence": p.get("confidence", 1.0),
    }


def _point_id(value: str) -> int | str:
    """A point's id as Qdrant has them: a number or a UUID; 404 otherwise."""
    if value.isdigit():
        return int(value)
    try:
        return str(uuid.UUID(value))
    except ValueError:
        raise HTTPException(status_code=404, detail="Point not found") from None


# ---- collections --------------------------------------------------------------------------------


@router.get("")
def list_collections(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """kb's collections, and whether snapshots can be taken here."""
    config: Config = request.app.state.config
    to_kb_api = levels.by_levels_key()
    client, owners = _client(request), _owners(request, levels_too=to_kb_api)
    shown = []
    for c in client.get_collections().collections:
        if not (_is_kbs(c.name, owners) or (to_kb_api and is_level(c.name))):
            continue
        try:
            info = client.get_collection(c.name)
            points, vectors = info.points_count or 0, info.indexed_vectors_count or 0
        except Exception:
            points = vectors = 0
        shown.append(
            {
                "name": c.name,
                "points": points,
                "indexed_vectors": vectors,
                "project": owners.get(c.name),
            }
        )
    return {
        "mode": config.qdrant_mode,
        "snapshots": _snapshots_here(config),
        "prefix": collection_prefix(),
        "collections": sorted(shown, key=lambda c: c["name"]),
    }


class NewCollection(BaseModel):
    name: str = Field(max_length=255)
    vector_size: int = Field(default=1024, ge=1, le=65536)
    distance: Literal["Cosine", "Dot", "Euclid"] = "Cosine"


@router.post("", status_code=201)
def create_collection(body: NewCollection, request: Request, _auth: AuthDep) -> dict[str, Any]:
    name = _new_name(request, body.name)
    vectors = VectorParams(size=body.vector_size, distance=_DISTANCES[body.distance])
    _client(request).create_collection(collection_name=name, vectors_config=vectors)
    return {"name": name}


@router.get("/{collection}")
def get_collection(
    collection: ReadableCollection, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    client = _client(request)
    info = client.get_collection(collection)
    size, distance = _vectors(info)
    try:
        aliases = [a.alias_name for a in client.get_collection_aliases(collection).aliases]
    except Exception:
        aliases = []
    return {
        "name": collection,
        "status": str(getattr(info.status, "value", info.status)),
        "points": info.points_count or 0,
        "indexed_vectors": info.indexed_vectors_count or 0,
        "vector_size": size,
        "distance": str(getattr(distance, "value", distance)),
        "aliases": aliases,
        "project": _owners(request, levels_too=is_level(collection)).get(collection),
        "active": request.app.state.vector_store.collection_name == collection,
    }


@router.delete("/{collection}")
def delete_collection(collection: KbCollection, request: Request, _auth: AuthDep) -> dict[str, Any]:
    _not_a_projects(request, collection)
    _client(request).delete_collection(collection)
    return {"deleted": collection}


class Renaming(BaseModel):
    new_name: str = Field(max_length=255)


@router.post("/{collection}/rename")
def rename_collection(
    collection: KbCollection, body: Renaming, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    """Into a new collection with the same vectors and payloads, its aliases moved along; the
    old one goes."""
    _not_a_projects(request, collection)
    new = _new_name(request, body.new_name)
    client = _client(request)
    size, distance = _vectors(client.get_collection(collection))
    client.create_collection(
        collection_name=new, vectors_config=VectorParams(size=size, distance=distance)
    )
    offset: Any = None
    while True:
        batch, offset = client.scroll(
            collection_name=collection,
            offset=offset,
            limit=500,
            with_vectors=True,
            with_payload=True,
        )
        if batch:
            moved = [
                PointStruct(id=r.id, vector=r.vector or {}, payload=r.payload or {})  # type: ignore[arg-type]
                for r in batch
            ]
            client.upsert(collection_name=new, points=moved)
        if offset is None:
            break
    for alias in client.get_collection_aliases(collection).aliases:
        create = CreateAlias(collection_name=new, alias_name=alias.alias_name)
        client.update_collection_aliases(
            change_aliases_operations=[
                DeleteAliasOperation(delete_alias=DeleteAlias(alias_name=alias.alias_name)),
                CreateAliasOperation(create_alias=create),
            ]
        )
    client.delete_collection(collection)
    return {"name": new, "was": collection}


# ---- points -------------------------------------------------------------------------------------


@router.get("/{collection}/points")
def browse_points(
    collection: ReadableCollection,
    request: Request,
    _auth: AuthDep,
    offset: Annotated[str, Query(max_length=100)] = "",
    active_only: bool = True,
    doc_title: Annotated[str, Query(max_length=1000)] = "",
    page_size: Literal["50", "100", "1000", "2000", "5000", "all"] = "50",
) -> dict[str, Any]:
    """A page of points, without vectors; ``next_offset`` continues (blank: no more)."""
    client = _client(request)
    must: list[Any] = []
    if active_only:
        must.append(IsNullCondition(is_null=PayloadField(key="valid_until")))
    if doc_title:
        must.append(FieldCondition(key="title", match=MatchValue(value=doc_title)))
    where = Filter(must=must) if must else None
    start: Any = _point_id(offset) if offset else None
    records: list[Any] = []
    following: Any = None
    while True:
        limit = 1000 if page_size == "all" else int(page_size)
        batch, following = client.scroll(
            collection_name=collection,
            limit=limit,
            offset=start,
            with_payload=True,
            with_vectors=False,
            scroll_filter=where,
        )
        records.extend(batch)
        if page_size != "all" or following is None or len(records) >= _BROWSE_ALL_MAX:
            break
        start = following
    return {
        "points": [_point(r) for r in records],
        "next_offset": "" if following is None else str(following),
    }


@router.get("/{collection}/points/{point_id}")
def get_point(
    collection: ReadableCollection, point_id: str, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    found = _client(request).retrieve(
        collection_name=collection, ids=[_point_id(point_id)], with_payload=True
    )
    if not found:
        raise HTTPException(status_code=404, detail="Point not found")
    return {"id": str(found[0].id), "payload": dict(found[0].payload or {})}


@router.delete("/{collection}/points/{point_id}")
def delete_point(
    collection: KbCollection, point_id: str, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    _client(request).delete(
        collection_name=collection, points_selector=PointIdsList(points=[_point_id(point_id)])
    )
    return {"deleted": point_id}


class Deleting(BaseModel):
    mode: Literal["doc_id", "superseded"]
    doc_id: str = Field(default="", max_length=200)


@router.post("/{collection}/points/delete")
def delete_points(
    collection: KbCollection, body: Deleting, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    """A document's points (``doc_id``), or every superseded one."""
    doc_id = body.doc_id.strip()
    if body.mode == "doc_id":
        if not doc_id:
            raise HTTPException(status_code=422, detail="Name the document (doc_id).")
        where = Filter(must=[FieldCondition(key="source_id", match=MatchValue(value=doc_id))])
    else:
        where = Filter(must_not=[IsNullCondition(is_null=PayloadField(key="valid_until"))])
    _client(request).delete(
        collection_name=collection, points_selector=FilterSelector(filter=where)
    )
    return {"deleted": body.mode, "doc_id": doc_id or None}


@router.get("/{collection}/export")
def export_points(
    collection: ReadableCollection,
    request: Request,
    _auth: AuthDep,
    point_ids: Annotated[list[str], Query(max_length=1000)] = [],  # noqa: B006 - FastAPI's
    doc_id: Annotated[str, Query(max_length=200)] = "",
    doc_title: Annotated[str, Query(max_length=1000)] = "",
) -> StreamingResponse:
    """The points' payloads as one JSON file, written as they are read: the chosen ones, a
    document's (by ``doc_id`` or ``doc_title``), or all of them."""
    client = _client(request)
    ids = [_point_id(p) for p in point_ids]

    def _records() -> Iterator[Any]:
        if ids:
            yield from client.retrieve(collection_name=collection, ids=ids, with_payload=True)
            return
        where = None
        if doc_id:
            where = Filter(must=[FieldCondition(key="source_id", match=MatchValue(value=doc_id))])
        elif doc_title:
            where = Filter(must=[FieldCondition(key="title", match=MatchValue(value=doc_title))])
        offset: Any = None
        while True:
            batch, offset = client.scroll(
                collection_name=collection,
                limit=500,
                offset=offset,
                with_payload=True,
                with_vectors=False,
                scroll_filter=where,
            )
            yield from batch
            if offset is None:
                return

    def _file() -> Iterator[str]:
        head = {
            "collection": collection,
            "exported_at": datetime.now(UTC).isoformat(),
            "doc_id": doc_id or None,
        }
        yield json.dumps(head, ensure_ascii=False, indent=2)[:-2] + ',\n  "points": ['
        count = 0
        for record in _records():
            point = {**dict(record.payload or {}), "_point_id": str(record.id)}
            yield ("," if count else "") + "\n    " + json.dumps(point, ensure_ascii=False)
            count += 1
        yield f'\n  ],\n  "point_count": {count}\n}}\n'

    if doc_title:
        what = doc_title[:20].replace(" ", "_").lower()
    elif doc_id:
        what = doc_id[:8]
    else:
        what = "selected" if ids else "all"
    stamp = datetime.now(UTC).strftime("%Y%m%d_%H%M%S")
    return StreamingResponse(
        _file(),
        media_type="application/json",
        headers={"Content-Disposition": _attachment(f"qdrant_{collection}_{what}_{stamp}.json")},
    )


def _attachment(name: str) -> str:
    """A latin-1 header: an ASCII fallback, and the real UTF-8 name as RFC 5987 says."""
    ascii_name = name.encode("ascii", "replace").decode("ascii").replace("?", "_")
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name, safe='')}"


class Searching(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    top_k: int = Field(default=10, ge=1, le=50)
    include_historical: bool = False


@router.post("/{collection}/search")
def search(
    collection: ReadableCollection, body: Searching, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    """POST /query in this collection, its texts unwrapped for a person to read."""
    asked = QueryRequest(
        query=body.query,
        top_k=body.top_k,
        include_historical=body.include_historical,
        collection=collection,
        wrap_untrusted=False,
    )
    return query(asked, request, None)


# ---- snapshots: a Qdrant server's -----------------------------------------------------------


def _snapshots_here(config: Config) -> bool:
    return config.qdrant_mode == "server" and bool(config.qdrant_url)


def _server(request: Request) -> httpx.AsyncClient:
    """Qdrant's HTTP API; 409 without a server. ``app.state.qdrant_transport``: the tests'."""
    config: Config = request.app.state.config
    if not _snapshots_here(config):
        raise HTTPException(
            status_code=409, detail="Snapshots need a Qdrant server (QDRANT_MODE=server)."
        )
    headers = {"api-key": config.qdrant_api_key} if config.qdrant_api_key else {}
    return httpx.AsyncClient(
        base_url=str(config.qdrant_url).rstrip("/"),
        headers=headers,
        timeout=httpx.Timeout(300.0, connect=10.0),
        transport=getattr(request.app.state, "qdrant_transport", None),
    )


def _snapshot(name: str) -> str:
    if not _SNAPSHOT.fullmatch(name) or ".." in name:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    return name


def _path(collection: str, *rest: str) -> str:
    return "/".join(
        ["/collections", quote(collection, safe=""), *(quote(r, safe="") for r in rest)]
    )


async def _ask(server: httpx.AsyncClient, method: str, path: str, **kwargs: Any) -> Any:
    """Qdrant's ``result``; its refusal as 404 or 502, out of reach as 503; 504 when it took
    longer than ``_server``'s 300 s to answer, since a snapshot made, deleted or restored with
    ``wait`` may still be under way there."""
    try:
        r = await server.request(method, path, **kwargs)
    except (httpx.ReadTimeout, httpx.WriteTimeout) as exc:
        logger.warning("Qdrant did not answer in time: %s", exc)
        raise HTTPException(status_code=504, detail="Qdrant did not answer within 300 s.") from exc
    except httpx.HTTPError as exc:
        logger.warning("Qdrant cannot be reached: %s", exc)
        raise HTTPException(status_code=503, detail="Qdrant cannot be reached.") from exc
    _check(r)
    return r.json().get("result") if r.content else None


def _check(r: httpx.Response) -> None:
    if r.is_success:
        return
    if r.status_code == 404:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    try:
        said = str(r.json().get("status", {}).get("error") or "")
    except (ValueError, AttributeError):
        said = r.text[:300]
    raise HTTPException(status_code=502, detail=f"Qdrant answered {r.status_code}: {said}")


@router.get("/{collection}/snapshots")
async def list_snapshots(
    collection: KbCollection, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    async with _server(request) as server:
        found = await _ask(server, "GET", _path(collection, "snapshots")) or []
    shown = [
        {"name": s.get("name"), "size": s.get("size"), "created_at": s.get("creation_time")}
        for s in found
    ]
    return {"snapshots": sorted(shown, key=lambda s: str(s["created_at"] or ""), reverse=True)}


@router.post("/{collection}/snapshots", status_code=201)
async def create_snapshot(
    collection: KbCollection, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    async with _server(request) as server:
        made = await _ask(server, "POST", _path(collection, "snapshots"), params={"wait": "true"})
    return {"name": (made or {}).get("name"), "size": (made or {}).get("size")}


@router.delete("/{collection}/snapshots/{name}")
async def delete_snapshot(
    collection: KbCollection, name: str, request: Request, _auth: AuthDep
) -> dict[str, Any]:
    path = _path(collection, "snapshots", _snapshot(name))
    async with _server(request) as server:
        await _ask(server, "DELETE", path, params={"wait": "true"})
    return {"deleted": name}


@router.get("/{collection}/snapshots/{name}")
async def download_snapshot(
    collection: KbCollection, name: str, request: Request, _auth: AuthDep
) -> StreamingResponse:
    """The snapshot's file, passed on as Qdrant sends it."""
    path = _path(collection, "snapshots", _snapshot(name))
    server = _server(request)
    try:
        r = await server.send(server.build_request("GET", path), stream=True)
    except httpx.HTTPError as exc:
        await server.aclose()
        raise HTTPException(status_code=503, detail="Qdrant cannot be reached.") from exc
    if not r.is_success:
        await r.aread()
        await r.aclose()
        await server.aclose()
        _check(r)

    async def _body() -> AsyncIterator[bytes]:
        try:
            async for chunk in r.aiter_bytes(65536):
                yield chunk
        finally:
            await r.aclose()
            await server.aclose()

    headers = {"Content-Disposition": _attachment(name)}
    if r.headers.get("content-length"):
        headers["Content-Length"] = r.headers["content-length"]
    return StreamingResponse(_body(), media_type="application/octet-stream", headers=headers)


@router.post("/{collection}/snapshots/restore")
async def restore_snapshot(
    collection: KbCollection,
    request: Request,
    _auth: AuthDep,
    file: Annotated[UploadFile, File()],
) -> dict[str, Any]:
    """Recover the collection from a snapshot's file, sent on to Qdrant as it is read (the
    upload waits on disk, never whole in memory)."""
    sent = {"snapshot": (file.filename or "snapshot", file.file, "application/octet-stream")}
    async with _server(request) as server:
        path = _path(collection, "snapshots", "upload")
        await _ask(
            server, "POST", path, params={"wait": "true", "priority": "snapshot"}, files=sent
        )
    return {"restored": collection}
