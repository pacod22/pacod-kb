"""Everything a person may read, seen as a whole: how much is where, what leads where, and what
is when (kb_api/explore.py).

The pictures are drawn in the browser (web/static/explore.js) from JSON in the page; each page
says the same in words too.
"""

from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Any
from urllib.parse import urlencode

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from web import days
from web.kb_api import Levels, LevelsDep
from web.routers.spaces import Place, check_id, page, places

router = APIRouter(prefix="/kb/spaces/explore")

# What a picture calls a kind of space, and colours it by.
LEVELS = {
    "private": "Only you",
    "workspace": "A workspace",
    "organisation": "Everyone in an organisation",
}


async def _readable(levels: Levels) -> dict[str, Place]:
    return {p.id: p for p in places(await levels.tree()) if p.readable}


def _name(place: Place) -> str:
    return "For everyone" if place.kind == "organisation" else place.title


# ---- how much is where -----------------------------------------------------------------------


@router.get("", response_class=HTMLResponse)
async def overview(request: Request, levels: LevelsDep) -> HTMLResponse:
    known = await _readable(levels)
    found = (await levels.get("overview"))["spaces"]
    held = {x["space"]: x for x in found if x["space"] in known}
    organisations: dict[str, dict[str, Any]] = {}
    for place in known.values():  # in the order of the tree
        if place.id not in held:
            continue
        inside = organisations.setdefault(
            str(place.organisation["id"]),
            {"name": str(place.organisation["name"]), "spaces": []},
        )
        types = held[place.id]["types"]
        base = f"/kb/spaces/{place.id}"
        parts = [
            {
                "name": t["name"], "icon": t["icon"], "count": t["entries"],
                "published": t["published"],
                "href": f"{base}/entries?{urlencode({'type': t['id']})}",
            }
            for t in types
        ]  # fmt: skip
        if documents := held[place.id]["documents"]:
            parts.append(
                {
                    "name": "Documents", "icon": "file-text", "count": documents,
                    "published": held[place.id]["documents_published"],
                    "href": f"{base}/documents",
                }
            )  # fmt: skip
        inside["spaces"].append(
            {"name": _name(place), "kind": place.kind, "href": base, "parts": parts}
        )
    found = list(organisations.values())
    context = {"organisations": found, "levels": LEVELS, "current": "map"}
    return page(request, "explore/map.html", context)


# ---- what leads where ------------------------------------------------------------------------


@router.get("/links", response_class=HTMLResponse)
async def links(
    request: Request, levels: LevelsDep, space: str = "", type: str = "", entry: str = ""
) -> HTMLResponse:
    """*type*: a type's key; *entry*: what is around that one alone."""
    known = await _readable(levels)
    about: dict[str, Any] | None = None
    if entry:
        about, space, type = await levels.get("entries", check_id(entry)), "", ""
    space = space if space in known else ""
    found = await levels.get("graph", space=space, type=type, entry=entry)
    kinds: dict[str, str] = {}
    for one in (await levels.get("overview"))["spaces"]:
        for t in one["types"]:
            kinds.setdefault(t["key"], t["name"])
    kinds = dict(sorted(kinds.items(), key=lambda kind: kind[1].casefold()))
    nodes = [
        {
            "id": n["id"], "title": n["title"], "type": n["type"]["name"],
            "icon": n["type"]["icon"],
            "level": known[n["space"]].kind, "space": _name(known[n["space"]]),
            "about": bool(about) and n["id"] == entry,
            "href": f"/kb/spaces/entries/{n['id']}",
        }
        for n in found["nodes"]
        if n["space"] in known
    ]  # fmt: skip
    there = {n["id"]: n for n in nodes}
    ties = [x for x in found["links"] if x["source"] in there and x["target"] in there]
    context = {
        "places": known, "space": space, "type": type, "about": about, "kinds": kinds,
        "graph": {"nodes": nodes, "links": ties}, "named": there,
        "used": [x for x in LEVELS if any(n["level"] == x for n in nodes)],
        "icons": sorted({n["icon"] for n in nodes}),
        "alone": found["alone"], "left_out": found["left_out"],
        "levels": LEVELS, "current": "links",
    }  # fmt: skip
    return page(request, "explore/links.html", context)


# ---- what is when ----------------------------------------------------------------------------


@router.get("/calendar", response_class=HTMLResponse)
async def calendar(
    request: Request, levels: LevelsDep, month: str = "", space: str = ""
) -> HTMLResponse:
    known = await _readable(levels)
    space = space if space in known else ""
    today = datetime.now(UTC).date()
    shown = days.month_of(month, today)
    first, last = days.grid(shown)
    found = (
        await levels.get(
            "calendar", first=first.isoformat(), last=last.isoformat(), space=space
        )
    )["entries"]
    dated = [
        (e, date.fromisoformat(e["first"]), date.fromisoformat(e["last"])) for e in found
    ]

    def _link(month: str | None) -> str:
        kept = {k: v for k, v in {"month": month, "space": space}.items() if v}
        return f"/kb/spaces/explore/calendar?{urlencode(kept)}"

    context = {
        "places": known,
        "space": space,
        "month": month,
        "link": _link,
        "weeks": days.weeks(shown, dated, today),
        "going_on": days.going_on(shown, dated),
        "month_name": days.name_of(shown),
        "before": days.key_of(days.beside(shown, -1)),
        "after": days.key_of(days.beside(shown, 1)),
        "icons": True,
        "found": found,
        "current": "calendar",
    }
    return page(request, "explore/calendar.html", context)
