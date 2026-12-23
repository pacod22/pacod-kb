"""The spaces' Qdrant collections, for kb's administrators: kb-ui's Qdrant pages show them beside
kb's own, read only.

Only kb-api's key reaches a level's collection at the pipeline (pipeline/api_routes/qdrant.py),
and kb-api lets kb's administrators (AI Management, as for Activity) read them, whatever spaces
they belong to, private ones included. Each look into a private space's collection is written
to the audit log (``vectors.read``). Nothing is changed here: a space's points change with its
documents, and its collection goes with it.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Annotated, Any, Literal

import httpx
from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from kb_api.asking import Asks
from kb_api.db import Person, Space, record
from kb_api.errors import not_allowed, not_found
from kb_api.pipeline_client import PipelineRefused

router = APIRouter(prefix="/v1")

_KINDS = ("organisation", "workspace", "private")


def _admin(ask: Asks) -> None:
    if not ask.access.kb_admin:
        raise not_allowed()


def _shown(s: Session, space: Space) -> dict[str, Any]:
    """The space a collection is of, as kb-ui names it: its kind, name, organisation and, of a
    private space, its owner."""
    organisation = s.scalars(
        select(Space).where(
            Space.kind == "organisation", Space.organisation_id == space.organisation_id
        )
    ).first()
    owner = s.get(Person, space.owner) if space.owner else None
    return {
        "id": space.id,
        "kind": space.kind,
        "name": space.name,
        "organisation": organisation.name if organisation is not None else "",
        "owner": (owner.name or owner.email) if owner is not None else "",
    }


def _space_of(s: Session, collection: str) -> Space | None:
    """The space whose project keeps *collection*: under its own name, or the project's until
    the pipeline has moved it (kb_api/worker.py)."""
    return s.scalars(
        select(Space).where(
            Space.kind.in_(_KINDS),
            Space.status != "erasing",
            or_(Space.collection == collection, Space.project == collection),
        )
    ).first()


async def _looks(ask: Asks, collection: str) -> dict[str, Any]:
    """The space of *collection*, for an administrator (else 403); 404 when it is no space's.
    A private space's is a look recorded."""
    _admin(ask)

    def _find(s: Session) -> dict[str, Any]:
        space = _space_of(s, collection)
        if space is None:
            raise not_found()
        if space.kind == "private":
            record(s, ask.access.sub, "vectors.read", space.id, collection)
        return _shown(s, space)

    return await ask.kb.db.run(_find)


def _found(answer: Any) -> Any:
    if answer is None:
        raise not_found()
    return answer


@router.get("/collections")
async def collections(ask: Asks) -> dict[str, Any]:
    """The spaces' collections, each with its space, its points and its indexed vectors."""
    _admin(ask)
    held = await ask.kb.pipeline.held_collections()

    def _theirs(s: Session) -> list[dict[str, Any]]:
        out = []
        for c in held:
            space = _space_of(s, str(c["name"]))
            if space is not None:
                out.append({**c, "space": _shown(s, space)})
        return out

    return {"collections": await ask.kb.db.run(_theirs)}


@router.get("/collections/{collection}")
async def collection(collection: str, ask: Asks) -> dict[str, Any]:
    space = await _looks(ask, collection)
    info = _found(await ask.kb.pipeline.read_collection(collection))
    return {**info, "space": space}


@router.get("/collections/{collection}/points")
async def points(
    collection: str,
    ask: Asks,
    offset: Annotated[str, Query(max_length=100)] = "",
    active_only: bool = True,
    doc_title: Annotated[str, Query(max_length=1000)] = "",
    page_size: Literal["50", "100", "1000", "2000", "5000", "all"] = "50",
) -> dict[str, Any]:
    """A page of points, without vectors; ``next_offset`` continues (blank: no more)."""
    await _looks(ask, collection)
    params = {
        "offset": offset, "active_only": active_only, "doc_title": doc_title,
        "page_size": page_size,
    }  # fmt: skip
    found: dict[str, Any] = _found(
        await ask.kb.pipeline.read_collection(collection, "points", params=params)
    )
    return found


@router.get("/collections/{collection}/points/{point_id}")
async def point(collection: str, point_id: str, ask: Asks) -> dict[str, Any]:
    await _looks(ask, collection)
    found: dict[str, Any] = _found(
        await ask.kb.pipeline.read_collection(collection, "points", point_id)
    )
    return found


class Searching(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    top_k: int = Field(default=10, ge=1, le=50)
    include_historical: bool = False


@router.post("/collections/{collection}/search")
async def search(collection: str, body: Searching, ask: Asks) -> dict[str, Any]:
    """The collection searched by meaning and by its words, its texts as they are."""
    await _looks(ask, collection)
    try:
        found: dict[str, Any] = await ask.kb.pipeline.search_collection(
            collection, body.model_dump()
        )
    except PipelineRefused as exc:
        if exc.status == 404:
            raise not_found() from exc
        raise
    return found


@router.get("/collections/{collection}/export")
async def export(
    collection: str,
    ask: Asks,
    point_ids: Annotated[list[str], Query(max_length=1000)] = [],  # noqa: B006 - FastAPI's
    doc_id: Annotated[str, Query(max_length=200)] = "",
    doc_title: Annotated[str, Query(max_length=1000)] = "",
) -> StreamingResponse:
    """The points' payloads as one JSON file: the chosen ones, a document's, or all of them."""
    await _looks(ask, collection)
    params = {"point_ids": point_ids, "doc_id": doc_id, "doc_title": doc_title}
    opened = ask.kb.pipeline.export_collection(collection, params)
    try:
        answer: httpx.Response = await opened.__aenter__()
    except PipelineRefused as exc:
        raise not_found() from exc

    async def _pieces() -> AsyncIterator[bytes]:
        try:
            async for piece in answer.aiter_bytes():
                yield piece
        finally:
            await opened.__aexit__(None, None, None)

    passed_on = ("content-type", "content-disposition")
    return StreamingResponse(
        _pieces(), headers={k: v for k, v in answer.headers.items() if k in passed_on}
    )
