"""Entries of a space: lists of them, one of them, and the form that changes it.

As with the levels' other pages, kb-api decides what may be seen and changed; the fields a page
shows are those of the entry's type (web/entry_fields.py).
"""

from __future__ import annotations

import asyncio
import unicodedata
from datetime import UTC, date, datetime
from typing import Annotated, Any
from urllib.parse import urlencode

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse, Response

from web import days, entry_fields
from web.entry_fields import Field
from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.spaces import Place, back, check_id, find, page, places, readable
from web.templates_config import templates

router = APIRouter(prefix="/kb/spaces")
templates.env.filters.update(grouped=entry_fields.grouped, site=entry_fields.site)
templates.env.globals.update(said=days.said, VIEWS=entry_fields.VIEWS, WEEKDAYS=days.WEEKDAYS)

PER_PAGE = 50
# A board, a month or a glossary has no pages; what is beyond this is not there.
MOST = 500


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
    month: str = "",
) -> HTMLResponse:
    """*at*: which page of them; *month*: which one a calendar shows, like 2026-03. A field's
    filter is the parameter ``f.`` and its key."""
    return await _list(request, levels, space_id, type, q, view, sort, at, month)


async def _list(
    request: Request, levels: Levels, space_id: str, type: str, q: str, view: str, sort: str,
    at: int, month: str, error: KbApiError | None = None,
) -> HTMLResponse:  # fmt: skip
    """A type's list, as the query asks for it (a form posted here keeps the list's query)."""
    place = await readable(levels, space_id)
    of = await type_of(levels, space_id, check_id(type))
    fields = entry_fields.here(of["fields"], place.kind)
    known = {f["key"]: f for f in fields}
    asked = {
        name[2:]: value
        for name, value in request.query_params.items()
        if name.startswith("f.") and value and name[2:] in known
    }
    views = entry_fields.views(of, place.kind)
    view = view if view in views and view != "graph" else next(v for v in views if v != "graph")
    at = max(1, min(at, 10_000))
    today = datetime.now(UTC).date()
    shown = days.month_of(month, today)
    wanted: dict[str, Any] = {"sort": sort, "start": 0, "count": MOST}
    if view in ("table", "cards"):
        wanted |= {"start": (at - 1) * PER_PAGE, "count": PER_PAGE}
    elif view == "calendar":
        first, last = days.grid(shown)
        wanted |= {"first": first.isoformat(), "last": last.isoformat()}
    elif view == "glossary":
        wanted["sort"] = "title"
    elif view == "timeline":
        # The latest are the ones to see, when there are too many.
        wanted["sort"] = f"-{entry_fields.starts(of, place.kind)}"
    where = [f"{key}:{value}" for key, value in asked.items()]
    found = await levels.get(
        "spaces", space_id, "entries", type=of["id"], q=q[:4000], where=where, **wanted
    )
    last = max(1, -(-found["total"] // PER_PAGE))
    if view in ("table", "cards") and not found["entries"] and at > last:
        # A page that is no more, its entries erased: the last one there is.
        at = last
        wanted |= {"start": (at - 1) * PER_PAGE}
        found = await levels.get(
            "spaces", space_id, "entries", type=of["id"], q=q[:4000], where=where, **wanted
        )
    params = {"type": of["id"], "q": q, "view": view, "sort": sort, "month": month}
    params |= {f"f.{key}": value for key, value in asked.items()}

    def _link(**changes: Any) -> str:
        """This list, but for *changes*."""
        kept = {k: v for k, v in {**params, **changes}.items() if v not in ("", None)}
        return f"/kb/spaces/{space_id}/entries?{urlencode(kept)}"

    here = {k: v for k, v in {**params, "at": at}.items() if v not in ("", None)}
    context = {
        "place": place,
        "of": of,
        # Where the chosen entries go to be erased, and the list comes back as it was.
        "erase_to": f"/kb/spaces/{space_id}/entries/erase?{urlencode(here)}",
        "columns": entry_fields.columns(of, place.kind),
        "filters": [f for f in fields if f["kind"] in ("choice", "yes_no")],
        "asked": asked,
        "tagged": [(known[k], v) for k, v in asked.items() if known[k]["kind"] == "tags"],
        "entries": found["entries"],
        "total": found["total"],
        "at": at,
        "pages": -(-found["total"] // PER_PAGE) if view in ("table", "cards") else 1,
        "q": q,
        "view": view,
        "views": views,
        "sort": sort,
        "month": month,
        "link": _link,
        **_arranged(view, found["entries"], of, place.kind, shown, today),
    }
    # While someone types, htmx asks for the list alone.
    alone = request.headers.get("HX-Target") == "entries"
    template = "entries/_list.html" if alone else "entries/list.html"
    return page(request, template, context, error=error)


@router.post("/{space_id}/entries/erase")
async def erase_many(
    request: Request,
    levels: LevelsDep,
    space_id: str,
    entry: Annotated[list[str] | None, Form()] = None,
    type: str = "",
    q: str = "",
    view: str = "",
    sort: str = "title",
    at: int = 1,
    month: str = "",
) -> Response:
    """The entries chosen in a type's list, erased; the list's query comes along, to go back
    to it as it was."""
    chosen = [check_id(e) for e in dict.fromkeys(entry or [])]
    listed = (type, q, view, sort, at, month)
    if not chosen:
        told = KbApiError(422, "none_chosen", "Choose the entries to erase.")
        return await _list(request, levels, check_id(space_id), *listed, error=told)
    try:
        answer = await levels.call(
            "POST", "spaces", check_id(space_id), "entries", "erase", json={"entries": chosen}
        )
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return await _list(request, levels, space_id, *listed, error=exc)
    refused: list[dict[str, str]] = answer["refused"]
    if refused:
        why: dict[str, int] = {}
        for one in refused:
            why[one["message"]] = why.get(one["message"], 0) + 1
        lines = [f"{_some(len(answer['erased']))} erased."]
        lines += [f"{_some(n)} not: {message}" for message, n in why.items()]
        told = KbApiError(409, "some_refused", "\n".join(lines))
        return await _list(request, levels, space_id, *listed, error=told)
    kept = {k: v for k, v in request.query_params.items() if v and k != "done"}
    done = "erased" if len(chosen) == 1 else "erased-many"
    return back(f"/{space_id}/entries?{urlencode(kept)}", done)


def _some(n: int) -> str:
    return "One entry" if n == 1 else f"{n} entries"


def _arranged(
    view: str, entries: list[dict[str, Any]], of: dict[str, Any], kind: str, month: date,
    today: date,
) -> dict[str, Any]:  # fmt: skip
    """What a view shows besides the entries: its columns, days or letters."""
    if view == "board":
        by = entry_fields.columns_by(of, kind)
        return {"by": by, "columns_of": _board(entries, by) if by else []}
    if view == "glossary":
        return {"letters": _letters(entries), "text": entry_fields.main_text(of, kind)}
    if view not in ("calendar", "timeline"):
        return {}
    spans = [(e, entry_fields.span(of, kind, e["values"])) for e in entries]
    dated = [(e, *span) for e, span in spans if span is not None]
    if view == "calendar":
        return {
            "weeks": days.weeks(month, dated, today),
            "going_on": days.going_on(month, dated),
            "month_name": days.name_of(month),
            "before": days.key_of(days.beside(month, -1)),
            "after": days.key_of(days.beside(month, 1)),
        }
    lasting = entry_fields.lasts(of, kind)
    return {
        "bars": days.bars(dated, today) if lasting else None,
        "months": days.by_month(dated) if not lasting else [],
        "undated": [e for e, span in spans if span is None],
    }


def _board(entries: list[dict[str, Any]], by: Field) -> list[tuple[str, list[dict[str, Any]]]]:
    """The entries by the choice they hold; last those with one that is no longer offered, and
    those without any."""
    columns: dict[str, list[dict[str, Any]]] = {choice: [] for choice in by["choices"]}
    for entry in entries:
        held = entry["values"].get(by["key"])
        columns.setdefault("" if held is None else str(held), []).append(entry)
    blank = columns.pop("", None)
    return [*columns.items(), *([("", blank)] if blank else [])]


def _letters(entries: list[dict[str, Any]]) -> list[tuple[str, list[dict[str, Any]]]]:
    """The entries by the letter they begin with; those that begin with none come first."""
    found: dict[str, list[dict[str, Any]]] = {}
    for entry in entries:
        letter = unicodedata.normalize("NFD", entry["title"][:1].upper())[:1]
        found.setdefault(letter if letter.isalpha() else "#", []).append(entry)
    return sorted(found.items(), key=lambda x: (x[0] != "#", x[0]))


@router.post("/{space_id}/entries/move")
async def move(
    request: Request,
    levels: LevelsDep,
    space_id: str,
    entry: Annotated[str, Form()],
    to: Annotated[str, Form()] = "",
) -> Response:
    """Put an entry into another column of a board: give one field another value."""
    shown = await levels.get("entries", check_id(entry))
    place = await readable(levels, space_id)
    by = entry_fields.columns_by(shown["type"], place.kind)
    if shown["space"] != place.id or by is None:
        raise not_found()
    body = {"version": shown["version"], "title": shown["title"], "values": {by["key"]: to}}
    try:
        await levels.call("PUT", "entries", entry, json=body)
    except KbApiError as exc:
        if exc.status != 422:
            raise
        # Another field may be what is wrong: one that must be filled in since a while.
        labels = {f["key"]: f["label"] for f in shown["type"]["fields"]}
        wrong = [f"{labels.get(key, key)}: {what}" for key, what in exc.fields.items()]
        raise KbApiError(422, exc.code, " ".join(wrong) or exc.message) from exc
    return RedirectResponse(f"/kb/spaces/{space_id}/entries?{request.url.query}", status_code=303)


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
