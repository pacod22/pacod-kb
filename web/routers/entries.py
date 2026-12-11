"""Entries of a space: lists of them, one of them, and the form that changes it.

As with the levels' other pages, kb-api decides what may be seen and changed; the fields a page
shows are those of the entry's type (web/entry_fields.py).
"""

from __future__ import annotations

import asyncio
from typing import Annotated, Any
from urllib.parse import urlencode

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, Response

from web import entry_fields
from web.entry_fields import Field
from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.spaces import Place, back, check_id, find, page, places, readable
from web.templates_config import templates

router = APIRouter(prefix="/kb/spaces")
templates.env.filters.update(grouped=entry_fields.grouped, site=entry_fields.site)

PER_PAGE = 50
VIEWS = ("table", "cards")


async def type_of(levels: Levels, space_id: str, type_id: str) -> dict[str, Any]:
    """The type, as entries in the space can have it."""
    for found in (await levels.get("spaces", space_id, "types"))["types"]:
        if found["id"] == type_id:
            return dict(found)
    raise not_found()


# ---- lists -----------------------------------------------------------------------------------


@router.get("/{space_id}/entries", response_class=HTMLResponse)
async def entries(
    request: Request,
    levels: LevelsDep,
    space_id: str,
    type: str = "",
    q: str = "",
    view: str = "",
    sort: str = "title",
    at: int = 1,
) -> HTMLResponse:
    """*at*: which page of them. A field's filter is the parameter ``f.`` and its key."""
    place = await readable(levels, space_id)
    of = await type_of(levels, space_id, check_id(type))
    fields = entry_fields.here(of["fields"], place.kind)
    known = {f["key"]: f for f in fields}
    asked = {
        name[2:]: value
        for name, value in request.query_params.items()
        if name.startswith("f.") and value and name[2:] in known
    }
    at = max(1, min(at, 10_000))
    found = await levels.get(
        "spaces", space_id, "entries",
        type=of["id"], q=q[:4000], sort=sort, start=(at - 1) * PER_PAGE, count=PER_PAGE,
        where=[f"{key}:{value}" for key, value in asked.items()],
    )  # fmt: skip
    view = view if view in of["views"] else of["views"][0]
    params = {"type": of["id"], "q": q, "view": view, "sort": sort}
    params |= {f"f.{key}": value for key, value in asked.items()}

    def _link(**changes: Any) -> str:
        """This list, but for *changes*."""
        kept = {k: v for k, v in {**params, **changes}.items() if v not in ("", None)}
        return f"/kb/spaces/{space_id}/entries?{urlencode(kept)}"

    context = {
        "place": place,
        "of": of,
        "columns": entry_fields.columns(of, place.kind),
        "filters": [f for f in fields if f["kind"] in ("choice", "yes_no")],
        "asked": asked,
        "tagged": [(known[k], v) for k, v in asked.items() if known[k]["kind"] == "tags"],
        "entries": found["entries"],
        "total": found["total"],
        "at": at,
        "pages": -(-found["total"] // PER_PAGE),
        "q": q,
        "view": view,
        "sort": sort,
        "link": _link,
    }
    # While someone types, htmx asks for the list alone.
    alone = request.headers.get("HX-Target") == "entries"
    return page(request, "entries/_list.html" if alone else "entries/list.html", context)


# ---- choosing what a link leads to -------------------------------------------------------------


@router.get("/entries/choices", response_class=HTMLResponse)
async def choices(
    request: Request, levels: LevelsDep, field: str = "", to: str = "", q: str = ""
) -> HTMLResponse:
    """What a link field can lead to, for the words typed so far."""
    found: list[dict[str, Any]] = []
    if q.strip():
        answer = await levels.get("entries", q=q[:4000], to=to, count=8)
        found = answer["entries"]
    context = {"found": found, "field": field, "places": await _places(levels), "q": q}
    return page(request, "entries/_choices.html", context)


@router.get("/entries/chosen", response_class=HTMLResponse)
async def chosen(
    request: Request, levels: LevelsDep, field: str = "", id: str = ""
) -> HTMLResponse:
    """The one that was chosen, as a part of the form."""
    entry = await levels.get("entries", check_id(id))
    context = {"entry": entry, "field": field, "places": await _places(levels)}
    return page(request, "entries/_chosen.html", context)


async def _places(levels: Levels) -> dict[str, Place]:
    return {p.id: p for p in places(await levels.tree())}


# ---- one entry -------------------------------------------------------------------------------


@router.get("/entries/{entry_id}", response_class=HTMLResponse)
async def entry(request: Request, levels: LevelsDep, entry_id: str) -> HTMLResponse:
    return await _entry(request, levels, entry_id)


async def _entry(
    request: Request, levels: Levels, entry_id: str, error: KbApiError | None = None
) -> HTMLResponse:
    shown = await levels.get("entries", check_id(entry_id))
    place = await find(levels, shown["space"])
    return page(request, "entries/entry.html", await _context(levels, shown, place), error=error)


async def _context(levels: Levels, shown: dict[str, Any], place: Place) -> dict[str, Any]:
    fields = entry_fields.here(shown["type"]["fields"], place.kind)
    return {
        "entry": shown,
        "of": shown["type"],
        "place": place,
        "places": await _places(levels),
        "fields": fields,
        "busy": _busy(shown),
    }


def _busy(shown: dict[str, Any]) -> bool:
    """Whether one of its files is on its way."""
    return any(f["status"] in ("sending", "reading", "erasing") for f in shown["files"])


@router.get("/entries/{entry_id}/files", response_class=HTMLResponse)
async def files(request: Request, levels: LevelsDep, entry_id: str) -> HTMLResponse:
    """Its files alone, for the page that shows them."""
    shown = await levels.get("entries", check_id(entry_id))
    place = await find(levels, shown["space"])
    return page(request, "entries/_files.html", await _context(levels, shown, place))


@router.get("/entries/{entry_id}/history", response_class=HTMLResponse)
async def history(request: Request, levels: LevelsDep, entry_id: str) -> HTMLResponse:
    answer = await levels.get("entries", check_id(entry_id), "history")
    return page(request, "entries/_history.html", {"versions": answer["versions"]})


@router.post("/entries/{entry_id}/files")
async def add_files(
    request: Request,
    levels: LevelsDep,
    entry_id: str,
    field: Annotated[str, Form()],
    files: Annotated[list[UploadFile], File()],
    replace: Annotated[bool, Form()] = False,
) -> Response:
    refused: list[KbApiError] = []
    for file in files:
        try:
            await levels.call(
                "POST", "entries", check_id(entry_id), "files",
                files={"file": (file.filename or "", file.file)},
                data={"field": field, "replace": str(replace).lower()},
            )  # fmt: skip
        except KbApiError as exc:
            if exc.status not in (409, 413, 422):
                raise
            refused.append(KbApiError(exc.status, exc.code, f"{file.filename}: {exc.message}"))
    if refused:
        told = KbApiError(refused[0].status, "refused", "\n".join(e.message for e in refused))
        return await _entry(request, levels, entry_id, told)
    return back(f"/entries/{entry_id}", "file")


@router.post("/entries/{entry_id}/erase")
async def erase(levels: LevelsDep, entry_id: str) -> Response:
    shown = await levels.get("entries", check_id(entry_id))
    await levels.call("DELETE", "entries", entry_id)
    return back(f"/{shown['space']}/entries?type={shown['type']['id']}", "erased")


# ---- writing ---------------------------------------------------------------------------------


@router.get("/{space_id}/entries/new", response_class=HTMLResponse)
async def new(
    request: Request, levels: LevelsDep, space_id: str, type: str = ""
) -> HTMLResponse:
    place = await readable(levels, space_id)
    if not place.space["may"]["write"]:
        raise not_allowed()
    of = await type_of(levels, space_id, check_id(type))
    if of["retired"]:
        raise not_found()
    return await _form(request, levels, place, of)


@router.get("/entries/{entry_id}/edit", response_class=HTMLResponse)
async def edit(request: Request, levels: LevelsDep, entry_id: str) -> HTMLResponse:
    shown = await levels.get("entries", check_id(entry_id))
    if not shown["may_write"]:
        raise not_allowed()
    place = await find(levels, shown["space"])
    return await _form(request, levels, place, shown["type"], shown)


async def _form(
    request: Request,
    levels: Levels,
    place: Place,
    of: dict[str, Any],
    shown: dict[str, Any] | None = None,
    *,
    title: str | None = None,
    typed: dict[str, Any] | None = None,
    error: KbApiError | None = None,
    **more: Any,
) -> HTMLResponse:
    """The form for an entry, or a new one; with *title* and *typed*, as someone left it."""
    values = dict(shown["values"]) if shown else {}
    linked = dict(shown["links"]) if shown else {}
    fields = [f for f in entry_fields.here(of["fields"], place.kind) if f["kind"] != "file"]
    for key, value in (typed or {}).items():
        if any(f["key"] == key and f["kind"] == "link" for f in fields):
            linked[key] = await _named(levels, value)
        else:
            values[key] = value
    context = {
        "place": place,
        "of": of,
        "entry": shown,
        "fields": fields,
        "title_typed": title if title is not None else shown["title"] if shown else "",
        "values": values,
        "linked": linked,
        "places": await _places(levels),
        "wrong": error.fields if error else {},
        **more,
    }
    return page(request, "entries/form.html", context, error=error)


async def _named(levels: Levels, ids: list[str]) -> list[dict[str, Any]]:
    """The entries with these ids, but for those that are gone."""

    async def _one(entry_id: str) -> dict[str, Any] | None:
        try:
            return dict(await levels.get("entries", check_id(entry_id)))
        except KbApiError as exc:
            if exc.status != 404:
                raise
            return None

    found = await asyncio.gather(*(_one(x) for x in dict.fromkeys(ids)))
    return [x for x in found if x is not None]


@router.post("/{space_id}/entries")
async def add(
    request: Request, levels: LevelsDep, space_id: str, type: str = ""
) -> Response:
    place = await readable(levels, space_id)
    of = await type_of(levels, space_id, check_id(type))
    form = await request.form()
    title, typed = str(form.get("title", "")), _typed(form, of, place)
    body = {"type": of["id"], "title": title, "values": typed}
    try:
        made = await levels.call("POST", "spaces", space_id, "entries", json=body)
    except KbApiError as exc:
        if exc.status != 422:
            raise
        return await _form(request, levels, place, of, title=title, typed=typed, error=exc)
    return back(f"/entries/{made['id']}", "saved")


def _typed(form: Any, of: dict[str, Any], place: Place) -> dict[str, Any]:
    fields: list[Field] = entry_fields.here(of["fields"], place.kind)
    return entry_fields.from_form(form, fields)


@router.post("/entries/{entry_id}")
async def change(request: Request, levels: LevelsDep, entry_id: str) -> Response:
    shown = await levels.get("entries", check_id(entry_id))
    place = await find(levels, shown["space"])
    form = await request.form()
    title, typed = str(form.get("title", "")), _typed(form, shown["type"], place)
    version = str(form.get("version", ""))
    if not version.isascii() or not version.isdigit() or len(version) > 9:
        raise not_found()
    body = {"version": int(version), "title": title, "values": typed}
    try:
        await levels.call("PUT", "entries", entry_id, json=body)
    except KbApiError as exc:
        if exc.code == "changed":
            return await _overtaken(
                request, levels, place, shown, int(version), title=title, typed=typed, error=exc
            )
        if exc.status != 422:
            raise
        shown = {**shown, "version": int(version)}
        return await _form(
            request, levels, place, shown["type"], shown, title=title, typed=typed, error=exc
        )
    return back(f"/entries/{entry_id}", "saved")


async def _overtaken(
    request: Request,
    levels: Levels,
    place: Place,
    shown: dict[str, Any],
    version: int,
    **form: Any,
) -> HTMLResponse:
    """Someone else saved it meanwhile: the form again, with what they changed. Saving it now
    is saving it over theirs."""
    answer = await levels.get("entries", shown["id"], "history")
    theirs = [v for v in answer["versions"] if v["version"] > version]
    return await _form(
        request, levels, place, shown["type"], shown, theirs=theirs, **form
    )
