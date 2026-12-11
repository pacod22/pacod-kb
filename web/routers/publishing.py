"""What AI agents may read of a space: its publications (kb_api/publications.py), or of one's
private space, whether one's own may (kb_api/own_agents.py); and the news on the web pages its
entries lead to (kb_api/watching.py).

Its routes come before the other levels' in web/app.py: some of theirs would match too.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Form, Request
from fastapi.responses import HTMLResponse, Response
from starlette.datastructures import FormData

from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.spaces import Place, back, check_id, page, readable

router = APIRouter(prefix="/kb/spaces")

_BLANK: dict[str, Any] = {
    "whole": False, "types": [], "tags": [], "documents": False, "items": [], "without": [],
}  # fmt: skip


async def _place(levels: Levels, space_id: str, *, change: bool = False) -> Place:
    place = await readable(levels, space_id)
    if place.kind == "private":
        raise not_found()
    if change and not place.space["may"]["curate"]:
        raise not_allowed()
    return place


async def _types(levels: Levels, place: Place) -> list[dict[str, Any]]:
    """The types with entries here, or that can have some."""
    found: list[dict[str, Any]] = (await levels.get("spaces", place.id, "types"))["types"]
    return [t for t in found if t["entries"] or not t["retired"]]


# ---- those of a space ------------------------------------------------------------------------


@router.get("/{space_id}/published", response_class=HTMLResponse)
async def published(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    place = await _place(levels, space_id)
    found = await levels.get("spaces", space_id, "publications")
    names = {t["id"]: t["plural"] for t in await _types(levels, place)}
    context = {"place": place, "names": names, **found}
    return page(request, "publishing/list.html", context)


@router.get("/{space_id}/published/new", response_class=HTMLResponse)
async def new(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    place = await _place(levels, space_id, change=True)
    blank = {"id": "", "version": 0, "title": "", "summary": "", "rule": _BLANK, "named": []}
    return await _form(request, levels, place, blank)


@router.get("/publications/{publication_id}", response_class=HTMLResponse)
async def publication(
    request: Request, levels: LevelsDep, publication_id: str
) -> HTMLResponse:
    """What is in one."""
    shown = await levels.get("publications", check_id(publication_id))
    place = await _place(levels, shown["space"])
    names = {t["id"]: t["plural"] for t in await _types(levels, place)}
    context = {"place": place, "publication": shown, "names": names}
    return page(request, "publishing/one.html", context)


@router.get("/publications/{publication_id}/edit", response_class=HTMLResponse)
async def edit(request: Request, levels: LevelsDep, publication_id: str) -> HTMLResponse:
    shown = await levels.get("publications", check_id(publication_id))
    place = await _place(levels, shown["space"], change=True)
    return await _form(request, levels, place, shown)


# ---- the form --------------------------------------------------------------------------------


async def _form(
    request: Request,
    levels: Levels,
    place: Place,
    publication: dict[str, Any],
    error: KbApiError | None = None,
) -> HTMLResponse:
    context = {
        "place": place, "publication": publication, "types": await _types(levels, place),
    }  # fmt: skip
    return page(request, "publishing/form.html", context, error=error)


def _rule(form: FormData) -> dict[str, Any]:
    """Which part of the space the form asks for."""

    def _all(name: str) -> list[str]:
        return [str(x) for x in form.getlist(name) if str(x).strip()]

    tags = (t.strip() for t in str(form.get("tags", "")).split(","))
    return {
        "whole": form.get("part") == "whole",
        "types": _all("types"),
        "tags": [t for t in tags if t],
        "documents": "documents" in form,
        "items": _all("items"),
        "without": _all("without"),
    }


@router.post("/{space_id}/published/preview", response_class=HTMLResponse)
async def preview(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """What agents would get of what is chosen in the form, for htmx."""
    place = await _place(levels, space_id, change=True)
    body = {"rule": _rule(await request.form())}
    try:
        seen = await levels.call("POST", "spaces", space_id, "publications", "preview", json=body)
    except KbApiError as exc:
        if exc.status != 422:
            raise
        seen = None  # htmx shows nothing of an answer that is an error
    return page(request, "publishing/_contents.html", {"place": place, "seen": seen})


@router.post("/{space_id}/published")
async def save(request: Request, levels: LevelsDep, space_id: str) -> Response:
    place = await _place(levels, space_id, change=True)
    form = await request.form()
    publication_id, given = str(form.get("id", "")), str(form.get("version", ""))
    body = {
        "title": str(form.get("title", "")),
        "summary": str(form.get("summary", "")),
        "rule": _rule(form),
        "version": int(given) if given.isascii() and given.isdigit() and len(given) < 10 else 0,
    }
    try:
        if publication_id:
            saved = await levels.call(
                "PUT", "publications", check_id(publication_id), json=body
            )
        else:
            saved = await levels.call("POST", "spaces", place.id, "publications", json=body)
    except KbApiError as exc:
        if exc.status not in (409, 422):
            raise
        named = await _named(levels, publication_id)
        again = {**body, "id": publication_id, "named": named}
        return await _form(request, levels, place, again, _worded(exc))
    return back(f"/publications/{saved['id']}", "saved" if publication_id else "published")


async def _named(levels: Levels, publication_id: str) -> list[dict[str, Any]]:
    """The entries and documents a publication names, as they are called."""
    if not publication_id:
        return []
    shown = await levels.get("publications", publication_id)
    named: list[dict[str, Any]] = shown["named"]
    return named


def _worded(exc: KbApiError) -> KbApiError:
    """The refusal with what is wrong in the fields."""
    if not exc.fields:
        return exc
    names = {"title": "Title", "summary": "Summary"}
    told = "\n".join(f"{names.get(k, k)}: {v}" for k, v in exc.fields.items())
    return KbApiError(exc.status, exc.code, told)


@router.post("/publications/{publication_id}/end")
async def end(levels: LevelsDep, publication_id: str) -> Response:
    shown = await levels.get("publications", check_id(publication_id))
    await levels.call("DELETE", "publications", publication_id)
    return back(f"/{shown['space']}/published", "unpublished")


# ---- one's private space ----------------------------------------------------------------------


async def _own(levels: Levels, space_id: str) -> Place:
    place = await readable(levels, space_id)
    if place.kind != "private":
        raise not_found()
    return place


@router.get("/{space_id}/agents", response_class=HTMLResponse)
async def own_agents(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """Whether the agents that work for the person read their private space."""
    place = await _own(levels, space_id)
    seen = await levels.get("spaces", space_id, "agents")
    return page(request, "publishing/own.html", {"place": place, "seen": seen})


@router.post("/{space_id}/agents")
async def switch(
    levels: LevelsDep, space_id: str, on: Annotated[str, Form()] = ""
) -> Response:
    place = await _own(levels, space_id)
    await levels.call("PUT", "spaces", place.id, "agents", json={"on": on == "yes"})
    return back(f"/{place.id}/agents", "agents-on" if on == "yes" else "agents-off")


# ---- on the page of an entry or a document ----------------------------------------------------


@router.post("/publications/{publication_id}/items")
async def put_item(
    request: Request,
    levels: LevelsDep,
    publication_id: str,
    item: Annotated[str, Form()] = "",
    how: Annotated[str, Form()] = "",
) -> Response:
    """Have an entry or a document in a publication, or keep it out."""
    kind = {"ent_": "entries", "doc_": "documents"}.get(item[:4])
    if kind is None or how not in ("in", "out"):
        raise not_found()
    body = {"id": check_id(item), "how": how}
    try:
        await levels.call("POST", "publications", check_id(publication_id), "items", json=body)
    except KbApiError as exc:
        if exc.code != "empty":
            raise
        # It holds nothing else: the place to unpublish it.
        return back(f"/publications/{publication_id}", "last")
    return back(f"/{kind}/{item}", "in" if how == "in" else "out")


@router.post("/entries/{entry_id}/seen")
async def seen(
    levels: LevelsDep,
    entry_id: str,
    field: Annotated[str, Form()] = "",
    looked_at: Annotated[str, Form()] = "",
) -> Response:
    """The news on one of the entry's web pages have been seen."""
    body = {"field": field, "looked_at": looked_at}
    try:
        await levels.call("POST", "entries", check_id(entry_id), "seen", json=body)
    except KbApiError as exc:
        if exc.status != 409:
            raise
        return back(f"/entries/{entry_id}", "more-news")
    return back(f"/entries/{entry_id}", "")
