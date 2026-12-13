"""A space as one file, and such a file taken in (kb_api/exporting.py).

The page is for those who define the space's types: its curators, or the owner of a private
space. Taking a file in is one form, like an import from CSV (web/routers/importing.py): whenever
something in it changes, htmx sends all of it, file included, and gets back what would happen.
"""

from __future__ import annotations

import json
import re
from datetime import date
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, Response
from starlette.datastructures import FormData, UploadFile

from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed
from web.routers.spaces import Place, page, readable

router = APIRouter(prefix="/kb/spaces")

FORMAT, VERSION = "pacod-kb space", 1
BYTES_MAX = 50_000_000
TOLD = 50  # entries of which something is left out

NOT_AN_EXPORT = "This is not a file that a space was exported as."


async def _defined(levels: Levels, space_id: str) -> Place:
    place = await readable(levels, space_id)
    if not place.space["may"]["define"]:
        raise not_allowed()
    return place


@router.get("/{space_id}/export", response_class=HTMLResponse)
async def form(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    place = await _defined(levels, space_id)
    return page(request, "spaces/export.html", {"place": place, "bytes_max": BYTES_MAX})


@router.get("/{space_id}/export/file")
async def export(levels: LevelsDep, space_id: str) -> Response:
    """The file, to keep."""
    place = await _defined(levels, space_id)
    file = await levels.get("spaces", place.id, "export")
    name = re.sub(r"[^a-z0-9]+", "-", place.title.casefold()).strip("-") or "space"
    return Response(
        json.dumps(file, ensure_ascii=False, indent=1),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="{name}-{date.today()}.json"',
            "Cache-Control": "no-store",
        },
    )


@router.post("/{space_id}/import", response_class=HTMLResponse)
async def look_or_take_in(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """What the file would do here; with the button ``import``, do it."""
    place = await _defined(levels, space_id)
    sent = await request.form()
    context: dict[str, Any] = {"place": place, "bytes_max": BYTES_MAX}
    try:
        context |= await _done(levels, place, sent)
    except KbApiError as exc:
        if exc.status != 422:
            raise
        context["problem"] = exc.message
    alone = request.headers.get("HX-Request") == "true"
    return page(request, "spaces/_import.html" if alone else "spaces/export.html", context)


async def _done(levels: Levels, place: Place, sent: FormData) -> dict[str, Any]:
    upload = sent.get("file")
    if not isinstance(upload, UploadFile) or not upload.filename:
        return {}
    file = _read(await upload.read(BYTES_MAX + 1))
    if isinstance(file, str):
        return {"problem": file}
    existing = "update" if sent.get("existing") == "update" else "skip"
    real = sent.get("do") == "import"
    answer = await levels.call(
        "POST", "spaces", place.id, "import", "space",
        json={"file": file, "existing": existing, "dry": not real},
    )  # fmt: skip
    # The file's types, by id: what its entries' fields were called there.
    kinds = {t["id"]: t["definition"] for t in file["types"]}
    told = []
    for one, outcome in zip(file["entries"], answer["entries"], strict=True):
        of = kinds.get(one["type"], {})
        labels = {f.get("key", ""): f.get("label", "") for f in of.get("fields", [])}
        labels |= {"title": of.get("title_label", "Title"), "type": "Type", "values": "All"}
        told.append({**outcome, "name": of.get("name", ""), "labels": labels})
    return {
        "file": {"space": file.get("space", {}), "exported_at": file.get("exported_at", "")},
        "real": real,
        "existing": existing,
        "counts": answer["counts"],
        "types": answer["types"],
        "wrong": [x for x in told if x["left_out"]],
        "told_max": TOLD,
    }


def _read(data: bytes) -> dict[str, Any] | str:
    """The file; or why it cannot be taken in."""
    if len(data) > BYTES_MAX:
        return f"The file is too large: {BYTES_MAX // 1_000_000} MB at most."
    try:
        file = json.loads(data)
    except ValueError:
        return NOT_AN_EXPORT
    if not isinstance(file, dict) or file.get("format") != FORMAT:
        return NOT_AN_EXPORT
    if file.get("version") != VERSION:
        return "This file was exported by another version of the knowledge base."
    if not isinstance(file.get("types"), list) or not isinstance(file.get("entries"), list):
        return NOT_AN_EXPORT
    return file
