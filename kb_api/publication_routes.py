"""kb-api's routes for what AI agents may read of a space (kb_api/publications.py,
kb_api/own_agents.py)."""

from __future__ import annotations

from typing import Annotated, Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from kb_api import own_agents, publications
from kb_api.asking import Asks
from kb_api.publications import Rule, Wanted

router = APIRouter(prefix="/v1")


class Described(BaseModel):
    title: Annotated[str, Field(max_length=1000)]
    summary: Annotated[str, Field(max_length=2000)] = ""
    rule: Rule

    def wanted(self) -> Wanted:
        return Wanted(self.title, self.summary, self.rule)


class Changed(Described):
    version: int


class Draft(BaseModel):
    rule: Rule


class Item(BaseModel):
    id: Annotated[str, Field(max_length=100)]
    how: Literal["in", "out"]


@router.get("/spaces/{space_id}/publications")
async def list_publications(space_id: str, ask: Asks) -> dict[str, Any]:
    told = await ask.kb.db.run(lambda s: publications.listed(s, ask.access, space_id))
    announcer = ask.kb.announcer
    for one in told["publications"]:
        # Why the broker does not have it, when it refuses this one.
        one["refused"] = announcer.refused.get(one["id"], "")
    return {**told, "announced": announcer.state}


@router.post("/spaces/{space_id}/publications", status_code=201)
async def publish(space_id: str, body: Described, ask: Asks) -> dict[str, Any]:
    made = await ask.kb.db.run(
        lambda s: publications.add(s, ask.access, space_id, body.wanted()).id
    )
    ask.kb.announcing.soon()
    return {"id": made}


@router.post("/spaces/{space_id}/publications/preview")
async def preview(space_id: str, body: Draft, ask: Asks) -> dict[str, Any]:
    """What a publication would hold; nothing is published."""
    return await ask.kb.db.run(
        lambda s: publications.preview(s, ask.access, space_id, body.rule)
    )


class Switch(BaseModel):
    on: bool


@router.get("/spaces/{space_id}/agents")
async def get_own_agents(space_id: str, ask: Asks) -> dict[str, Any]:
    """Whether agents that work for the person read their private space."""
    told = await ask.kb.db.run(lambda s: own_agents.state(s, ask.access, space_id))
    # False: nothing tells kb-api whom an agent works for.
    return {**told, "possible": ask.kb.identity.statements is not None}


@router.put("/spaces/{space_id}/agents")
async def switch_own_agents(space_id: str, body: Switch, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: own_agents.switch(s, ask.access, space_id, body.on))
    return {}


@router.get("/publications/{publication_id}")
async def get_publication(publication_id: str, ask: Asks) -> dict[str, Any]:
    return await ask.kb.db.run(lambda s: publications.shown(s, ask.access, publication_id))


@router.put("/publications/{publication_id}")
async def change(publication_id: str, body: Changed, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(
        lambda s: publications.change(
            s, ask.access, publication_id, body.version, body.wanted()
        ).id
    )
    ask.kb.announcing.soon()
    return {"id": publication_id}


@router.delete("/publications/{publication_id}")
async def unpublish(publication_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: publications.end(s, ask.access, publication_id))
    ask.kb.announcing.soon()
    return {}


@router.post("/publications/{publication_id}/items")
async def put_item(publication_id: str, body: Item, ask: Asks) -> dict[str, Any]:
    """Have one entry or document in it, or keep it out."""
    await ask.kb.db.run(
        lambda s: publications.put_item(s, ask.access, publication_id, body.id, body.how).id
    )
    ask.kb.announcing.soon()
    return {}
