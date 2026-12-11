"""What a web page says now, without keeping it."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from pipeline.api import AuthDep
from pipeline.parsers import web

router: APIRouter = APIRouter()

PAGE_MAX = 5_000_000  # bytes that are read
PARAGRAPHS_MAX = 1000
PARAGRAPH_MAX = 1000  # characters


class WebCheckRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2000)


@router.post("/web/check")
def check_web_page(req: WebCheckRequest, _auth: AuthDep) -> dict[str, Any]:
    """The title and the paragraphs of a page at a public address, as they are read for
    ingestion; kb-api compares them with those of the last time. Nothing is stored."""
    try:
        html = web._browser_fetch(req.url, public_only=True)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if b"\0" in html[:1000] or html.startswith(b"%PDF"):
        return {"title": "", "paragraphs": []}  # no page
    # Without the address: for some the parser fetches more, from wherever that leads.
    page = web.WebParser()._parse_bytes(html[:PAGE_MAX], "")
    lines = (line.strip() for line in page.body.splitlines())
    paragraphs = [line[:PARAGRAPH_MAX] for line in lines if line]
    return {"title": page.title, "paragraphs": paragraphs[:PARAGRAPHS_MAX]}
