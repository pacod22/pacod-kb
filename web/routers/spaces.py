"""The levels' pages: organisations, workspaces, private spaces, their documents and search.

Entries, their types and what is shared have routers of their own (entries.py,
entry_types.py, sharing.py).

Everything shown comes from kb-api, which decides what the person may see and do. A page that
changed something answers with a redirect, whose ``?done=`` names a sentence of :data:`_DONE`.
"""

from __future__ import annotations

import re
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Annotated, Any

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse, Response, StreamingResponse

from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.templates_config import templates

router = APIRouter(prefix="/kb/spaces")

# kb-api's ids: spc_…, doc_…, ent_…, typ_… (made on screen, the installation's too); std_… for
# the folder's types, with their keys.
_ID = re.compile(r"[a-z]{3}_[a-z0-9_]{1,64}")

_DONE = {
    "added": "Added. It can be found as soon as it has been read.",
    "added-advanced": "Added. Once it has been read, an AI model reads it for entries; what"
    " it found is shown with each file.",
    "extracting": "It is being read for entries. What was found is shown here once that is"
    " done.",
    "suggestion-accepted": "Accepted: it is saved.",
    "suggestion-declined": "Declined.",
    "erased": "It is being erased.",
    "erased-many": "They are being erased.",
    "workspace": "The workspace is there. Give it members next.",
    "organisation": "The organisation is in the knowledge base. Name its first curator next.",
    "renamed": "Renamed.",
    "removed": "It is being removed, with everything in it.",
    "saved": "Saved.",
    "file": "Added. It can be read here as soon as it has been processed.",
    "type-removed": "The type is no longer offered. Entries of it stay as they are.",
    "saved-no-file": "Saved. Its file could not be written, so kb-api keeps the type as it is"
    " here: its log says why.",
    "removed-no-file": "The type is no longer offered, and entries of it stay as they are. Its"
    " file could not be taken away, so kb-api leaves it aside: its log says why.",
    "proposed": "Proposed. Those who decide on it find it under Review.",
    "yours": "This is yours to decide: look it over and approve it.",
    "withdrawn": "Withdrawn.",
    "approved": "Approved. It is there now.",
    "declined": "Declined. Whoever proposed it is told.",
    "decided": "That is no longer waiting: it was decided or withdrawn meanwhile.",
    "erased-everywhere": "It is being erased, with every copy there may be.",
    "recovered": "Copied.",
    "published": "Published. Agents can read it from now on.",
    "unpublished": "Unpublished. Agents cannot read it any more.",
    "in": "Published.",
    "out": "Held back. Agents do not get it there any more.",
    "last": "It holds nothing else. To hold this back, unpublish it.",
    "agents-on": "Switched on. Agents that work for you can read this space from now on.",
    "agents-off": "Switched off. Agents cannot read this space any more.",
    "more-news": "There is more news on the page by now.",
}


@dataclass
class Place:
    """A space as kb-api shows it, and the organisation it is, or is in."""

    space: dict[str, Any]
    organisation: dict[str, Any]
    id_admin: bool

    @property
    def id(self) -> str:
        return str(self.space["id"])

    @property
    def kind(self) -> str:
        return str(self.space["kind"])

    @property
    def title(self) -> str:
        if self.kind == "private":
            return "Your private space"
        return str(self.space["name"])

    @property
    def readable(self) -> bool:
        return bool(self.space["may"]["read"])

    @property
    def has_members(self) -> bool:
        """Whether its members page is for this person."""
        if self.kind == "private":
            return False
        return bool(self.space["may"]["members"]) or (
            self.kind == "organisation" and self.id_admin
        )

    @property
    def leavers(self) -> int:
        """How many left something behind that this person may recover."""
        return int(self.space.get("leavers", 0))

    @property
    def has_settings(self) -> bool:
        if self.kind == "organisation":
            return self.id_admin
        return bool(self.space["may"]["curate"])

    @property
    def removable(self) -> bool:
        if self.kind == "organisation":
            return self.id_admin
        return self.kind == "workspace" and bool(self.organisation["may"]["curate"])


def places(tree: dict[str, Any]) -> list[Place]:
    """Every space of *tree*, an organisation's before those inside it."""
    found = []
    for organisation in tree["organisations"]:
        own = [organisation["private"]] if organisation["private"] else []
        for space in (organisation, *own, *organisation["workspaces"]):
            found.append(Place(space, organisation, tree["id_admin"]))
    return found


def check_id(value: str) -> str:
    if not _ID.fullmatch(value):
        raise not_found()
    return value


async def find(levels: Levels, space_id: str) -> Place:
    tree = await levels.tree()
    for place in places(tree):
        if place.id == space_id:
            return place
    raise not_found()


def back(path: str, done: str) -> RedirectResponse:
    sign = "&" if "?" in path else "?"
    told = f"{sign}done={done}" if done else ""
    return RedirectResponse(f"/kb/spaces{path}{told}", status_code=303)


def page(
    request: Request, template: str, context: dict[str, Any], *, error: KbApiError | None = None
) -> HTMLResponse:
    context.setdefault("done", _DONE.get(request.query_params.get("done", "")))
    context["error"] = error.message if error is not None else None
    return templates.TemplateResponse(
        request,
        template if "/" in template else f"spaces/{template}",
        context,
        status_code=error.status if error is not None else 200,
    )


# ---- all of them -----------------------------------------------------------------------------


@router.get("", response_class=HTMLResponse)
async def all_spaces(request: Request, levels: LevelsDep) -> HTMLResponse:
    return await _all(request, levels)


async def _all(
    request: Request, levels: Levels, error: KbApiError | None = None
) -> HTMLResponse:
    tree = await levels.tree()
    by_organisation: dict[str, list[Place]] = {}
    for place in places(tree):
        by_organisation.setdefault(str(place.organisation["id"]), []).append(place)
    waiting = sum(p.space["waiting"] for p in places(tree))
    notices = (await levels.get("notices"))["notices"]
    news = (await levels.get("watched"))["entries"]
    context = {
        "organisations": by_organisation.values(),
        "id_admin": tree["id_admin"],
        "waiting": waiting,
        "notices": notices,
        "news": len(news),
    }
    return page(request, "index.html", context, error=error)


# ---- organisations ---------------------------------------------------------------------------


@router.get("/add-organisation", response_class=HTMLResponse)
async def organisation_form(request: Request, levels: LevelsDep) -> HTMLResponse:
    return await _organisation_form(request, levels)


async def _organisation_form(
    request: Request, levels: Levels, error: KbApiError | None = None, **typed: str
) -> HTMLResponse:
    available = (await levels.get("organisations"))["organisations"]
    context = {"available": available, "typed": typed}
    return page(request, "add_organisation.html", context, error=error)


@router.post("/add-organisation")
async def add_organisation(
    request: Request,
    levels: LevelsDep,
    organisation: Annotated[str, Form()] = "",
    name: Annotated[str, Form()] = "",
    slug: Annotated[str, Form()] = "",
) -> Response:
    body = {"id": organisation} if organisation else {"name": name, "slug": slug}
    try:
        added = await levels.call("POST", "organisations", json=body)
    except KbApiError as exc:
        return await _organisation_form(request, levels, exc, name=name, slug=slug)
    return back(f"/{added['id']}/members", "organisation")


# ---- search ----------------------------------------------------------------------------------


@router.get("/search", response_class=HTMLResponse)
async def search(
    request: Request, levels: LevelsDep, q: str = "", where: str = ""
) -> HTMLResponse:
    """*where*: one space; blank: everywhere the person may read."""
    known = {p.id: p for p in places(await levels.tree()) if p.readable}
    context: dict[str, Any] = {"q": q, "where": where, "places": known, "results": None}
    context["entries"] = []
    if not q.strip():
        return page(request, "search.html", context)
    body: dict[str, Any] = {"query": q, "top_k": 20}
    if where:
        body["spaces"], body["shared"] = [where], False
    try:
        answer = await levels.call("POST", "search", json=body)
    except KbApiError as exc:
        if exc.status not in (404, 422):
            raise
        return page(request, "search.html", context, error=exc)
    results = [{**r, **_shown(r)} for r in answer["results"]]
    return page(
        request, "search.html", {**context, "results": results, "entries": answer["entries"]}
    )


def _shown(result: dict[str, Any]) -> dict[str, str]:
    """A passage without the line the index puts before it, which says where it stands."""
    path = [str(h) for h in result["heading_path"]]
    title = str(result.get("title") or (path[0] if path else (result["document"] or "")[:12]))
    lines = str(result["text"]).strip().splitlines()
    # pipeline/chunker.py: [the document's title > its headings]
    if lines and lines[0].startswith("[") and lines[0].endswith(" > ".join(["", *path]) + "]"):
        del lines[0]
    # kb_api/fields.py begins an entry's text with its type and title, which stand above it.
    if lines and (entry := result.get("entry")):
        if lines[0] == f"{entry['type']['name']}: {entry['title']}":
            del lines[0]
    if lines and lines[0].startswith("#") and lines[0].lstrip("#").strip() in (title, *path):
        del lines[0]
    return {
        "title": title,
        "where_in": " › ".join(h for h in path if h != title),
        "passage": "\n".join(lines).strip(),
    }


# ---- one document ----------------------------------------------------------------------------


@router.get("/documents/{document_id}", response_class=HTMLResponse)
async def document(request: Request, levels: LevelsDep, document_id: str) -> HTMLResponse:
    return page(request, "document.html", await _document(levels, document_id))


async def _document(levels: Levels, document_id: str) -> dict[str, Any]:
    doc = await levels.get("documents", check_id(document_id))
    place = await find(levels, doc["space"])
    entry = await levels.get("entries", doc["entry"]) if doc["entry"] else None
    # What its reading left to a person.
    waiting = (
        (await levels.get("documents", document_id, "suggestions"))["suggestions"]
        if doc.get("extraction")
        else []
    )
    return {"doc": doc, "place": place, "entry": entry, "waiting": waiting}


@router.post("/documents/{document_id}/suggestions/{suggestion_id}/{decision}")
async def decide(
    request: Request, levels: LevelsDep, document_id: str, suggestion_id: str, decision: str
) -> Response:
    """Accept or decline what a reading left to a person."""
    if decision not in ("accept", "decline"):
        raise not_found()
    try:
        await levels.call("POST", "suggestions", check_id(suggestion_id), decision)
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return page(request, "document.html", await _document(levels, document_id), error=exc)
    done = "suggestion-accepted" if decision == "accept" else "suggestion-declined"
    return back(f"/documents/{check_id(document_id)}", done)


@router.get("/documents/{document_id}/{kind}")
async def download(levels: LevelsDep, document_id: str, kind: str) -> StreamingResponse:
    if kind not in ("original", "markdown"):
        raise not_found()
    return await download_of(levels, "documents", check_id(document_id), kind)


async def download_of(levels: Levels, *path: str) -> StreamingResponse:
    """A file of kb-api's, passed on."""
    opened = levels.open(*path)
    answer = await opened.__aenter__()

    async def _pieces() -> AsyncIterator[bytes]:
        try:
            async for piece in answer.aiter_bytes():
                yield piece
        finally:
            await opened.__aexit__(None, None, None)

    # Never shown in the browser: a page someone added would run as a page of the UI.
    disposition = answer.headers.get("content-disposition", "")
    if not disposition.lower().startswith("attachment"):
        disposition = "attachment"
    return StreamingResponse(
        _pieces(),
        media_type="application/octet-stream",
        headers={"Content-Disposition": disposition, "X-Content-Type-Options": "nosniff"},
    )


@router.post("/documents/{document_id}/extract")
async def extract(request: Request, levels: LevelsDep, document_id: str) -> Response:
    """Read the document for entries (again)."""
    try:
        await levels.call("POST", "documents", check_id(document_id), "extract")
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return page(request, "document.html", await _document(levels, document_id), error=exc)
    return back(f"/documents/{document_id}", "extracting")


@router.post("/documents/{document_id}/erase")
async def erase(levels: LevelsDep, document_id: str) -> Response:
    doc = await levels.get("documents", check_id(document_id))
    await levels.call("DELETE", "documents", document_id)
    if doc["entry"]:
        return back(f"/entries/{doc['entry']}", "erased")
    return back(f"/{doc['space']}/documents", "erased")


# ---- one space -------------------------------------------------------------------------------


async def readable(levels: Levels, space_id: str) -> Place:
    place = await find(levels, check_id(space_id))
    if not place.readable:
        raise not_found()
    return place


@router.get("/{space_id}", response_class=HTMLResponse)
async def space(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """What is in it, by the types of entries, and what changed last."""
    place = await readable(levels, space_id)
    types = (await levels.get("spaces", space_id, "types"))["types"]
    latest = await levels.get("spaces", space_id, "entries", sort="-changed", count=8)
    context = {"place": place, "types": types, "latest": latest["entries"]}
    return page(request, "space.html", context)


@router.get("/{space_id}/documents", response_class=HTMLResponse)
async def documents(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    return await _documents(request, levels, space_id)


async def _documents(
    request: Request, levels: Levels, space_id: str, error: KbApiError | None = None
) -> HTMLResponse:
    place = await readable(levels, space_id)
    docs = (await levels.get("spaces", space_id, "documents"))["documents"]
    return page(request, "documents.html", _table(place, docs), error=error)


def _table(place: Place, docs: list[dict[str, Any]]) -> dict[str, Any]:
    # While something is under way the table asks for itself again.
    busy = any(
        d["status"] in ("sending", "reading", "erasing")
        or (d.get("read_for_entries") or {}).get("status") in ("waiting", "asking")
        for d in docs
    )
    return {"place": place, "docs": docs, "busy": busy}


@router.get("/{space_id}/documents/table", response_class=HTMLResponse)
async def documents_table(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """The table alone, for the page that shows it."""
    place = await find(levels, check_id(space_id))
    docs = (await levels.get("spaces", space_id, "documents"))["documents"]
    return templates.TemplateResponse(request, "spaces/_documents.html", _table(place, docs))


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


@router.post("/{space_id}/files")
async def add_files(
    request: Request,
    levels: LevelsDep,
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
        return await _documents(request, levels, space_id, told)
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
            )
        except KbApiError as exc:
            if exc.status not in (409, 413, 422):
                raise
            message = f"{file.filename}: {exc.message}"
            if exc.code == "name_taken":
                message += " Tick “Replace” to put this one in its place."
            refused.append(KbApiError(exc.status, exc.code, message))
    if refused:
        # Those that were taken are in the table by now.
        told = KbApiError(refused[0].status, "refused", "\n".join(e.message for e in refused))
        return await _documents(request, levels, space_id, told)
    return back(f"/{space_id}/documents", "added-advanced" if mode == "advanced" else "added")


@router.post("/{space_id}/pages")
async def add_page(
    request: Request,
    levels: LevelsDep,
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
        return await _documents(request, levels, space_id, exc)
    return back(f"/{space_id}/documents", "added")


@router.post("/{space_id}/workspaces")
async def add_workspace(
    request: Request, levels: LevelsDep, space_id: str, name: Annotated[str, Form()] = ""
) -> Response:
    try:
        added = await levels.call(
            "POST", "spaces", check_id(space_id), "workspaces", json={"name": name}
        )
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return await _all(request, levels, exc)
    return back(f"/{added['id']}/members", "workspace")


# ---- a space's name, and its end -------------------------------------------------------------


@router.get("/{space_id}/settings", response_class=HTMLResponse)
async def settings(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    return await _settings(request, levels, space_id)


async def _settings(
    request: Request, levels: Levels, space_id: str, error: KbApiError | None = None
) -> HTMLResponse:
    place = await find(levels, check_id(space_id))
    if not place.has_settings:
        raise not_allowed()
    return page(request, "settings.html", {"place": place}, error=error)


@router.post("/{space_id}/rename")
async def rename(
    request: Request, levels: LevelsDep, space_id: str, name: Annotated[str, Form()] = ""
) -> Response:
    try:
        await levels.call("PATCH", "spaces", check_id(space_id), json={"name": name})
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return await _settings(request, levels, space_id, exc)
    return back(f"/{space_id}/settings", "renamed")


@router.post("/{space_id}/remove")
async def remove(
    request: Request, levels: LevelsDep, space_id: str, name: Annotated[str, Form()] = ""
) -> Response:
    """*name*: typed again, so that nothing is removed by a slip."""
    place = await find(levels, check_id(space_id))
    if " ".join(name.split()).casefold() != str(place.space["name"]).casefold():
        wrong = KbApiError(422, "bad_name", "That is not its name. Nothing was removed.")
        return await _settings(request, levels, space_id, wrong)
    try:
        await levels.call("DELETE", "spaces", space_id)
    except KbApiError as exc:
        if exc.status != 409:
            raise
        return await _settings(request, levels, space_id, exc)
    return back("", "removed")
