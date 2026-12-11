"""kb-api's routes for what goes from one space to another: proposals, recovering what someone
left behind, erasing something everywhere (kb_api/sharing.py, kb_api/leavers.py)."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from kb_api import leavers, sharing
from kb_api.asking import Asks
from kb_api.db import Entry, Notice, Space
from kb_api.downloads import download
from kb_api.errors import Refused

router = APIRouter(prefix="/v1")

Id = Annotated[str, StringConstraints(max_length=100)]
Ids = Annotated[list[Id], Field(max_length=500)]
Note = Annotated[str, StringConstraints(max_length=4000)]


# ---- proposals -------------------------------------------------------------------------------


class NewProposal(BaseModel):
    source: Id  # an entry or a document
    space: Id
    note: Note = ""
    leave_out: Ids = []  # of an entry's files
    also: Ids = []  # entries it leads to


@router.post("/proposals", status_code=201)
async def propose(body: NewProposal, ask: Asks) -> dict[str, Any]:
    def _propose(s: Session) -> dict[str, Any]:
        made = [
            sharing.propose(
                s, ask.access, body.source, body.space, body.note, set(body.leave_out)
            )
        ]
        for source_id in dict.fromkeys(body.also):
            try:
                made.append(sharing.propose(s, ask.access, source_id, body.space))
            except Refused as exc:
                if exc.code not in ("same", "type_retired"):
                    raise
        space = s.get_one(Space, body.space)
        return {
            "proposals": [p.id for p in made],
            "decides": ask.access.may("curate", space),
        }

    return await ask.kb.db.run(_propose)


@router.get("/proposals")
async def list_proposals(ask: Asks) -> dict[str, Any]:
    """``to_decide``: those that wait for this person; ``mine``: those they made."""
    return dict(await ask.kb.db.run(lambda s: sharing.lists(s, ask.access)))


@router.get("/proposals/{proposal_id}")
async def get_proposal(
    proposal_id: str, ask: Asks, type: str = "", into: str = ""
) -> dict[str, Any]:
    """What was proposed. *type*, *into*: as someone may decide on it."""
    return await ask.kb.db.run(
        lambda s: sharing.show(s, ask.access, proposal_id, type, into)
    )


@router.get("/proposals/{proposal_id}/files/{document_id}")
async def proposed_file(
    proposal_id: str, document_id: str, ask: Asks
) -> StreamingResponse:
    doc, space = await ask.kb.db.run(
        lambda s: sharing.file(s, ask.access, proposal_id, document_id)
    )
    return await download(ask.kb.pipeline, doc, space, "original")


class Approval(BaseModel):
    revision: int
    type: Id = ""
    into: Id = ""
    version: int = 0
    picks: dict[str, str] = Field(default={}, max_length=100)
    leave_out: Ids = []
    replace: bool = False


@router.post("/proposals/{proposal_id}/approve")
async def approve(proposal_id: str, body: Approval, ask: Asks) -> dict[str, Any]:
    decision = sharing.Decision(
        body.revision, body.type, body.into, body.version, body.picks,
        frozenset(body.leave_out), body.replace,
    )  # fmt: skip

    def _approve(s: Session) -> dict[str, Any]:
        made = sharing.approve(s, ask.access, proposal_id, decision)
        return {"kind": "entry" if isinstance(made, Entry) else "document", "id": made.id}

    made = await ask.kb.db.run(_approve)
    ask.kb.worker.wake()
    return made


class Declining(BaseModel):
    reason: Note = ""


@router.post("/proposals/{proposal_id}/decline")
async def decline(proposal_id: str, body: Declining, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: sharing.decline(s, ask.access, proposal_id, body.reason))
    return {"declined": proposal_id}


@router.delete("/proposals/{proposal_id}")
async def withdraw(proposal_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: sharing.withdraw(s, ask.access, proposal_id))
    return {"withdrawn": proposal_id}


# ---- erasing everywhere ----------------------------------------------------------------------


@router.post("/entries/{entry_id}/erase-everywhere", status_code=202)
async def erase_everywhere(entry_id: str, ask: Asks) -> dict[str, Any]:
    """The answer is the same whether or not there was some anywhere else."""
    await ask.kb.db.run(lambda s: sharing.erase_everywhere(s, ask.access, entry_id))
    ask.kb.worker.wake()
    return {"erased": entry_id}


@router.get("/notices")
async def notices(ask: Asks) -> dict[str, Any]:
    """What this person is to know."""

    def _list(s: Session) -> list[dict[str, Any]]:
        mine = select(Notice).where(Notice.sub == ask.caller.sub).order_by(Notice.id)
        return [{"id": n.id, "at": n.at, "code": n.code} for n in s.scalars(mine)]

    return {"notices": await ask.kb.db.run(_list)}


@router.delete("/notices")
async def notices_read(ask: Asks, up_to: int) -> dict[str, Any]:
    """They have read those up to the one with this id."""
    await ask.kb.db.run(
        lambda s: s.execute(
            delete(Notice).where(Notice.sub == ask.caller.sub, Notice.id <= up_to)
        )
    )
    return {"read": up_to}


# ---- what someone left behind ----------------------------------------------------------------


@router.get("/spaces/{space_id}/leavers")
async def list_leavers(space_id: str, ask: Asks) -> dict[str, Any]:
    """Those who left the organisation with something in their private space."""
    return {"leavers": await ask.kb.db.run(lambda s: leavers.listed(s, ask.access, space_id))}


@router.get("/leavers/{space_id}")
async def look_at_leaver(space_id: str, ask: Asks) -> dict[str, Any]:
    return await ask.kb.db.run(lambda s: leavers.look(s, ask.access, space_id))


class Recovery(BaseModel):
    space: Id  # where the copies go
    ids: Ids  # entries and documents


@router.post("/leavers/{space_id}/recover")
async def recover(space_id: str, body: Recovery, ask: Asks) -> dict[str, Any]:
    done = await ask.kb.db.run(
        lambda s: leavers.recover(s, ask.access, space_id, body.space, body.ids)
    )
    ask.kb.worker.wake()
    return {"recovered": done}
