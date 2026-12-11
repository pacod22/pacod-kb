"""The types of entries of a space: which there are, and the form that makes and changes them.

While someone builds a type, everything is in the form: each button posts it whole, and gets it
back with a field more or in another place. Nothing is kept until it is saved. The controls of
the form's fields are named ``field.`` + number + ``.`` + what they say.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, Response
from starlette.datastructures import FormData

from web.entry_fields import KINDS, SHOWN_TO, VIEWS
from web.html import TYPE_ICONS
from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.entries import type_of
from web.routers.spaces import Place, back, check_id, page, readable

router = APIRouter(prefix="/kb/spaces")

FIELDS_MAX = 60
# What a field of each kind can be marked as: some views go by it.
_MARKS = {"choice": ("board_by",), "date": ("starts", "ends")}


async def _definable(levels: Levels, space_id: str) -> Place:
    place = await readable(levels, space_id)
    if not place.space["may"]["define"]:
        raise not_allowed()
    return place


@router.get("/{space_id}/types", response_class=HTMLResponse)
async def types(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    return await _types(request, levels, space_id)


async def _types(
    request: Request, levels: Levels, space_id: str, error: KbApiError | None = None
) -> HTMLResponse:
    place = await _definable(levels, space_id)
    found = (await levels.get("spaces", space_id, "types"))["types"]
    context = {
        "place": place,
        "own": [t for t in found if t["space"] == place.id and not t["retired"]],
        "others": [t for t in found if t["space"] != place.id and not t["retired"]],
        "kinds": KINDS,
    }
    return page(request, "entries/types.html", context, error=error)


# ---- the form --------------------------------------------------------------------------------


def _blank_field() -> dict[str, Any]:
    return {
        "key": "", "label": "", "kind": "text", "required": False, "shown_to": "agents",
        "hidden": False, "hint": "", "long": False, "choices": [], "to": [], "in_lists": False,
        "marks": "", "watched": False,
    }  # fmt: skip


def _blank_type() -> dict[str, Any]:
    return {
        "name": "", "plural": "", "about": "", "icon": "tag", "title_label": "Title",
        "views": ["table", "cards"], "people": False, "fields": [_blank_field()],
    }  # fmt: skip


def _read(form: FormData) -> dict[str, Any]:
    """The type as it is in the form."""

    def _text(name: str) -> str:
        return str(form.get(name, "")).strip()

    fields = []
    number = 0
    while f"field.{number}.kind" in form and number < FIELDS_MAX:
        at = f"field.{number}."
        kind = _text(f"{at}kind")
        fields.append(
            {
                "key": _text(f"{at}key"),
                "label": _text(f"{at}label"),
                "kind": kind if kind in KINDS else "text",
                "required": f"{at}required" in form and kind not in ("file", "yes_no"),
                "shown_to": _text(f"{at}shown_to") or "agents",
                "hidden": f"{at}hidden" in form,
                "hint": _text(f"{at}hint"),
                "long": f"{at}long" in form and kind == "text",
                "choices": [
                    x.strip() for x in _text(f"{at}choices").splitlines() if x.strip()
                ] if kind == "choice" else [],
                "to": [str(x) for x in form.getlist(f"{at}to")] if kind == "link" else [],
                "in_lists": f"{at}in_lists" in form,
                "watched": f"{at}watched" in form and kind == "web",
                "marks": _text(f"{at}marks") if _text(f"{at}marks") in _MARKS.get(kind, ()) else "",
            }
        )  # fmt: skip
        number += 1
    ticked = [v for v in VIEWS if v in form.getlist("views")]
    first = _text("view") if _text("view") in VIEWS else next(iter(ticked), "table")
    return {
        "name": _text("name"),
        "plural": _text("plural"),
        "about": _text("about"),
        "icon": _text("icon") or "tag",
        "title_label": _text("title_label") or "Title",
        "views": [first, *(v for v in ticked if v != first)],
        "people": "people" in form,
        "fields": fields,
    }


def _kept(of: dict[str, Any]) -> dict[str, Any]:
    """The type as kb-api keeps it: it names the fields that are marked for something, those
    without a key yet by their number."""
    named = {}
    for what in ("board_by", "starts", "ends"):
        marked = (n for n, f in enumerate(of["fields"]) if f["marks"] == what)
        number = next(marked, None)
        named[what] = "" if number is None else of["fields"][number]["key"] or f"#{number}"
    fields = [{k: v for k, v in f.items() if k != "marks"} for f in of["fields"]]
    return {**of, **named, "fields": fields}


def _marked(of: dict[str, Any]) -> dict[str, Any]:
    """The other way round, for the form."""
    marks = {of[what]: what for what in ("board_by", "starts", "ends") if of[what]}
    return {**of, "fields": [{**f, "marks": marks.get(f["key"], "")} for f in of["fields"]]}


def _do(of: dict[str, Any], what: str) -> None:
    """What a button of the form does to it: ``add``, or ``up``, ``down`` or ``drop`` and the
    number of a field."""
    fields = of["fields"]
    if what == "add" and len(fields) < FIELDS_MAX:
        fields.append(_blank_field())
        return
    verb, _, digits = what.partition("-")
    if not digits.isascii() or not digits.isdigit() or int(digits) >= len(fields):
        return
    number = int(digits)
    if verb == "drop" and not fields[number]["key"]:
        del fields[number]
    elif verb == "up" and number > 0:
        fields[number - 1], fields[number] = fields[number], fields[number - 1]
    elif verb == "down" and number < len(fields) - 1:
        fields[number + 1], fields[number] = fields[number], fields[number + 1]


def _problems(of: dict[str, Any]) -> list[str]:
    """What is missing, said as whoever fills in the form needs to hear it."""
    told = []
    if not of["name"] or not of["plural"]:
        told.append("The type needs a name, for one and for many.")
    if any(not f["label"] for f in of["fields"]):
        told.append("Every field needs a name.")
    for f in of["fields"]:
        if f["kind"] == "choice" and not f["choices"]:
            told.append(f"“{f['label']}” needs something to choose from.")
    return told


async def _form(
    request: Request,
    levels: Levels,
    place: Place,
    of: dict[str, Any],
    *,
    type_id: str = "",
    version: int = 0,
    alone: bool = False,
    error: KbApiError | None = None,
) -> HTMLResponse:
    """*alone*: without the page around it, for htmx."""
    found = (await levels.get("spaces", place.id, "types"))["types"]
    context = {
        "place": place,
        "of": of,
        "type_id": type_id,
        "version": version,
        "kinds": KINDS,
        "shown_to": SHOWN_TO,
        "icons": TYPE_ICONS,
        "views": VIEWS,
        "targets": [(t["key"], t["plural"]) for t in found if not t["retired"]],
    }
    template = "entries/_type_form.html" if alone else "entries/type_form.html"
    return page(request, template, context, error=error)


@router.get("/{space_id}/types/new", response_class=HTMLResponse)
async def new(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    place = await _definable(levels, space_id)
    return await _form(request, levels, place, _blank_type())


async def _own(levels: Levels, place: Place, type_id: str) -> dict[str, Any]:
    """A type made in this very space."""
    of = await type_of(levels, place.id, check_id(type_id))
    if of["space"] != place.id or of["retired"]:
        raise not_found()
    return of


@router.get("/{space_id}/types/{type_id}", response_class=HTMLResponse)
async def edit(
    request: Request, levels: LevelsDep, space_id: str, type_id: str
) -> HTMLResponse:
    place = await _definable(levels, space_id)
    of = await _own(levels, place, type_id)
    return await _form(
        request, levels, place, _marked(of), type_id=of["id"], version=of["version"]
    )


@router.post("/{space_id}/types")
async def save(request: Request, levels: LevelsDep, space_id: str) -> Response:
    """Every button of the form; ``do`` says which: ``save``, or one that changes the form."""
    place = await _definable(levels, space_id)
    form = await request.form()
    of, what = _read(form), str(form.get("do", ""))
    type_id = str(form.get("type_id", ""))
    if type_id:
        await _own(levels, place, type_id)
    given = str(form.get("version", ""))
    version = int(given) if given.isascii() and given.isdigit() and len(given) < 10 else 0

    async def _again(error: KbApiError | None = None, alone: bool = False) -> HTMLResponse:
        return await _form(
            request, levels, place, of,
            type_id=type_id, version=version, alone=alone, error=error,
        )  # fmt: skip

    if what != "save":
        _do(of, what)
        return await _again(alone=request.headers.get("HX-Request") == "true")
    if told := _problems(of):
        return await _again(KbApiError(422, "bad_definition", "\n".join(told)))
    try:
        if type_id:
            body = {"version": version, "definition": _kept(of)}
            await levels.call("PUT", "types", type_id, json=body)
        else:  # kb-api gives the fields their keys
            await levels.call("POST", "spaces", place.id, "types", json=_kept(of))
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        return await _again(exc)
    return back(f"/{space_id}/types", "saved")


@router.post("/{space_id}/types/{type_id}/remove")
async def remove(levels: LevelsDep, space_id: str, type_id: str) -> Response:
    place = await _definable(levels, space_id)
    of = await _own(levels, place, type_id)
    await levels.call("DELETE", "types", of["id"])
    return back(f"/{space_id}/types", "type-removed")
