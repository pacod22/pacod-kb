"""Activity: what AI, searches and AI agents asked and were answered (pipeline/tracing.py),
for kb's administrators.

Where the installation has levels the log is read through kb-api (kb_api/activity.py), as the
signed-in admin: only kb-api's key reaches the levels' runs, and kb-api shows them to kb's
admins alone. Where it has none, the pipeline's own key reads it. How long it is kept is the
pipeline's setting either way.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated, Any
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, Form, Query, Request
from fastapi.responses import HTMLResponse, RedirectResponse

from web.auth import Principal, require_role
from web.dependencies import PipelineClientDep
from web.kb_api import KbApiError, Levels
from web.templates_config import templates

router = APIRouter(prefix="/kb/activity")

AdminDep = Annotated[Principal, Depends(require_role("admin"))]

KINDS = {
    "entry_reading": "Reading for entries",
    "reading_test": "Test reading",
    "ingest": "Ingest",
    "search": "Search",
    "agent_tool": "AI agent's tool call",
    "editor_assist": "Editor's assistant",
    "gateway_test": "Gateway test",
    "job": "Job",
}

STEP_KINDS = {
    "llm": "AI",
    "rag": "Search",
    "tool": "Tool",
    "check": "Check",
    "decision": "Decision",
}

_PAGE = 50


def _unavailable() -> KbApiError:
    return KbApiError(503, "unavailable", "The pipeline cannot be reached. Try again in a moment.")


async def _read(
    request: Request, me: Principal, client: httpx.AsyncClient, *parts: str, **params: Any
) -> dict[str, Any] | None:
    """The log's ``/traces/…`` (or kb-api's ``/v1/activity/…``) at *parts*; None: not there."""
    given = {k: v for k, v in params.items() if v not in ("", None)}
    http: httpx.AsyncClient | None = request.app.state.kb_api
    if http is not None:
        try:
            found: dict[str, Any] = await Levels(me, request, http).get("activity", *parts, **given)
        except KbApiError as exc:
            if exc.status == 404:
                return None
            raise
        return found
    path = "/traces" + "".join("/" + quote(p, safe="") for p in parts)
    try:
        r = await client.get(path, params=given)
    except httpx.HTTPError as exc:
        raise _unavailable() from exc
    if r.status_code == 404:
        return None
    if not r.is_success:
        raise KbApiError(r.status_code, "error", "The log could not be read.")
    answer: dict[str, Any] = r.json()
    return answer


async def _retention(client: httpx.AsyncClient) -> dict[str, Any] | None:
    try:
        r = await client.get("/traces/settings")
    except httpx.HTTPError:
        return None
    return r.json() if r.status_code == 200 else None


@router.get("", response_class=HTMLResponse)
async def activity(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    kind: str = Query("", max_length=32),
    status: str = Query("", max_length=16),
    words: str = Query("", max_length=200),
    actor: str = Query("", max_length=128),
    agent: str = Query("", max_length=128),
    doc_id: str = Query("", max_length=64),
    interaction_id: int | None = Query(None),
    offset: int = Query(0, ge=0),
) -> HTMLResponse:
    """Runs, newest first, with filters; the list alone when htmx asks."""
    filters = {
        "kind": kind, "status": status, "words": words, "actor": actor, "agent": agent,
        "doc_id": doc_id, "interaction_id": interaction_id,
    }  # fmt: skip
    found = await _read(request, me, client, **filters, limit=_PAGE, offset=offset)
    state = found or {"runs": [], "total": 0, "kinds": []}
    context = {
        "state": state,
        "filters": filters,
        "offset": offset,
        "limit": _PAGE,
        "kinds": KINDS,
        "kind_options": sorted({*KINDS, *state.get("kinds", [])}),
        "query": _query(filters),
    }
    if request.headers.get("HX-Request") == "true":
        return templates.TemplateResponse(request, "activity/_runs.html", context)
    context["retention"] = await _retention(client)
    return templates.TemplateResponse(request, "activity/index.html", context)


def _query(filters: dict[str, Any]) -> str:
    """The filters as a query string, for the paging links."""
    return "&".join(
        f"{k}={quote(str(v), safe='')}" for k, v in filters.items() if v not in ("", None)
    )


@router.get("/of-call/{interaction_id}")
async def of_call(
    request: Request, me: AdminDep, client: PipelineClientDep, interaction_id: int
) -> RedirectResponse:
    """The run a model's call (AI Management's Interactions) was made in."""
    found = await _read(request, me, client, interaction_id=interaction_id, limit=2)
    runs = (found or {}).get("runs", [])
    if len(runs) == 1:
        return RedirectResponse(f"/kb/activity/runs/{quote(runs[0]['id'], safe='')}", 303)
    return RedirectResponse(f"/kb/activity?interaction_id={interaction_id}", 303)


@router.get("/runs/{run_id}", response_class=HTMLResponse)
async def run(
    request: Request, me: AdminDep, client: PipelineClientDep, run_id: str
) -> HTMLResponse:
    """A run: what it is, and its steps one after the other."""
    found = await _read(request, me, client, run_id)
    if found is None:
        raise KbApiError(404, "not_found", "There is no such run: it may have been deleted.")
    return templates.TemplateResponse(
        request,
        "activity/run.html",
        {
            "run": found,
            "steps": _timed(found, found.get("steps_list", [])),
            "kinds": KINDS,
            "step_kinds": STEP_KINDS,
        },
    )


@router.get("/runs/{run_id}/steps/{step_id}", response_class=HTMLResponse)
async def step(
    request: Request, me: AdminDep, client: PipelineClientDep, run_id: str, step_id: int
) -> HTMLResponse:
    """A step's whole texts, shown when it is opened."""
    found = await _read(request, me, client, run_id, "steps", str(step_id))
    if found is None:
        raise KbApiError(404, "not_found", "There is no such step: it may have been deleted.")
    return templates.TemplateResponse(request, "activity/_step.html", {"step": found})


@router.post("/retention", response_class=HTMLResponse)
async def change_retention(
    request: Request,
    _me: AdminDep,
    client: PipelineClientDep,
    days: str = Form(""),
    deployment: str = Form(""),
) -> HTMLResponse:
    """Keep the log so many days; *deployment*: the deployment's own number again."""
    error = None
    chosen: int | None = None
    if not deployment:
        try:
            chosen = int(days)
        except ValueError:
            chosen = 0
        if not 1 <= chosen <= 3650:
            error = "Give a number of days from 1 to 3650."
    retention = await _retention(client)
    if error is None:
        try:
            r = await client.put("/traces/settings", json={"retention_days": chosen})
        except httpx.HTTPError as exc:
            raise _unavailable() from exc
        if r.status_code == 200:
            retention = r.json()
        else:
            error = "The setting was not saved."
    return templates.TemplateResponse(
        request,
        "activity/_retention.html",
        {"retention": retention, "error": error, "saved": error is None},
    )


def _timed(run: dict[str, Any], steps: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Each step with where it starts and how long it takes, as shares of the whole run, for
    its bar on the timeline."""
    start = _when(run.get("started_at"))
    spans = []
    for s in steps:
        at = _when(s.get("started_at"))
        begin = (at - start).total_seconds() * 1000 if at and start else 0.0
        spans.append((max(0.0, begin), max(0, int(s.get("duration_ms") or 0))))
    whole = max([b + d for b, d in spans] + [int(run.get("duration_ms") or 0), 1])
    out = []
    for s, (begin, duration) in zip(steps, spans, strict=True):
        left = min(100.0, 100 * begin / whole)
        width = max(1.0, min(100.0 - left, 100 * duration / whole))
        out.append({**s, "bar_left": round(left, 1), "bar_width": round(width, 1)})
    return out


def _when(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        when = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return when if when.tzinfo else when.replace(tzinfo=UTC)
