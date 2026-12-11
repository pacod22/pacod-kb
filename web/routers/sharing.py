"""What goes from one space to another: sharing something, deciding on it, taking over what
someone left behind, and erasing something everywhere (kb_api/sharing.py).

Its routes come before the other levels' in web/app.py: some of theirs would match too.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Form, Request
from fastapi.responses import HTMLResponse, Response, StreamingResponse

from web import entry_fields
from web.kb_api import KbApiError, Levels, LevelsDep, not_found
from web.routers.spaces import (
    Place,
    back,
    check_id,
    download_of,
    find,
    page,
    places,
)

router = APIRouter(prefix="/kb/spaces")

# Refusals after which the page is worth another look.
_AGAIN = (409, 422)


async def _places(levels: Levels) -> dict[str, Place]:
    return {p.id: p for p in places(await levels.tree())}


# ---- sharing something -----------------------------------------------------------------------


@router.get("/entries/{source_id}/share", response_class=HTMLResponse)
async def share_entry(request: Request, levels: LevelsDep, source_id: str) -> HTMLResponse:
    return await _share(request, levels, "entries", source_id)


@router.get("/documents/{source_id}/share", response_class=HTMLResponse)
async def share_document(request: Request, levels: LevelsDep, source_id: str) -> HTMLResponse:
    return await _share(request, levels, "documents", source_id)


async def _share(
    request: Request,
    levels: Levels,
    kind: str,
    source_id: str,
    error: KbApiError | None = None,
    typed: dict[str, Any] | None = None,
) -> HTMLResponse:
    source = await levels.get(kind, check_id(source_id))
    if not source["sharing"]:
        raise not_found()
    known = await _places(levels)
    place = known.get(source["space"])
    if place is None:
        raise not_found()
    open_to = [x for x in source["sharing"] if not x["copied"] or x["behind"]]
    context: dict[str, Any] = {
        "source": source,
        "kind": kind,
        "place": place,
        "places": known,
        "first": (open_to or [{"space": ""}])[0]["space"],
        "typed": typed or {},
        "along": [],
        "staying": [],
        "elsewhere": False,
    }
    if kind == "entries":
        fields = entry_fields.here(source["type"]["fields"], place.kind)
        linked = {x["id"]: x for found in source["links"].values() for x in found}
        context["along"] = [x for x in linked.values() if x["space"] == place.id]
        context["elsewhere"] = len(linked) > len(context["along"])
        context["staying"] = [
            f["label"]
            for f in fields
            if f["shown_to"] == "owner"
            and (
                f["key"] in source["values"]
                or source["links"].get(f["key"])
                or any(d["field"] == f["key"] for d in source["files"])
            )
        ]
        theirs = {f["key"] for f in fields if f["shown_to"] != "owner"}
        context["files"] = [
            d for d in source["files"] if d["field"] in theirs and d["status"] == "ok"
        ]
    return page(request, "sharing/share.html", context, error=error)


@router.post("/{kind}/{source_id}/share")
async def share(
    request: Request, levels: LevelsDep, kind: str, source_id: str
) -> Response:
    if kind not in ("entries", "documents"):
        raise not_found()
    form = await request.form()
    along = {str(x) for x in form.getlist("file")}
    shown = {str(x) for x in form.getlist("files_shown")}
    body = {
        "source": check_id(source_id),
        "space": str(form.get("space", "")),
        "note": str(form.get("note", "")),
        "leave_out": sorted(shown - along),
        "also": [str(x) for x in form.getlist("also")],
    }
    try:
        made = await levels.call("POST", "proposals", json=body)
    except KbApiError as exc:
        if exc.status not in _AGAIN:
            raise
        return await _share(request, levels, kind, source_id, exc, body)
    if made["decides"]:
        return back(f"/proposals/{made['proposals'][0]}", "yours")
    return back(f"/{kind}/{source_id}", "proposed")


@router.post("/proposals/{proposal_id}/withdraw")
async def withdraw(
    levels: LevelsDep, proposal_id: str, to: Annotated[str, Form()] = ""
) -> Response:
    """*to*: the page it was done on: the entry's, or the document's."""
    await levels.call("DELETE", "proposals", check_id(proposal_id))
    if to[:4] in ("ent_", "doc_"):
        kind = "entries" if to.startswith("ent_") else "documents"
        return back(f"/{kind}/{check_id(to)}", "withdrawn")
    return back("/review", "withdrawn")


# ---- deciding --------------------------------------------------------------------------------


@router.get("/review", response_class=HTMLResponse)
async def review(request: Request, levels: LevelsDep) -> HTMLResponse:
    found = await levels.get("proposals")
    news = (await levels.get("watched"))["entries"]
    context = {**found, "news": news, "places": await _places(levels)}
    return page(request, "sharing/review.html", context)


@router.get("/proposals/{proposal_id}", response_class=HTMLResponse)
async def proposal(
    request: Request, levels: LevelsDep, proposal_id: str, type: str = "", into: str = ""
) -> HTMLResponse:
    return await _proposal(request, levels, proposal_id, type, into)


async def _proposal(
    request: Request,
    levels: Levels,
    proposal_id: str,
    type_id: str = "",
    into: str = "",
    error: KbApiError | None = None,
) -> HTMLResponse:
    shown = await levels.get("proposals", check_id(proposal_id), type=type_id, into=into)
    known = await _places(levels)
    context = {"proposal": shown, "place": await find(levels, shown["space"]), "places": known}
    if shown["kind"] == "document":
        return page(request, "sharing/proposed_document.html", context, error=error)
    of = shown["type"]
    fields = entry_fields.here(of["fields"], context["place"].kind)
    context |= {
        "of": of,
        "fields": fields,
        "by_key": {f["key"]: f for f in fields},
        "file_fields": {f["key"]: f["label"] for f in fields if f["kind"] == "file"},
    }
    return page(request, "sharing/proposed_entry.html", context, error=error)


@router.get("/proposals/{proposal_id}/files/{document_id}")
async def proposed_file(
    levels: LevelsDep, proposal_id: str, document_id: str
) -> StreamingResponse:
    return await download_of(
        levels, "proposals", check_id(proposal_id), "files", check_id(document_id)
    )


@router.post("/proposals/{proposal_id}/approve")
async def approve(request: Request, levels: LevelsDep, proposal_id: str) -> Response:
    form = await request.form()
    into, type_id = str(form.get("into", "")), str(form.get("type", ""))
    along = {str(x) for x in form.getlist("file")}
    shown = {str(x) for x in form.getlist("files_shown")}
    body = {
        "revision": _number(form.get("revision")),
        "type": type_id,
        "into": into,
        "version": _number(form.get("version")),
        "picks": {
            name[5:]: str(value) for name, value in form.items() if name.startswith("pick.")
        },
        "leave_out": sorted(shown - along),
        "replace": bool(form.get("replace")),
    }
    try:
        made = await levels.call(
            "POST", "proposals", check_id(proposal_id), "approve", json=body
        )
    except KbApiError as exc:
        if exc.status not in _AGAIN:
            return _decided(exc)
        try:
            return await _proposal(request, levels, proposal_id, type_id, into, exc)
        except KbApiError as again:
            return _decided(again)
    kind = "entries" if made["kind"] == "entry" else "documents"
    return back(f"/{kind}/{made['id']}", "approved")


@router.post("/proposals/{proposal_id}/decline")
async def decline(
    levels: LevelsDep, proposal_id: str, reason: Annotated[str, Form()] = ""
) -> Response:
    try:
        await levels.call(
            "POST", "proposals", check_id(proposal_id), "decline", json={"reason": reason}
        )
    except KbApiError as exc:
        return _decided(exc)
    return back("/review", "declined")


def _decided(exc: KbApiError) -> Response:
    """Someone else was quicker, or it was withdrawn: no more than that."""
    if exc.status != 404:
        raise exc
    return back("/review", "decided")


def _number(value: Any) -> int:
    text = str(value or "0")
    return int(text) if text.isascii() and text.isdigit() and len(text) < 10 else 0


# ---- erasing everywhere ----------------------------------------------------------------------


@router.post("/entries/{entry_id}/erase-everywhere")
async def erase_everywhere(levels: LevelsDep, entry_id: str) -> Response:
    shown = await levels.get("entries", check_id(entry_id))
    await levels.call("POST", "entries", entry_id, "erase-everywhere")
    return back(f"/{shown['space']}/entries?type={shown['type']['id']}", "erased-everywhere")


@router.post("/notices/read")
async def notices_read(levels: LevelsDep, up_to: Annotated[int, Form()] = 0) -> Response:
    await levels.call("DELETE", "notices", params={"up_to": up_to})
    return back("", "")


# ---- what someone left behind ----------------------------------------------------------------


@router.get("/{space_id}/leavers", response_class=HTMLResponse)
async def leavers(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    place = await find(levels, check_id(space_id))
    found = (await levels.get("spaces", space_id, "leavers"))["leavers"]
    return page(request, "sharing/leavers.html", {"place": place, "leavers": found})


@router.get("/leavers/{space_id}", response_class=HTMLResponse)
async def leaver(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    return await _leaver(request, levels, space_id)


async def _leaver(
    request: Request,
    levels: Levels,
    space_id: str,
    error: KbApiError | None = None,
    to: str = "",
    ids: list[str] | None = None,
) -> HTMLResponse:
    left = await levels.get("leavers", check_id(space_id))
    known = await _places(levels)
    place = known[left["organisation"]]
    targets = [
        p
        for p in known.values()
        if p.kind != "private"
        and p.organisation["id"] == place.id
        and p.space["may"]["write"]
    ]
    context = {
        "left": left, "place": place, "places": known, "targets": targets, "to": to,
        "chosen": ids or [],
    }  # fmt: skip
    return page(request, "sharing/leaver.html", context, error=error)


@router.post("/leavers/{space_id}")
async def recover(request: Request, levels: LevelsDep, space_id: str) -> Response:
    form = await request.form()
    to, ids = str(form.get("to", "")), [str(x) for x in form.getlist("id")]
    try:
        await levels.call(
            "POST", "leavers", check_id(space_id), "recover", json={"space": to, "ids": ids}
        )
    except KbApiError as exc:
        if exc.status not in _AGAIN:
            raise
        return await _leaver(request, levels, space_id, exc, to, ids)
    return back(f"/leavers/{space_id}", "recovered")
