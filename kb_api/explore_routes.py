"""kb-api's routes for what a person may read as a whole (kb_api/explore.py)."""

from __future__ import annotations

from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter
from pydantic import BaseModel, Field

from kb_api import explore, watching
from kb_api.asking import Asks

router = APIRouter(prefix="/v1")


@router.get("/calendar")
async def calendar(ask: Asks, first: date, last: date, space: str = "") -> dict[str, Any]:
    """Entries with a day between *first* and *last*, both included."""
    days = first.isoformat(), last.isoformat()
    return {
        "entries": await ask.kb.db.run(lambda s: explore.calendar(s, ask.access, *days, space))
    }


@router.get("/graph")
async def graph(ask: Asks, space: str = "", type: str = "", entry: str = "") -> dict[str, Any]:
    """Entries and their links. *type*: a type's key; *entry*: what is around that one."""
    return await ask.kb.db.run(lambda s: explore.graph(s, ask.access, space, type, entry))


@router.get("/overview")
async def overview(ask: Asks) -> dict[str, Any]:
    """How much is where."""
    return {"spaces": await ask.kb.db.run(lambda s: explore.overview(s, ask.access))}


@router.get("/watched")
async def watched(ask: Asks) -> dict[str, Any]:
    """The entries with news on the web pages they lead to."""
    return {"entries": await ask.kb.db.run(lambda s: watching.with_news(s, ask.access))}


class Seen(BaseModel):
    field: Annotated[str, Field(max_length=100)]
    looked_at: Annotated[str, Field(max_length=40)]


@router.post("/entries/{entry_id}/seen")
async def seen(entry_id: str, body: Seen, ask: Asks) -> dict[str, Any]:
    """The person has seen what is new on one of the entry's pages."""
    await ask.kb.db.run(
        lambda s: watching.mark_seen(s, ask.access, entry_id, body.field, body.looked_at)
    )
    return {}
