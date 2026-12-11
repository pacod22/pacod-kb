"""Many entries at once, from a file that another program exported (web/tables.py).

The page is one form. Whenever something in it changes, htmx sends all of it, file included,
and gets back what would happen; nothing is kept on the way.
"""

from __future__ import annotations

import hashlib
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from starlette.datastructures import FormData, UploadFile

from web import entry_fields, tables
from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.entries import type_of
from web.routers.spaces import Place, check_id, page, readable

router = APIRouter(prefix="/kb/spaces")

SHOWN = 8  # rows, as an example
TOLD = 50  # rows of which something is left out


async def _of(levels: Levels, space_id: str, type_id: str) -> tuple[Place, dict[str, Any]]:
    place = await readable(levels, space_id)
    if not place.space["may"]["write"]:
        raise not_allowed()
    of = await type_of(levels, space_id, check_id(type_id))
    if of["retired"]:
        raise not_found()
    return place, of


def _fields(of: dict[str, Any], space_kind: str) -> list[dict[str, Any]]:
    """What a column can go to, in a space of this kind."""
    return [f for f in entry_fields.here(of["fields"], space_kind) if f["kind"] != "file"]


@router.get("/{space_id}/entries/import", response_class=HTMLResponse)
async def form(
    request: Request, levels: LevelsDep, space_id: str, type: str = ""
) -> HTMLResponse:
    place, of = await _of(levels, space_id, type)
    context = {"place": place, "of": of, "rows_max": tables.ROWS_MAX}
    return page(request, "entries/import.html", context)


@router.post("/{space_id}/entries/import", response_class=HTMLResponse)
async def look_or_take_in(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    """What the file would add; with the button ``import``, add it."""
    sent = await request.form()
    place, of = await _of(levels, space_id, str(sent.get("type", "")))
    context = {"place": place, "of": of, "rows_max": tables.ROWS_MAX}
    try:
        context |= await _done(levels, place, of, sent)
    except tables.NotATable as exc:
        context["problem"] = str(exc)
    except KbApiError as exc:
        if exc.status != 422:
            raise
        context["problem"] = exc.message
    alone = request.headers.get("HX-Request") == "true"
    return page(request, "entries/_import.html" if alone else "entries/import.html", context)


async def _done(
    levels: Levels, place: Place, of: dict[str, Any], sent: FormData
) -> dict[str, Any]:
    file = sent.get("file")
    if not isinstance(file, UploadFile) or not file.filename:
        return {}
    table = tables.read(await file.read(tables.BYTES_MAX + 1))
    fields = _fields(of, place.kind)
    # Those that only the owner of a private space sees.
    private = [f for f in _fields(of, "private") if f not in fields]
    going = _going(table, fields, private, of, sent)
    existing = "update" if sent.get("existing") == "update" else "skip"
    context: dict[str, Any] = {
        "table": table,
        "going": going,
        "signature": _signature(table),
        "fields": fields,
        "private": private,
        "existing": existing,
        "titled": tables.TITLE in going,
    }
    if not context["titled"]:
        return context
    rows = tables.rows(table, going, fields)
    real = sent.get("do") == "import"
    answer = await levels.call(
        "POST", "spaces", place.id, "import",
        json={"type": of["id"], "rows": rows, "existing": existing, "dry": not real},
    )  # fmt: skip
    told = [
        {**outcome, "line": line, "cells": row["cells"]}
        for line, row, outcome in zip(table.lines, rows, answer["rows"], strict=True)
    ]
    labels = {"title": of["title_label"], **{f["key"]: f["label"] for f in fields}}
    used = {key for row in rows for key in row["cells"]}
    return {
        **context,
        "real": real,
        "counts": answer["counts"],
        "wrong": [x for x in told if x["left_out"]],
        "told_max": TOLD,
        "examples": told[:SHOWN],
        "labels": labels,
        "columns": [f for f in fields if f["key"] in used],
    }


def _signature(table: tables.Table) -> str:
    """Says for which columns those chosen were chosen: another file may have others."""
    return hashlib.sha256("\0".join(table.columns).encode()).hexdigest()[:16]


def _going(
    table: tables.Table,
    fields: list[dict[str, Any]],
    private: list[dict[str, Any]],
    of: dict[str, Any],
    sent: FormData,
) -> list[str]:
    known = {"", tables.TITLE, *(f"f.{f['key']}" for f in fields)}
    # What would go to a private field goes nowhere else: others would see it there.
    chosen = tables.guess(table.columns, [*private, *fields], of["title_label"])
    if sent.get("signature") == _signature(table):
        chosen = [str(sent.get(f"column.{n}", "")) for n in range(len(table.columns))]
    return [x if x in known else "" for x in chosen]
