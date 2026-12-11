"""kb-api's route for taking in many entries at once (kb_api/importing.py)."""

from __future__ import annotations

from collections import Counter
from dataclasses import asdict
from typing import Annotated, Any

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from kb_api import importing
from kb_api.asking import Asks

router = APIRouter(prefix="/v1")


class Row(BaseModel):
    title: Annotated[str, Field(max_length=2000)]
    cells: Annotated[dict[str, str], Field(max_length=60)] = {}


class Import(BaseModel):
    type: Annotated[str, Field(max_length=100)]
    rows: Annotated[list[Row], Field(max_length=importing.ROWS_MAX)]
    existing: importing.Existing = "skip"
    dry: bool = False  # say what would happen, and do nothing


@router.post("/spaces/{space_id}/import")
async def take_in(space_id: str, body: Import, ask: Asks) -> dict[str, Any]:
    rows = [importing.Row(row.title, row.cells) for row in body.rows]

    def _take_in(s: Session) -> list[importing.Outcome]:
        done = importing.take_in(s, ask.access, space_id, body.type, rows, body.existing)
        if body.dry:
            s.rollback()
        return done

    done = await ask.kb.db.run(_take_in)
    ask.kb.worker.wake()
    return {"counts": Counter(x.what for x in done), "rows": [asdict(x) for x in done]}
