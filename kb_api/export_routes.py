"""kb-api's routes for a space as one file, and for taking one in (kb_api/exporting.py)."""

from __future__ import annotations

from collections import Counter
from dataclasses import asdict
from typing import Annotated, Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from kb_api import exporting, importing
from kb_api.asking import Asks
from kb_api.errors import Refused
from kb_api.fields import LINKS_MAX

router = APIRouter(prefix="/v1")

_Id = Annotated[str, Field(max_length=100)]


class FileType(BaseModel):
    id: _Id
    key: _Id
    definition: dict[str, Any]


class FileEntry(BaseModel):
    id: _Id
    type: _Id
    title: Annotated[str, Field(max_length=2000)]
    family: _Id = ""
    values: Annotated[dict[str, Any], Field(max_length=60)] = {}
    links: Annotated[
        dict[str, Annotated[list[_Id], Field(max_length=LINKS_MAX)]], Field(max_length=60)
    ] = {}


class File(BaseModel):
    """An export (kb_api/exporting.py); what it says besides is not needed to take it in."""

    format: Literal["pacod-kb space"]
    version: Literal[1]
    types: Annotated[list[FileType], Field(max_length=exporting.TYPES_MAX)]
    entries: Annotated[list[FileEntry], Field(max_length=exporting.ENTRIES_MAX)]
    elsewhere: dict[_Id, Annotated[str, Field(max_length=2000)]] = {}


class SpaceImport(BaseModel):
    file: dict[str, Any]  # a File: what is wrong with it is said as for a person
    existing: importing.Existing = "skip"
    dry: bool = False  # say what would happen, and do nothing


@router.get("/spaces/{space_id}/export")
async def export(space_id: str, ask: Asks) -> dict[str, Any]:
    """The space's entries and their types, as one file."""
    return await ask.kb.db.run(lambda s: exporting.export(s, ask.access, space_id))


@router.post("/spaces/{space_id}/import/space")
async def take_in(space_id: str, body: SpaceImport, ask: Asks) -> dict[str, Any]:
    """Take in a file that a space was exported as."""
    try:
        given = File.model_validate(body.file)
    except ValidationError as exc:
        wrong = exc.errors()[0]
        where = ".".join(str(x) for x in wrong["loc"])
        message = f"This is not a file that a space was exported as ({where}: {wrong['msg']})."
        raise Refused(422, "bad_file", message) from exc
    file = exporting.File(
        [exporting.FileType(t.id, t.key, t.definition) for t in given.types],
        [
            exporting.FileEntry(e.id, e.type, e.title, e.family, e.values, e.links)
            for e in given.entries
        ],
        given.elsewhere,
    )

    def _take_in(s: Session) -> exporting.Taken:
        done = exporting.take_in(s, ask.access, space_id, file, body.existing)
        if body.dry:
            s.rollback()
        return done

    done = await ask.kb.db.run(_take_in)
    ask.kb.worker.wake()
    return {
        "counts": Counter(x.what for x in done.entries),
        "types": [asdict(x) for x in done.types],
        "entries": [asdict(x) for x in done.entries],
    }
