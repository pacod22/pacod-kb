"""The Agent editor: the reading agent's steps, their settings and its versions, for kb's
administrators (the pipeline's /agents routes, pipeline/agents/).

Every change is made over the draft's revision the page showed: each form sends it, and a
change to a draft that was changed meanwhile (in another tab, or by another admin) is refused
and said so, never merged. After each change the whole editor is drawn again, with the
revision the draft has now.

A step's setting is either set in the draft or inherited (AI Management's, the environment's,
the code's, or kb-api's own): its "Set here" box says which, and a blank value is inherited.

The Test tab has kb-api read a document with the dev version, saving nothing (a test reading,
kb_api/extracting.py), as the signed-in admin: in a space they may save in, as a reading would.
"""

from __future__ import annotations

import copy
import logging
from typing import Annotated, Any

import httpx
from fastapi import APIRouter, Depends, Form, Query, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from starlette.datastructures import FormData

from web.auth import Principal, require_role
from web.dependencies import PipelineClientDep
from web.kb_api import KbApiError, Levels
from web.templates_config import templates

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/kb/agents")

AdminDep = Annotated[Principal, Depends(require_role("admin"))]

TABS = {"steps": "Steps", "versions": "Versions", "test": "Test"}
_OPEN = ("waiting", "asking")
_ASSISTED = ("prompt", "type_map")  # the settings' widgets the assistant writes

# Where a blank setting's value comes from, by the target's group.
_FROM = {
    "runtime": "AI Management",
    "prompt": "AI Management's Prompts",
    "reading": "the default",
    "kb_api": "kb-api",
}
# Settings whose inherited value is not one figure.
_INHERITED = {
    "reading.route_model": "the Finding entries step's model",
    "reading.review_model": "the Finding entries step's model",
    "reading.review_max_tokens": "the Finding entries step's limit",
    "kb_api.max_rounds": "kb-api's own (KB_EXTRACT_ROUNDS)",
    "kb_api.attempts": "kb-api's own (3 tries)",
}
_ACTIONS = {
    "adopt": "Adopted",
    "publish": "Published",
    "deploy_dev": "Deployed to dev",
    "rollback": "Rolled back",
}
_STALE = (
    "The draft was changed meanwhile, in another tab or by another admin: it is shown as it "
    "is now. Make your change again."
)


def _unavailable() -> KbApiError:
    return KbApiError(503, "unavailable", "The pipeline cannot be reached. Try again in a moment.")


async def _get(client: httpx.AsyncClient, path: str, **params: Any) -> dict[str, Any] | None:
    try:
        r = await client.get(path, params=params)
    except httpx.HTTPError:
        return None
    if r.status_code != 200:
        return None
    answer: dict[str, Any] = r.json()
    return answer


async def _send(
    client: httpx.AsyncClient, method: str, path: str, body: dict[str, Any]
) -> httpx.Response:
    try:
        return await client.request(method, path, json=body)
    except httpx.HTTPError as exc:
        raise _unavailable() from exc


def _problem(r: httpx.Response) -> tuple[str, list[dict[str, Any]]]:
    """What a refusal of the pipeline says, and the issues it names."""
    try:
        detail = r.json().get("detail")
    except ValueError:
        detail = None
    if isinstance(detail, dict):
        if detail.get("code") == "stale_revision":
            return _STALE, []
        return str(detail.get("message") or detail.get("code")), list(detail.get("issues") or [])
    return f"The pipeline refused it ({r.status_code}).", []


def _int(value: Any) -> int | None:
    try:
        return int(str(value))
    except ValueError:
        return None


# ---- what the page shows ---------------------------------------------------------------------


def _kind(prop: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    """A setting's JSON type, and the schema that has its limits (an optional one's is in
    ``anyOf``)."""
    for part in (prop, *prop.get("anyOf", [])):
        if part.get("type") not in (None, "null"):
            return str(part["type"]), part
    return "string", prop


def _shown(value: Any) -> str:
    if isinstance(value, bool):
        return "yes" if value else "no"
    if value is None or value == {}:
        return "none"
    return str(value)


def _fields(
    node_type: dict[str, Any], node: dict[str, Any], base: dict[str, Any]
) -> list[dict[str, Any]]:
    """A step's settings as its form shows them."""
    out: list[dict[str, Any]] = []
    config = node.get("config") or {}
    for name, prop in (node_type["config_schema"].get("properties") or {}).items():
        kind, limits = _kind(prop)
        target = str(prop.get("x-target", ""))
        widget = prop.get("x-widget") or {"boolean": "bool", "integer": "number"}.get(kind, "text")
        inherited = base.get(target)
        if target in _INHERITED and inherited is None:
            told = _INHERITED[target]
        elif widget == "prompt":
            told = f"the text in {_FROM['prompt']}"
        else:
            told = f"{_shown(inherited)} ({_FROM.get(target.split('.')[0], 'the default')})"
        own = name in config
        value = config.get(name) if own else inherited
        out.append(
            {
                "name": name,
                "title": prop.get("title") or name,
                "widget": widget,
                "target": target,
                "own": own,
                "value": value,
                "rows": sorted((value or {}).items()) if widget == "type_map" else [],
                "inherited": told,
                "min": limits.get("minimum"),
                "max": limits.get("maximum"),
            }
        )
    return out


def _labels(registry: dict[str, Any]) -> dict[str, str]:
    """Each target and step by the name the editor shows it by."""
    out: dict[str, str] = {}
    for nt in registry["node_types"]:
        out[nt["type"]] = nt["label"]
        for prop in (nt["config_schema"].get("properties") or {}).values():
            if prop.get("x-target"):
                out[prop["x-target"]] = f"{nt['label']}: {prop.get('title', '')}"
    return out


def _changes(diff: list[dict[str, Any]], labels: dict[str, str]) -> list[str]:
    """What publishing the draft would change, in words."""
    out: list[str] = []
    for d in diff:
        if "step" in d:
            name = labels.get(d["step"], d["step"])
            out.append(f"{name}: {'turned on' if d['on'] else 'turned off'}")
        elif d.get("text"):
            out.append(f"{labels.get(d['target'], d['target'])}: changed")
        else:
            name = labels.get(d["target"], d["target"])
            out.append(f"{name}: {_shown(d.get('prod'))} → {_shown(d.get('value'))}")
    return out


async def _context(
    client: httpx.AsyncClient,
    *,
    step: str,
    tab: str,
    message: tuple[str, str] | None = None,
    refused: list[dict[str, Any]] | None = None,
    test: dict[str, Any] | None = None,
) -> dict[str, Any]:
    registry = await _get(client, "/agents/registry")
    reader = await _get(client, "/agents/reader")
    if registry is None or reader is None:
        return {"unavailable": True, "message": message}
    base = (await _get(client, "/agents/reader/effective", source="base")) or {}
    draft = await _get(client, "/agents/reader/effective", source="draft")
    types = {nt["type"]: nt for nt in registry["node_types"]}
    nodes = [n for n in reader["draft"]["nodes"] if n["type"] in types]
    issues = list(reader.get("issues") or [])
    node = next((n for n in nodes if n["id"] == step), nodes[0] if nodes else None)
    context: dict[str, Any] = {
        "unavailable": False,
        "message": message,
        "refused": refused or [],
        "tab": tab if tab in TABS else "steps",
        "tabs": TABS,
        "reader": reader,
        "revision": reader["revision"],
        "nodes": nodes,
        "types": types,
        "node": node,
        "node_type": types[node["type"]] if node else None,
        "fields": _fields(types[node["type"]], node, base.get("values") or {}) if node else [],
        "assistable": _ASSISTED,
        "issues": issues,
        "node_issues": [i for i in issues if node and i.get("node_id") == node["id"]],
        "errors": sum(1 for i in issues if i.get("severity") == "error"),
        "models": registry.get("models") or [],
        "changes": None if draft is None else _changes(draft["diff_vs_prod"], _labels(registry)),
    }
    if context["tab"] == "versions":
        context["versions"] = ((await _get(client, "/agents/reader/versions")) or {}).get(
            "versions", []
        )
        context["deployments"] = ((await _get(client, "/agents/reader/deployments")) or {}).get(
            "deployments", []
        )
        context["actions"] = _ACTIONS
    context["test"] = test or {"available": False}
    return context


async def _render(
    request: Request,
    client: httpx.AsyncClient,
    *,
    step: str = "",
    tab: str = "steps",
    message: tuple[str, str] | None = None,
    refused: list[dict[str, Any]] | None = None,
    test: dict[str, Any] | None = None,
) -> HTMLResponse:
    context = await _context(
        client, step=step, tab=tab, message=message, refused=refused, test=test
    )
    if request.headers.get("HX-Request") == "true":
        return templates.TemplateResponse(request, "agents/_editor.html", context)
    return templates.TemplateResponse(request, "agents/reader.html", context)


@router.get("")
async def home(_me: AdminDep) -> RedirectResponse:
    return RedirectResponse("/kb/agents/reader", 303)


@router.get("/reader", response_class=HTMLResponse)
async def reader_page(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    step: str = Query("", max_length=40),
    tab: str = Query("steps", max_length=20),
    space: str = Query("", max_length=64),
    document: str = Query("", max_length=64),
) -> HTMLResponse:
    """The reading agent: its draft step by step, its versions, or a test reading."""
    test = await _testing(request, me, space, document) if tab == "test" else None
    return await _render(request, client, step=step, tab=tab, test=test)


# ---- test readings ---------------------------------------------------------------------------


def _levels(request: Request, me: Principal) -> Levels | None:
    http: httpx.AsyncClient | None = request.app.state.kb_api
    return None if http is None else Levels(me, request, http)


def _testable(space: dict[str, Any], doc: dict[str, Any]) -> bool:
    """A document read for its text, not an entry's file; a private one only when its owner
    let it go to AI (Advanced mode)."""
    plain = doc.get("status") == "ok" and not doc.get("entry")
    return plain and (space["kind"] != "private" or doc.get("mode") == "advanced")


async def _testing(
    request: Request, me: Principal, space_id: str, document_id: str
) -> dict[str, Any]:
    """What the Test tab shows: the spaces the admin may save in, the chosen one's documents,
    and the chosen document's last test reading."""
    levels = _levels(request, me)
    if levels is None:
        return {"available": False}
    out: dict[str, Any] = {"available": True, "spaces": [], "documents": [], "error": None}
    out.update(space=space_id, document=document_id, reading=None)
    try:
        for organisation in (await levels.tree()).get("organisations", []):
            private = [organisation["private"]] if organisation.get("private") else []
            for one in (organisation, *organisation.get("workspaces", []), *private):
                if one.get("may", {}).get("write"):
                    named = organisation["name"]
                    name = named if one is organisation else f"{named} / {one['name']}"
                    if one["kind"] == "private":
                        name = f"{named} / your private space"
                    out["spaces"].append({"id": one["id"], "kind": one["kind"], "name": name})
        chosen = next((x for x in out["spaces"] if x["id"] == space_id), None)
        if chosen is not None:
            listed = await levels.get("spaces", space_id, "documents")
            docs = [d for d in listed.get("documents", []) if _testable(chosen, d)]
            out["documents"] = sorted(docs, key=lambda d: (d.get("path") or "", d["name"]))
        if document_id and any(d["id"] == document_id for d in out["documents"]):
            out["reading"] = (await levels.get("documents", document_id)).get("test_reading")
        else:
            out["document"] = ""
    except KbApiError as exc:
        out["error"] = exc.message
    return out


@router.post("/reader/test", response_class=HTMLResponse)
async def start_test(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    space: str = Form(..., max_length=64),
    document: str = Form(..., max_length=64),
) -> HTMLResponse:
    """Have kb-api read the document with the dev version, saving nothing. It is billed."""
    levels = _levels(request, me)
    message: tuple[str, str]
    if levels is None:
        message = ("bad", "Test readings need kb-api, which this installation does not have.")
    else:
        try:
            await levels.call("POST", "documents", document, "extract", json={"test": True})
            message = ("good", "The test reading has begun: its result shows here.")
        except KbApiError as exc:
            message = ("bad", exc.message)
    test = await _testing(request, me, space, document)
    return await _render(request, client, tab="test", message=message, test=test)


@router.get("/reader/test/result", response_class=HTMLResponse)
async def test_result(
    request: Request,
    me: AdminDep,
    space: str = Query(..., max_length=64),
    document: str = Query(..., max_length=64),
) -> HTMLResponse:
    """The document's test reading, asked for again while it is under way."""
    levels = _levels(request, me)
    test: dict[str, Any] = {"available": levels is not None, "space": space, "document": document}
    test.update(reading=None, error=None)
    if levels is not None:
        try:
            test["reading"] = (await levels.get("documents", document)).get("test_reading")
        except KbApiError as exc:
            test["error"] = exc.message
    return templates.TemplateResponse(request, "agents/_test_result.html", {"test": test})


# ---- a step's settings -----------------------------------------------------------------------


def _config(node_type: dict[str, Any], form: FormData) -> dict[str, Any]:
    """The settings the form sets here; the others (and blank ones) are left to inherit."""
    config: dict[str, Any] = {}
    for name, prop in (node_type["config_schema"].get("properties") or {}).items():
        if form.get(f"o_{name}") is None:
            continue
        kind, _limits = _kind(prop)
        if prop.get("x-widget") == "type_map":
            keys = [str(k).strip() for k in form.getlist(f"k_{name}")]
            texts = [str(t).strip() for t in form.getlist(f"t_{name}")]
            config[name] = {k: t for k, t in zip(keys, texts, strict=False) if k and t}
        elif kind == "boolean":
            config[name] = form.get(f"v_{name}") is not None
        else:
            raw = str(form.get(f"v_{name}", ""))
            if raw.strip():
                config[name] = raw if prop.get("x-widget") == "prompt" else raw.strip()
    return config


async def _edited(client: httpx.AsyncClient, node_id: str, form: FormData) -> dict[str, Any] | None:
    """The draft with the form's step as the form has it; None when there is no such step."""
    registry = await _get(client, "/agents/registry")
    reader = await _get(client, "/agents/reader")
    if registry is None or reader is None:
        raise _unavailable()
    types = {nt["type"]: nt for nt in registry["node_types"]}
    graph: dict[str, Any] = copy.deepcopy(reader["draft"])
    node = next((n for n in graph["nodes"] if n["id"] == node_id), None)
    if node is None or node["type"] not in types:
        return None
    node_type = types[node["type"]]
    node["config"] = _config(node_type, form)
    if node_type["toggleable"]:
        node["enabled"] = form.get("enabled") is not None
    return graph


@router.post("/reader/steps/{node_id}", response_class=HTMLResponse)
async def save_step(
    request: Request, _me: AdminDep, client: PipelineClientDep, node_id: str
) -> HTMLResponse:
    """Save the draft with this step as the form has it, over the revision the page showed."""
    form = await request.form()
    graph = await _edited(client, node_id, form)
    if graph is None:
        raise KbApiError(404, "not_found", "The draft has no such step.")
    body = {"graph": graph, "revision": _int(form.get("revision")) or 0}
    r = await _send(client, "PUT", "/agents/reader/draft", body)
    if r.status_code == 200:
        errors = sum(1 for i in r.json().get("issues", []) if i.get("severity") == "error")
        said = "Saved." if not errors else "Saved, with errors to fix before it can go out."
        return await _render(request, client, step=node_id, message=("good", said))
    text, issues = _problem(r)
    return await _render(request, client, step=node_id, message=("bad", text), refused=issues)


@router.post("/reader/check/{node_id}", response_class=HTMLResponse)
async def check_step(
    request: Request, _me: AdminDep, client: PipelineClientDep, node_id: str
) -> HTMLResponse:
    """What would be wrong with the step as the form has it now, unsaved."""
    form = await request.form()
    issues: list[dict[str, Any]] = []
    try:
        graph = await _edited(client, node_id, form)
        if graph is not None:
            r = await _send(client, "POST", "/agents/reader/validate", {"graph": graph})
            if r.status_code == 200:
                issues = [i for i in r.json().get("issues", []) if i.get("node_id") == node_id]
    except KbApiError:
        pass  # the pipeline away: saving will say so
    return templates.TemplateResponse(
        request, "agents/_issues.html", {"node_issues": issues, "checked": True}
    )


async def _types(request: Request, me: Principal) -> list[dict[str, str]]:
    """The installation's types, for the assistant to write instructions under their keys:
    none when kb-api cannot say (the assistant is then told no keys)."""
    levels = _levels(request, me)
    if levels is None:
        return []
    try:
        listed = await levels.get("types")
    except KbApiError as exc:
        logger.warning("The types were not listed for the assistant: %s", exc.code)
        return []
    return [
        {
            "key": str(t["key"])[:64],
            "name": str(t.get("plural") or t.get("name") or "")[:200],
            "about": str(t.get("about") or "")[:1000],
        }
        for t in listed.get("types", [])[:200]
        if t.get("key")
    ]


@router.post("/reader/assist/{node_id}", response_class=HTMLResponse)
async def assist(
    request: Request, me: AdminDep, client: PipelineClientDep, node_id: str
) -> HTMLResponse:
    """The assistant's texts for the step as the form has it: a suggestion, put in the form by
    the page (agentUse), saved only with the form. It calls a model, which is billed."""
    form = await request.form()
    instruction = str(form.get("assist_instruction", "")).strip()
    context: dict[str, Any] = {"suggestion": None, "error": None, "titles": {}, "widgets": {}}
    try:
        registry = await _get(client, "/agents/registry")
        graph = await _edited(client, node_id, form)
        node = None if graph is None else next(n for n in graph["nodes"] if n["id"] == node_id)
        if registry is not None and node is not None:
            node_type = next(t for t in registry["node_types"] if t["type"] == node["type"])
            for name, prop in (node_type["config_schema"].get("properties") or {}).items():
                context["titles"][name] = prop.get("title") or name
                context["widgets"][name] = prop.get("x-widget") or ""
        if graph is None:
            context["error"] = "The draft has no such step."
        elif not instruction:
            context["error"] = "Say what the assistant should write."
        else:
            body: dict[str, Any] = {"graph": graph, "node_id": node_id}
            body.update(instruction=instruction[:2000], types=await _types(request, me))
            r = await _send(client, "POST", "/agents/reader/assist", body)
            if r.status_code == 200:
                context["suggestion"] = r.json()
            else:
                context["error"] = _problem(r)[0]
    except KbApiError as exc:
        context["error"] = exc.message
    return templates.TemplateResponse(request, "agents/_assist.html", context)


# ---- going out -------------------------------------------------------------------------------


async def _done(
    request: Request,
    client: PipelineClientDep,
    r: httpx.Response,
    said: str,
    *,
    tab: str = "steps",
) -> HTMLResponse:
    if r.status_code == 200:
        return await _render(request, client, tab=tab, message=("good", said))
    text, issues = _problem(r)
    return await _render(request, client, tab=tab, message=("bad", text), refused=issues)


@router.post("/reader/publish", response_class=HTMLResponse)
async def publish(
    request: Request,
    _me: AdminDep,
    client: PipelineClientDep,
    revision: int = Form(...),
    note: str = Form("", max_length=500),
) -> HTMLResponse:
    """Publish the draft the page showed: readings from now on run it."""
    body = {"revision": revision, "note": note}
    r = await _send(client, "POST", "/agents/reader/publish", body)
    number = r.json().get("published", {}).get("number") if r.status_code == 200 else None
    said = f"Published as v{number}: readings from now on run it."
    return await _done(request, client, r, said)


@router.post("/reader/deploy-dev", response_class=HTMLResponse)
async def deploy_dev(
    request: Request, _me: AdminDep, client: PipelineClientDep, revision: int = Form(...)
) -> HTMLResponse:
    """Make the draft the page showed the dev version, which test readings run."""
    r = await _send(client, "POST", "/agents/reader/deploy-dev", {"revision": revision})
    number = r.json().get("dev", {}).get("number") if r.status_code == 200 else None
    return await _done(request, client, r, f"Deployed to dev as v{number}.")


@router.post("/reader/rollback", response_class=HTMLResponse)
async def rollback(
    request: Request, _me: AdminDep, client: PipelineClientDep, version_id: int = Form(...)
) -> HTMLResponse:
    """Readings from now on run an earlier release."""
    r = await _send(client, "POST", "/agents/reader/rollback", {"version_id": version_id})
    number = r.json().get("published", {}).get("number") if r.status_code == 200 else None
    said = f"Rolled back: readings from now on run v{number}."
    return await _done(request, client, r, said, tab="versions")


@router.post("/reader/load", response_class=HTMLResponse)
async def load_version(
    request: Request,
    _me: AdminDep,
    client: PipelineClientDep,
    version_id: int = Form(...),
    revision: int = Form(...),
) -> HTMLResponse:
    """The draft becomes a copy of a version."""
    body = {"version_id": version_id, "revision": revision}
    r = await _send(client, "POST", "/agents/reader/draft/reset", body)
    return await _done(request, client, r, "The draft is now a copy of that version.")


@router.post("/reader/adopt", response_class=HTMLResponse)
async def readopt(
    request: Request, _me: AdminDep, client: PipelineClientDep, revision: int = Form(...)
) -> HTMLResponse:
    """The draft sets nothing of its own again: every setting is inherited."""
    r = await _send(client, "POST", "/agents/reader/adopt", {"revision": revision})
    return await _done(request, client, r, "The draft sets nothing of its own any more.")
