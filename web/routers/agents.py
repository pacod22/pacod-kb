"""The Agent editor: the reader's capabilities, their settings and its versions, for kb's
administrators (the pipeline's /agents routes, pipeline/agents/). It is laid out and behaves as
pacod-ap's agent editor does: a header with Save, Deploy to dev and Publish; the capabilities (its
input, the agent, its tools, its policies, its output) as a palette and as cards on a canvas; a
side panel with the chosen card's settings, the agent's own, its versions and a test reading.

Every step is edited in one form (``#agent-draft``), kept in the page until it is saved: its
fields are named by step (``<node>.o_<field>`` "set here", ``<node>.v_<field>`` the value), and
only the steps whose ``<node>.present`` arrived are taken from it, so a form without them changes
nothing. Deploy to dev and Publish save the form first when it differs from the stored draft.
Every change is made over the draft's revision the page showed: a change to a draft that was
changed meanwhile (in another tab, or by another admin) is refused and said so, never merged.
After each change the whole editor is drawn again, with the revision the draft has now.

A card's setting is either set in the draft or inherited (AI Management's, the environment's,
or the code's default); the form's check (``/reader/check``) validates it unsaved as it is
typed.

The Test tab has kb-api read a document with the dev version, saving nothing (a test reading,
kb_api/extracting.py), as the signed-in admin: in a space they may save in, as a reading would.
"""

from __future__ import annotations

import copy
import logging
from typing import Annotated, Any, TypedDict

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

TABS = {"step": "Capability", "agent": "Agent", "versions": "Versions", "test": "Test"}
_OPEN = ("waiting", "asking")
_ASSISTED = ("prompt", "type_map")  # the settings' widgets the assistant writes
# Each kind of card by the name the editor shows it by (registry.NodeType.category).
CATEGORIES = {
    "input": "Input",
    "generate": "Agent",
    "tool": "Tools",
    "policy": "Policies",
    "output": "Output",
}

# The canvas: the agent in the middle, between what it is given and what is saved; on its left
# the tools it may use, on its right what holds and rules what it stages, each joined to it. The
# cards are what the reader has, not steps in an order: the agent decides what to use when.
ROW, CARD_W, CARD_H, GAP = 100, 200, 60, 100
_MIDDLE = ("input", "generate", "output")  # by category, from the top

# Where a blank setting's value comes from, by the target's group.
_FROM = {
    "runtime": "AI Management",
    "prompt": "AI Management's Prompts",
    "reading": "the default",
    "kb_api": "the default",
}
# Settings whose inherited value is not one figure.
_INHERITED = {
    "reading.review_model": "the agent's model",
    "reading.review_max_tokens": "the agent's limit",
    "reading.reasoning_effort": "the model's own",
}
# Settings that, left blank, follow the agent's: an Override starts from its.
_FOLLOWS = {
    "reading.review_model": "model",
    "reading.review_max_tokens": "max_tokens",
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


def _float(value: Any) -> float | None:
    try:
        return float(str(value).replace(",", "."))
    except ValueError:
        return None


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
        return "on" if value else "off"
    if value is None or value == {}:
        return "none"
    return str(value)


def _widget(prop: dict[str, Any]) -> str:
    kind, _limits = _kind(prop)
    widgets = {"boolean": "bool", "integer": "number", "number": "number"}
    return str(prop.get("x-widget") or widgets.get(kind, "text"))


def _fields(
    node_type: dict[str, Any],
    node: dict[str, Any],
    base: dict[str, Any],
    prompts: dict[str, Any],
    issues: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """A step's settings as its panel shows them: set here or inherited, and the value an
    Override starts from (the inherited one)."""
    out: list[dict[str, Any]] = []
    config = node.get("config") or {}
    for name, prop in (node_type["config_schema"].get("properties") or {}).items():
        _kind_name, limits = _kind(prop)
        target = str(prop.get("x-target", ""))
        widget = _widget(prop)
        inherited = base.get(target)
        text = ""
        if widget == "prompt":
            prompt = prompts.get(target.split(".", 1)[1]) if target.startswith("prompt.") else None
            text = str((prompt or {}).get("value") or (prompt or {}).get("default") or "")
            inherited = text or inherited
            told = f"the text in {_FROM['prompt']}"
        elif target in _INHERITED and inherited is None:
            told = _INHERITED[target]
        else:
            told = f"{_shown(inherited)} · {_FROM.get(target.split('.')[0], 'the default')}"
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
                "inherited": told,
                "inherited_text": text,
                "rows": sorted((value or {}).items()) if widget == "type_map" else [],
                "min": limits.get("minimum"),
                "max": limits.get("maximum"),
                "decimal": _kind_name == "number",  # a fraction too, as 0.8
                "choices": [str(c) for c in limits.get("enum") or [] if c is not None],
                "text": widget in _ASSISTED,
                "issue": next(
                    (
                        i["message"]
                        for i in issues
                        if i.get("node_id") == node["id"] and i.get("field") == name
                    ),
                    None,
                ),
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
        if "meta" in d:
            out.append(f"The agent's {d['meta']}: changed")
        elif "step" in d:
            name = labels.get(d["step"], d["step"])
            out.append(f"{name}: {'turned on' if d['on'] else 'turned off'}")
        elif d.get("text"):
            out.append(f"{labels.get(d['target'], d['target'])}: changed")
        else:
            name = labels.get(d["target"], d["target"])
            out.append(f"{name}: {_shown(d.get('prod'))} → {_shown(d.get('value'))}")
    return out


def _canvas(nodes: list[dict[str, Any]]) -> dict[str, Any]:
    """Where each card stands, where its edges meet it, and the edges, as SVG paths: the agent's
    own column in the middle, the tools that may be switched off to its left, the rest to its
    right."""
    middle = sorted(
        (n for n in nodes if n["category"] in _MIDDLE), key=lambda n: _MIDDLE.index(n["category"])
    )
    others = [n for n in nodes if n["category"] not in _MIDDLE]
    left = [n for n in others if n["nt"].get("toggleable")]
    right = [n for n in others if not n["nt"].get("toggleable")]
    rows = max(len(left), len(right), 3)
    centre = (rows - 1) * ROW // 2  # the agent's row, level with the middle of the sides
    x_mid, x_right = CARD_W + GAP, 2 * (CARD_W + GAP)
    at: dict[str, tuple[int, int]] = {}
    handles: dict[str, list[str]] = {}
    for i, n in enumerate(middle):
        at[n["id"]] = (x_mid, [0, centre, 2 * centre][min(i, 2)])
        handles[n["id"]] = ["top", "bottom"]
    edges: list[dict[str, str]] = []
    half = CARD_W // 2
    for a, b in zip(middle, middle[1:], strict=False):
        (_ax, ay), (_bx, by) = at[a["id"]], at[b["id"]]
        x = x_mid + half
        edges.append({"d": f"M {x} {ay + CARD_H} L {x} {by}", "kind": "flow"})
    agent = next((n for n in middle if n["category"] == "generate"), None)
    y_agent = (at[agent["id"]][1] if agent else centre) + CARD_H // 2
    for side, x, cards in (("left", 0, left), ("right", x_right, right)):
        top = centre - (len(cards) - 1) * ROW // 2
        for i, n in enumerate(cards):
            y = top + i * ROW
            at[n["id"]] = (x, y)
            handles[n["id"]] = ["right" if side == "left" else "left"]
            if agent is None:
                continue
            ax = x_mid if side == "left" else x_mid + CARD_W
            bx = x + CARD_W if side == "left" else x
            bend = (ax + bx) // 2
            mid = y + CARD_H // 2
            edges.append(
                {
                    "d": f"M {ax} {y_agent} C {bend} {y_agent}, {bend} {mid}, {bx} {mid}",
                    "kind": "uses",
                }
            )
    if agent is not None:
        handles[agent["id"]] += [s for s, cards in (("left", left), ("right", right)) if cards]
    width = max((x for x, _y in at.values()), default=0) + CARD_W
    height = max((y for _x, y in at.values()), default=0) + CARD_H
    return {"at": at, "handles": handles, "edges": edges, "width": width, "height": height}


def _chip(fields: list[dict[str, Any]]) -> str | None:
    """What a step's card says under its name: the model it reads with."""
    for f in fields:
        if f["widget"] == "model" and f["value"]:
            return str(f["value"])
    return None


async def _context(
    client: httpx.AsyncClient,
    *,
    step: str,
    tab: str,
    message: tuple[str, str] | None = None,
    refused: list[dict[str, Any]] | None = None,
    test: dict[str, Any] | None = None,
    type_keys: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    registry = await _get(client, "/agents/registry")
    reader = await _get(client, "/agents/reader")
    if registry is None or reader is None:
        return {"unavailable": True, "message": message}
    base = (await _get(client, "/agents/reader/effective", source="base")) or {}
    draft = await _get(client, "/agents/reader/effective", source="draft")
    types = {nt["type"]: nt for nt in registry["node_types"]}
    issues = list(reader.get("issues") or [])
    prompts = registry.get("prompts") or {}
    nodes: list[dict[str, Any]] = []
    for n in reader["draft"]["nodes"]:
        nt = types.get(n["type"])
        if nt is None:
            continue
        fields = _fields(nt, n, base.get("values") or {}, prompts, issues)
        mine = [i for i in issues if i.get("node_id") == n["id"]]
        nodes.append(
            {
                **n,
                "nt": nt,
                "category": nt.get("category") or n["type"].split(".", 1)[0],
                "fields": fields,
                "chip": _chip(fields),
                "issues": [i for i in mine if not i.get("field")],
                "errors": sum(1 for i in mine if i.get("severity") == "error"),
                "warnings": sum(1 for i in mine if i.get("severity") != "error"),
            }
        )
    # A setting that follows the agent's starts an Override from its value, and a card that
    # reads with its model says so.
    finding = next((n for n in nodes if n["type"] == "generate.agent"), None)
    theirs = {f["name"]: f["value"] for f in finding["fields"]} if finding else {}
    for n in nodes:
        for f in n["fields"]:
            follows = _FOLLOWS.get(f["target"])
            if follows and not f["own"] and f["value"] is None:
                f["value"] = theirs.get(follows)
        if n["chip"] is None:
            n["chip"] = _chip(n["fields"])
    selected = next((n for n in nodes if n["id"] == step), None)
    tab = "step" if tab == "steps" else tab
    if tab not in TABS or (tab == "step" and selected is None):
        tab = "step" if selected is not None else "agent"
    groups: list[dict[str, Any]] = []
    for n in nodes:
        if not groups or groups[-1]["category"] != n["category"]:
            groups.append({"category": n["category"], "nodes": []})
        groups[-1]["nodes"].append(n)
    context: dict[str, Any] = {
        "unavailable": False,
        "message": message,
        "refused": refused or [],
        "tab": tab,
        "tabs": TABS,
        "reader": reader,
        "meta": reader["draft"].get("meta") or {},
        "revision": reader["revision"],
        "nodes": nodes,
        "groups": groups,
        "categories": CATEGORIES,
        "selected": selected,
        "canvas": _canvas(nodes),
        "card": {"w": CARD_W, "h": CARD_H},
        "issues": issues,
        "errors": sum(1 for i in issues if i.get("severity") == "error"),
        "warnings": sum(1 for i in issues if i.get("severity") != "error"),
        "models": [m["id"] for m in registry.get("models") or []],
        "type_keys": type_keys or [],
        "changes": None if draft is None else _changes(draft["diff_vs_prod"], _labels(registry)),
        "versions_loaded": False,
    }
    if tab == "versions":
        context.update(await _versions(client))
    context["test"] = test or {"available": False, "lazy": True}
    return context


async def _versions(client: httpx.AsyncClient) -> dict[str, Any]:
    return {
        "versions": ((await _get(client, "/agents/reader/versions")) or {}).get("versions", []),
        "deployments": ((await _get(client, "/agents/reader/deployments")) or {}).get(
            "deployments", []
        ),
        "actions": _ACTIONS,
        "versions_loaded": True,
    }


async def _render(
    request: Request,
    client: httpx.AsyncClient,
    me: Principal,
    *,
    step: str = "",
    tab: str = "",
    message: tuple[str, str] | None = None,
    refused: list[dict[str, Any]] | None = None,
    test: dict[str, Any] | None = None,
) -> HTMLResponse:
    context = await _context(
        client,
        step=step,
        tab=tab,
        message=message,
        refused=refused,
        test=test,
        type_keys=await _types(request, me),
    )
    if request.headers.get("HX-Request") == "true":
        return templates.TemplateResponse(request, "agents/_editor.html", context)
    return templates.TemplateResponse(request, "agents/reader.html", context)


class View(TypedDict):
    """The step and tab the page had open, to draw it again with them."""

    step: str
    tab: str


def _view(form: FormData) -> View:
    return {
        "step": str(form.get("view.step", ""))[:40],
        "tab": str(form.get("view.tab", ""))[:20],
    }


@router.get("")
async def home(_me: AdminDep) -> RedirectResponse:
    return RedirectResponse("/kb/agents/reader", 303)


@router.get("/reader", response_class=HTMLResponse)
async def reader_page(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    step: str = Query("", max_length=40),
    tab: str = Query("", max_length=20),
    space: str = Query("", max_length=64),
    document: str = Query("", max_length=64),
) -> HTMLResponse:
    """The reading agent: its steps on a canvas, the chosen one's settings, its versions, or a
    test reading."""
    test = await _testing(request, me, space, document) if tab == "test" else None
    return await _render(request, client, me, step=step, tab=tab, test=test)


@router.get("/reader/versions", response_class=HTMLResponse)
async def versions_pane(request: Request, _me: AdminDep, client: PipelineClientDep) -> HTMLResponse:
    """The Versions tab, asked for when it is first opened."""
    reader = await _get(client, "/agents/reader")
    if reader is None:
        raise _unavailable()
    context = {**(await _versions(client)), "reader": reader, "revision": reader["revision"]}
    return templates.TemplateResponse(request, "agents/_versions.html", context)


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


@router.get("/reader/test", response_class=HTMLResponse)
async def test_pane(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    space: str = Query("", max_length=64),
    document: str = Query("", max_length=64),
) -> HTMLResponse:
    """The Test tab: asked for when it is first opened, and again as a space or a document is
    chosen."""
    reader = await _get(client, "/agents/reader")
    context = {
        "test": await _testing(request, me, space, document),
        "reader": reader or {"dev": None},
    }
    return templates.TemplateResponse(request, "agents/_test.html", context)


@router.post("/reader/test", response_class=HTMLResponse)
async def start_test(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    space: str = Form(..., max_length=64),
    document: str = Form(..., max_length=64),
) -> HTMLResponse:
    """Have kb-api read the document with the dev version, saving nothing. It is billed. The
    Test tab is drawn again (the editor's unsaved changes stay in the page), or, asked without
    htmx, the whole page."""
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
    if request.headers.get("HX-Request") != "true":
        return await _render(request, client, me, tab="test", message=message, test=test)
    reader = await _get(client, "/agents/reader")
    context = {"test": test, "reader": reader or {"dev": None}, "message": message}
    return templates.TemplateResponse(request, "agents/_test.html", context)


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


# ---- the draft, as the form has it -----------------------------------------------------------


def _plain(text: Any) -> str:
    """A text with the line ends a browser sends (CRLF) made plain."""
    return str(text).replace("\r\n", "\n")


def _config(node_type: dict[str, Any], form: FormData, prefix: str) -> dict[str, Any]:
    """The settings the form sets here; the others (and blank ones) are left to inherit. A
    whole number is sent as one and a text with plain line ends, so that an unchanged form
    equals the stored draft."""
    config: dict[str, Any] = {}
    for name, prop in (node_type["config_schema"].get("properties") or {}).items():
        if form.get(f"{prefix}o_{name}") is None:
            continue
        kind, _limits = _kind(prop)
        if prop.get("x-widget") == "type_map":
            keys = [str(k).strip() for k in form.getlist(f"{prefix}k_{name}")]
            texts = [_plain(t).strip() for t in form.getlist(f"{prefix}t_{name}")]
            config[name] = {k: t for k, t in zip(keys, texts, strict=False) if k and t}
        elif kind == "boolean":
            config[name] = form.get(f"{prefix}v_{name}") is not None
        else:
            raw = _plain(form.get(f"{prefix}v_{name}", ""))
            if not raw.strip():
                continue
            number = (
                _int(raw.strip())
                if kind == "integer"
                else _float(raw.strip())
                if kind == "number"
                else None
            )
            if prop.get("x-widget") == "prompt":
                config[name] = raw
            elif number is not None:
                config[name] = number
            else:
                config[name] = raw.strip()  # not a number: kept, for its issue to say so
    return config


def _graph_from_form(
    draft: dict[str, Any], types: dict[str, dict[str, Any]], form: FormData
) -> dict[str, Any]:
    """The draft with each step the form carries (``<node>.present``) as the form has it, and
    the agent's name and description when it carries them; any other step as it is stored."""
    graph: dict[str, Any] = copy.deepcopy(draft)
    for node in graph["nodes"]:
        prefix = f"{node['id']}."
        node_type = types.get(node["type"])
        if node_type is None or form.get(f"{prefix}present") is None:
            continue
        node["config"] = _config(node_type, form, prefix)
        if node_type["toggleable"]:
            node["enabled"] = form.get(f"{prefix}enabled") is not None
    if form.get("meta.present") is not None:
        graph["meta"] = {
            "name": str(form.get("meta.name", "")).strip()[:100],
            "description": _plain(form.get("meta.description", "")).strip()[:1000],
        }
    return graph


async def _draft_and_form(
    client: httpx.AsyncClient, form: FormData
) -> tuple[dict[str, Any], dict[str, Any], dict[str, dict[str, Any]]]:
    """The stored draft, the draft as the form has it, and the steps' types."""
    registry = await _get(client, "/agents/registry")
    reader = await _get(client, "/agents/reader")
    if registry is None or reader is None:
        raise _unavailable()
    types = {nt["type"]: nt for nt in registry["node_types"]}
    return reader["draft"], _graph_from_form(reader["draft"], types, form), types


async def _saved_first(
    client: httpx.AsyncClient, form: FormData
) -> tuple[int | None, bool, tuple[str, list[dict[str, Any]]] | None]:
    """Save the form when it differs from the stored draft, as pacod-ap's Deploy and Publish
    do: the revision to act on, whether it was saved, and the refusal if it was not."""
    stored, graph, _types_of = await _draft_and_form(client, form)
    revision = _int(form.get("revision")) or 0
    if graph == stored:
        return revision, False, None
    r = await _send(client, "PUT", "/agents/reader/draft", {"graph": graph, "revision": revision})
    if r.status_code != 200:
        return None, False, _problem(r)
    return int(r.json()["revision"]), True, None


@router.post("/reader/save", response_class=HTMLResponse)
async def save(request: Request, me: AdminDep, client: PipelineClientDep) -> HTMLResponse:
    """Save the draft as the form has it, over the revision the page showed. A form that
    changes nothing saves nothing: the revision stays, so no one else's open page goes stale."""
    form = await request.form()
    stored, graph, _types_of = await _draft_and_form(client, form)
    if graph == stored:
        said = "Nothing to save: the draft is as it was."
        return await _render(request, client, me, message=("good", said), **_view(form))
    body = {"graph": graph, "revision": _int(form.get("revision")) or 0}
    r = await _send(client, "PUT", "/agents/reader/draft", body)
    if r.status_code == 200:
        errors = sum(1 for i in r.json().get("issues", []) if i.get("severity") == "error")
        said = "Draft saved." if not errors else "Saved, with errors to fix before it can go out."
        return await _render(request, client, me, message=("good", said), **_view(form))
    text, issues = _problem(r)
    return await _render(request, client, me, message=("bad", text), refused=issues, **_view(form))


@router.post("/reader/check", response_class=HTMLResponse)
async def check(request: Request, _me: AdminDep, client: PipelineClientDep) -> HTMLResponse:
    """What would be wrong with the draft as the form has it now, unsaved: the header's count,
    each card's, each step's and each setting's, each put in its place (out of band)."""
    form = await request.form()
    issues: list[dict[str, Any]] = []
    nodes: list[dict[str, Any]] = []
    fields: dict[str, list[str]] = {}
    try:
        _stored, graph, types = await _draft_and_form(client, form)
        nodes = [n for n in graph["nodes"] if n["type"] in types]
        fields = {
            n["id"]: list(types[n["type"]]["config_schema"].get("properties") or {}) for n in nodes
        }
        r = await _send(client, "POST", "/agents/reader/validate", {"graph": graph})
        if r.status_code == 200:
            issues = list(r.json().get("issues", []))
    except KbApiError:
        pass  # the pipeline away: saving will say so
    context = {
        "nodes": nodes,
        "fields": fields,
        "issues": issues,
        "errors": sum(1 for i in issues if i.get("severity") == "error"),
        "warnings": sum(1 for i in issues if i.get("severity") != "error"),
    }
    return templates.TemplateResponse(request, "agents/_check.html", context)


# ---- the assistant ---------------------------------------------------------------------------


async def _types(request: Request, me: Principal) -> list[dict[str, str]]:
    """The installation's types, for the assistant to write instructions under their keys and
    for the type map's key suggestions: none when kb-api cannot say (the assistant is then told
    no keys)."""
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
    """The assistant's texts for the step as the form has it: a suggestion, which Apply puts
    in the form; saved only with the form. It calls a model, which is billed."""
    form = await request.form()
    said = form.get(f"{node_id}.assist_instruction") or form.get("assist_instruction") or ""
    instruction = str(said).strip()
    field = str(form.get(f"{node_id}.assist_field") or "").strip() or None
    context: dict[str, Any] = {"suggestion": None, "error": None, "titles": {}, "widgets": {}}
    context["node_id"] = node_id
    try:
        _stored, graph, types = await _draft_and_form(client, form)
        node = next((n for n in graph["nodes"] if n["id"] == node_id), None)
        if node is not None and node["type"] in types:
            props = types[node["type"]]["config_schema"].get("properties") or {}
            for name, prop in props.items():
                context["titles"][name] = prop.get("title") or name
                context["widgets"][name] = prop.get("x-widget") or ""
        if node is None:
            context["error"] = "The draft has no such step."
        elif not instruction:
            context["error"] = "Say what the assistant should write."
        else:
            body: dict[str, Any] = {"graph": graph, "node_id": node_id}
            body.update(instruction=instruction[:2000], types=await _types(request, me))
            if field is not None:
                body["field"] = field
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
    me: Principal,
    r: httpx.Response,
    said: str,
    view: View,
) -> HTMLResponse:
    if r.status_code == 200:
        return await _render(request, client, me, message=("good", said), **view)
    text, issues = _problem(r)
    return await _render(request, client, me, message=("bad", text), refused=issues, **view)


async def _refused(
    request: Request,
    client: PipelineClientDep,
    me: Principal,
    refused: tuple[str, list[dict[str, Any]]],
    form: FormData,
) -> HTMLResponse:
    text, issues = refused
    return await _render(request, client, me, message=("bad", text), refused=issues, **_view(form))


@router.post("/reader/publish", response_class=HTMLResponse)
async def publish(request: Request, me: AdminDep, client: PipelineClientDep) -> HTMLResponse:
    """Publish the draft as the form has it (saved first when it differs): readings from now on
    run it."""
    form = await request.form()
    revision, saved, refused = await _saved_first(client, form)
    if refused is not None:
        return await _refused(request, client, me, refused, form)
    note = str(form.get("note", ""))[:500]
    r = await _send(client, "POST", "/agents/reader/publish", {"revision": revision, "note": note})
    number = r.json().get("published", {}).get("number") if r.status_code == 200 else None
    done = "Saved and published" if saved else "Published"
    said = f"{done} as v{number}: readings from now on run it."
    return await _done(request, client, me, r, said, _view(form))


@router.post("/reader/deploy-dev", response_class=HTMLResponse)
async def deploy_dev(request: Request, me: AdminDep, client: PipelineClientDep) -> HTMLResponse:
    """Make the draft as the form has it (saved first when it differs) the dev version, which
    test readings run."""
    form = await request.form()
    revision, saved, refused = await _saved_first(client, form)
    if refused is not None:
        return await _refused(request, client, me, refused, form)
    r = await _send(client, "POST", "/agents/reader/deploy-dev", {"revision": revision})
    number = r.json().get("dev", {}).get("number") if r.status_code == 200 else None
    said = f"{'Saved and deployed' if saved else 'Deployed'} to dev as v{number}."
    return await _done(request, client, me, r, said, _view(form))


@router.post("/reader/rollback", response_class=HTMLResponse)
async def rollback(
    request: Request, me: AdminDep, client: PipelineClientDep, version_id: int = Form(...)
) -> HTMLResponse:
    """Readings from now on run an earlier release."""
    r = await _send(client, "POST", "/agents/reader/rollback", {"version_id": version_id})
    number = r.json().get("published", {}).get("number") if r.status_code == 200 else None
    said = f"Rolled back: readings from now on run v{number}."
    return await _done(request, client, me, r, said, {"step": "", "tab": "versions"})


@router.post("/reader/load", response_class=HTMLResponse)
async def load_version(
    request: Request,
    me: AdminDep,
    client: PipelineClientDep,
    version_id: int = Form(...),
    revision: int = Form(...),
) -> HTMLResponse:
    """The draft becomes a copy of a version."""
    body = {"version_id": version_id, "revision": revision}
    r = await _send(client, "POST", "/agents/reader/draft/reset", body)
    said = "The draft is now a copy of that version."
    return await _done(request, client, me, r, said, {"step": "", "tab": "versions"})


@router.post("/reader/adopt", response_class=HTMLResponse)
async def readopt(
    request: Request, me: AdminDep, client: PipelineClientDep, revision: int = Form(...)
) -> HTMLResponse:
    """The draft sets nothing of its own again: every setting is inherited."""
    r = await _send(client, "POST", "/agents/reader/adopt", {"revision": revision})
    said = "The draft sets nothing of its own any more."
    return await _done(request, client, me, r, said, {"step": "", "tab": "agent"})
