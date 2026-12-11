"""A person's private space, for the AI agents that work for them.

Off unless its owner switches it on. Then an agent reads what is in it, beside what is published,
while it works for that person (kb_api/statements.py) and for nobody else; as of a publication, it
gets the fields meant for agents (kb_api/agents.py). Nobody else switches it, or sees whether it
is on.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import publications
from kb_api.access import Access
from kb_api.db import Publication, Space, record
from kb_api.errors import not_found
from kb_api.publications import Rule
from kb_api.spaces import visible

# What agents know it by.
TITLE = "Private space of the person you work for"
SUMMARY = "Only they can see this; they let the agents that work for them read it."


def lent(s: Session, person: Access, organisations: Iterable[str]) -> list[Space]:
    """The person's own spaces in these *organisations* that agents working for them read."""
    query = select(Space).where(
        Space.kind == "private",
        Space.owner == person.sub,
        Space.for_agents.is_(True),
        Space.organisation_id.in_(list(organisations)),
    )
    # Not once they have left the organisation, though it may take a moment to be locked.
    found = [x for x in s.scalars(query) if person.may("read", x)]
    return sorted(found, key=lambda x: x.id)


def as_publication(space: Space) -> Publication:
    """The whole space, as if it were published. It is not: this is never saved."""
    rule = Rule(whole=True).model_dump_json()
    return Publication(
        id=space.id, space_id=space.id, title=TITLE, summary=SUMMARY, rule=rule
    )


def _own(s: Session, access: Access, space_id: str) -> Space:
    space = visible(s, access, space_id)
    if space.kind != "private":
        raise not_found()
    return space


def state(s: Session, access: Access, space_id: str) -> dict[str, Any]:
    """Whether it is on, and what agents get, or would get."""
    space = _own(s, access, space_id)
    seen = publications.seen(s, access, space, as_publication(space))
    return {"on": space.for_agents, **seen}


def switch(s: Session, access: Access, space_id: str, on: bool) -> None:
    space = _own(s, access, space_id)
    if space.for_agents != on:
        space.for_agents = on
        record(s, access.sub, "space.agents_on" if on else "space.agents_off", space.id)
