"""Who asks kb-api something: a signed-in person, what they may do, and the service itself."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Header, Request
from sqlalchemy.orm import Session

from kb_api.access import Access
from kb_api.announcing import Announcer
from kb_api.db import Database, Person
from kb_api.errors import unavailable
from kb_api.identity import Caller, Identity
from kb_api.pipeline_client import Pipeline
from kb_api.repeating import Repeating
from kb_api.settings import Settings
from kb_api.worker import Worker


@dataclass
class Kb:
    """What the service is made of, one of each."""

    db: Database
    identity: Identity
    pipeline: Pipeline
    worker: Worker
    settings: Settings
    announcer: Announcer
    announcing: Repeating


@dataclass
class Asking:
    """The person, what they may do, and the service they ask."""

    caller: Caller
    access: Access
    kb: Kb


async def _signed_in(
    request: Request, authorization: Annotated[str | None, Header()] = None
) -> Asking:
    kb: Kb | None = request.app.state.kb
    if kb is None:
        raise unavailable("The knowledge base")
    caller = await kb.identity.caller(authorization)
    access = Access(kb.identity.catalog, caller.sub, kb.identity.subject(caller.sub))
    return Asking(caller, access, kb)


async def _asking(signed_in: Annotated[Asking, Depends(_signed_in)]) -> Asking:
    caller = signed_in.caller

    def _meet(s: Session) -> None:
        person = s.get(Person, caller.sub)
        if person is None:
            s.add(Person(sub=caller.sub, name=caller.name, email=caller.email))
        elif (person.name, person.email) != (caller.name, caller.email):
            person.name, person.email = caller.name, caller.email

    await signed_in.kb.db.run(_meet)
    return signed_in


Asks = Annotated[Asking, Depends(_asking)]
# The same, without kb-api noting who they are: for asking who one is, which everyone who
# signs in does, those without any access to kb too.
SignedIn = Annotated[Asking, Depends(_signed_in)]
