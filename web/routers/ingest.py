"""Ingest and Documents: the one place where documents are added, and the one list of them.

**Where** a document goes is chosen on Ingest: the shared project that is active, for kb's
editors (web/routers/pipeline.py posts it to the pipeline, as before), or a space the person may
add to. A space's documents go through kb-api as the person, never with the pipeline's own key,
which reaches no space (pipeline/levels.py): kb-api decides where they may add, and keeps what
goes to AI and what was read for entries (docs/levels.md).

Documents lists the shared project's documents for those with a kb role, and the documents of
every space they may read; kb's administrators see every space's, other people's private spaces'
too, by name only. Those with a role in organisations or workspaces alone see their spaces here,
nothing shared.
"""

from __future__ import annotations

import asyncio
from typing import Annotated, Any

import httpx
from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, Response

from web.auth import Principal, require_person
from web.dependencies import PipelineClientDep
from web.kb_api import KbApiError, Levels, LevelsDep, MaybeLevelsDep, not_found
from web.roles import role_satisfies
from web.routers import pipeline
from web.routers.spaces import Place, back, check_id, page, places, under_way
from web.templates_config import templates

router = APIRouter(prefix="/kb/pipeline", dependencies=[Depends(require_person)])
space_router = APIRouter(prefix="/kb/spaces")

Me = Annotated[Principal, Depends(require_person)]

# Of a space's documents, which each of Documents' filters shows (blank: all). Spaces replace
# a document in place: none is superseded.
_SPACE_STATUS: dict[str, tuple[str, ...]] = {
    "active": ("ok",),
    "error": ("held", "failed"),
    "superseded": (),
}


def _reads_shared(me: Principal) -> bool:
    """Whether they see the shared projects: any kb role."""
    return role_satisfies(me.role, "viewer")


# ---- Ingest ----------------------------------------------------------------------------------


@router.get("/ingest", response_class=HTMLResponse)
async def ingest_form(
    request: Request,
    me: Me,
    levels: MaybeLevelsDep,
    client: PipelineClientDep,
    where: str = "",
    supersedes: str = "",
) -> HTMLResponse:
    """*where*: ``shared``, or the id of a space; blank: shared for kb's editors, otherwise the
    first space the person may add to."""
    return await ingest_page(request, me, levels, client, where, supersedes)


async def ingest_page(
    request: Request,
    me: Principal,
    levels: Levels | None,
    client: httpx.AsyncClient,
    where: str = "",
    supersedes: str = "",
    error: KbApiError | None = None,
) -> HTMLResponse:
    shared = _reads_shared(me)
    writable: list[Place] = []
    trouble = ""
    if levels is not None and me.levels:
        try:
            writable = [p for p in places(await levels.tree()) if p.space["may"]["write"]]
        except KbApiError as exc:
            if exc.status == 401 or not shared:
                raise
            trouble = exc.message  # what is shared can still be added
    chosen: Place | None = None
    if where == "shared":
        if not shared:
            raise not_found()
    elif where:
        chosen = next((p for p in writable if p.id == check_id(where)), None)
        if chosen is None:
            raise not_found()
    elif writable and not role_satisfies(me.role, "editor"):
        chosen = writable[0]
    groups: dict[str, list[Place]] = {}
    for place in writable:
        groups.setdefault(str(place.organisation["name"]), []).append(place)
    context: dict[str, Any] = {
        "levels_on": levels is not None,
        "shared": shared,
        "place": chosen,
        "groups": list(groups.items()),
        "settings": {},
        "trouble": trouble,
    }
    if shared:
        context.update(await pipeline.ingest_context(client, supersedes))
    return page(request, "pipeline/ingest.html", context, error=error)


# ---- adding to a space -----------------------------------------------------------------------


def _folder(paths: list[str], index: int, file: UploadFile) -> str:
    """The folders a file came from: what the page said of it (a picked folder's files), or
    the path some browsers send as its name."""
    given = paths[index] if index < len(paths) else ""
    if not given and "/" in (file.filename or "").replace("\\", "/"):
        given = file.filename or ""
    return given


def _hidden(folder: str, name: str) -> bool:
    """Whether a file of a picked folder is a hidden one, or in a hidden folder."""
    if not folder:
        return False  # chosen by itself
    parts = (folder + "/" + name).replace("\\", "/").split("/")
    return any(part.startswith(".") and part not in (".", "..") for part in parts)


@space_router.post("/{space_id}/files")
async def add_files(
    request: Request,
    levels: LevelsDep,
    client: PipelineClientDep,
    space_id: str,
    files: Annotated[list[UploadFile | str] | None, File()] = None,
    replace: Annotated[bool, Form()] = False,
    mode: Annotated[str, Form()] = "basic",
    paths: Annotated[list[str] | None, Form()] = None,
) -> Response:
    """*mode*: basic, or advanced (read for entries too). *paths*: of each file, in their
    order, the folder path the page took from a picked folder; blank for single files."""
    mode = "advanced" if mode == "advanced" else "basic"
    files = files or []
    paths = paths if paths is not None and len(paths) == len(files) else []
    refused: list[KbApiError] = []
    # A picker left empty comes as a file with no name, which arrives as text. A picked folder's
    # hidden files (.DS_Store, .git/…) are no documents.
    chosen = [
        (i, f)
        for i, f in enumerate(files)
        if not isinstance(f, str) and not _hidden(_folder(paths, i, f), f.filename or "")
    ]
    if not chosen:  # the pickers, left empty
        told = KbApiError(422, "no_files", "Choose files, or a folder.")
        return await ingest_page(request, levels.me, levels, client, space_id, error=told)
    for index, file in chosen:
        try:
            await levels.call(
                "POST", "spaces", check_id(space_id), "documents",
                files={"file": (file.filename or "", file.file)},
                data={
                    "replace": str(replace).lower(),
                    "mode": mode,
                    "path": _folder(paths, index, file),
                },
            )  # fmt: skip
        except KbApiError as exc:
            if exc.status not in (409, 413, 422):
                raise
            message = f"{file.filename}: {exc.message}"
            if exc.code == "name_taken":
                message += " Tick “Replace” to put this one in its place."
            refused.append(KbApiError(exc.status, exc.code, message))
    if refused:
        lines = [e.message for e in refused]
        if len(refused) < len(chosen):
            lines.append("The others were added: they are in the space's Documents.")
        told = KbApiError(refused[0].status, "refused", "\n".join(lines))
        return await ingest_page(request, levels.me, levels, client, space_id, error=told)
    return back(f"/{space_id}/documents", "added-advanced" if mode == "advanced" else "added")


@space_router.post("/{space_id}/pages")
async def add_page(
    request: Request,
    levels: LevelsDep,
    client: PipelineClientDep,
    space_id: str,
    url: Annotated[str, Form()] = "",
    replace: Annotated[bool, Form()] = False,
) -> Response:
    body = {"url": url, "replace": replace}
    try:
        await levels.call("POST", "spaces", check_id(space_id), "pages", json=body)
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return await ingest_page(request, levels.me, levels, client, space_id, error=exc)
    return back(f"/{space_id}/documents", "added")


# ---- Documents -------------------------------------------------------------------------------


@router.get("/documents", response_class=HTMLResponse)
async def documents(
    request: Request,
    me: Me,
    levels: MaybeLevelsDep,
    client: PipelineClientDep,
    status: str = "",
) -> HTMLResponse:
    shared = _reads_shared(me)
    manifests: list[dict[str, Any]] = []
    active_project = ""
    if shared:
        manifests, active_project = await pipeline.shared_documents(client, status)
    space_docs, trouble = await _space_rows(levels, me, status)
    context = {
        "levels_on": levels is not None,
        "shared": shared,
        "manifests": manifests,
        "active_project": active_project,
        "space_docs": space_docs,
        "busy": under_way(space_docs),
        "status": status,
        "trouble": trouble,
    }
    return templates.TemplateResponse(request, "pipeline/documents.html", context)


@router.get("/documents/spaces", response_class=HTMLResponse)
async def space_documents(
    request: Request, me: Me, levels: MaybeLevelsDep, status: str = ""
) -> HTMLResponse:
    """The spaces' rows alone, for Documents while any of them is under way."""
    space_docs, _ = await _space_rows(levels, me, status)
    context = {
        "levels_on": levels is not None,
        "shared": _reads_shared(me),
        "space_docs": space_docs,
        "busy": under_way(space_docs),
        "status": status,
    }
    return templates.TemplateResponse(request, "pipeline/_space_rows.html", context)


async def _space_rows(
    levels: Levels | None, me: Principal, status: str
) -> tuple[list[dict[str, Any]], str]:
    """The spaces' documents the person sees, newest first, each with ``where`` it is and
    whether they ``may_read`` it; and what went wrong, for those who see shared ones still."""
    if levels is None:
        return [], ""
    try:
        if role_satisfies(me.role, "admin"):
            rows: list[dict[str, Any]] = (await levels.get("documents"))["documents"]
        elif me.levels:
            rows = await _readable_rows(levels)
        else:
            rows = []
    except KbApiError as exc:
        if exc.status == 401 or not _reads_shared(me):
            raise
        return [], exc.message
    if status in _SPACE_STATUS:
        rows = [d for d in rows if d["status"] in _SPACE_STATUS[status]]
    return rows, ""


async def _readable_rows(levels: Levels) -> list[dict[str, Any]]:
    readable = [p for p in places(await levels.tree()) if p.readable]

    async def _of(place: Place) -> list[dict[str, Any]]:
        try:
            answer = await levels.get("spaces", place.id, "documents")
        except KbApiError as exc:
            if exc.status != 404:  # removed since
                raise
            return []
        docs: list[dict[str, Any]] = answer["documents"]
        where = {
            "id": place.id,
            "kind": place.kind,
            "name": place.space["name"],
            "organisation": place.organisation["name"],
            "owner": "",
            "mine": place.kind == "private",
        }
        return [{**d, "where": where, "may_read": True} for d in docs]

    found = await asyncio.gather(*(_of(p) for p in readable))
    rows = [d for docs in found for d in docs]
    return sorted(rows, key=lambda d: str(d["added_at"]), reverse=True)
