"""The agent editor's routes: the reading agent's draft, its versions and their deployments.

kb-ui's Agent editor calls them for kb's admins (ui/src/lib/server/agents.ts); kb-api has no use for
them. The store is pipeline/agents/store.py, which says what a draft, a version and a pointer
are; these routes add the gateway's model list, by which the models a step names are checked.
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from pipeline.agents import store
from pipeline.agents.compile import CompiledReading, CompileError, compile_graph
from pipeline.agents.effective import effective_values
from pipeline.agents.graph import parse_graph
from pipeline.agents.registry import registry_payload
from pipeline.agents.validate import validate_graph
from pipeline.api import AuthDep, _gateway_from_app, _ledger_factory_from_app, request_actor
from pipeline.api_routes.settings import _gateway_model_rows
from pipeline.prompt_config import list_prompt_state

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()


class _Body(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DraftSave(_Body):
    graph: dict[str, Any]
    revision: int = Field(ge=0)


class GraphCheck(_Body):
    graph: dict[str, Any]


class Freeze(_Body):
    revision: int | None = Field(default=None, ge=0)  # the draft's the admin saw


class Publish(Freeze):
    note: str | None = Field(default=None, max_length=500)


class TypeNote(_Body):
    """One of the installation's types, as kb-api has it: its key, its name and what it is."""

    key: str = Field(min_length=1, max_length=64)
    name: str = Field(default="", max_length=200)
    about: str = Field(default="", max_length=1000)


class Assist(_Body):
    graph: dict[str, Any]  # the draft as the editor's form has it
    node_id: str = Field(min_length=1, max_length=40)
    instruction: str = Field(min_length=1, max_length=2000)
    types: list[TypeNote] = Field(default_factory=list, max_length=200)  # kb-ui's, from kb-api
    field: str | None = Field(default=None, min_length=1, max_length=64)  # one text, or all


class VersionChoice(_Body):
    version_id: int


class DraftFrom(VersionChoice):
    revision: int | None = Field(default=None, ge=0)  # the draft's the admin saw


def _ledger(request: Request) -> Any:
    factory = _ledger_factory_from_app(request)
    if factory is None:
        raise HTTPException(status_code=503, detail="the agent editor needs the ledger")
    return factory


def _known_models(request: Request) -> list[str] | None:
    """The names the gateway offers kb's key; None when it cannot be asked (nothing checked)."""
    return [r.id for r in _gateway_model_rows(_gateway_from_app(request))] or None


def _refused(exc: store.AgentEditorError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.detail())


@router.get("/agents/registry")
def get_registry(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """The steps with their settings' schemas, the prompts they set (``value``: AI Management's
    text now, which a step that sets none inherits), and the gateway's models."""
    rows = _gateway_model_rows(_gateway_from_app(request))
    prompts = {
        p["id"]: {
            "label": p["label"],
            "description": p["description"],
            "default": p["default"],
            "value": p["value"],
        }
        for p in list_prompt_state(_ledger_factory_from_app(request))["prompts"]
    }
    return {
        **registry_payload(),
        "prompts": prompts,
        "models": [{"id": r.id, "kind": r.kind} for r in rows],
    }


@router.get("/agents/reader")
def get_reader(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """The draft, its revision and issues, and the published and dev versions."""
    try:
        return store.reader(_ledger(request), known_models=_known_models(request))
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.put("/agents/reader/draft")
def put_draft(given: DraftSave, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Save the draft over the revision it was based on (409 when it is not the latest), even
    with errors: they are answered with it."""
    try:
        return store.save_draft(
            _ledger(request),
            given.graph,
            given.revision,
            actor=request_actor(),
            known_models=_known_models(request),
        )
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.post("/agents/reader/validate")
def post_validate(given: GraphCheck, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """The issues of a graph, saved or not."""
    issues = validate_graph(given.graph, known_models=_known_models(request))
    return {"issues": [i.to_dict() for i in issues]}


def _version_by_number(factory: Any, number: int) -> int:
    for v in store.versions(factory):
        if v["number"] == number:
            return int(v["id"])
    raise HTTPException(
        status_code=404,
        detail={"code": "version_not_found", "message": f"There is no v{number}."},
    )


def _compiled(factory: Any, source: str) -> tuple[CompiledReading | None, dict[str, Any] | None]:
    """The version *source* names, and what the answer says of it."""
    if source == "base":
        return None, None
    if source == "draft":
        graph = store.reader(factory)["draft"]
        try:
            return compile_graph(parse_graph(graph)), None
        except (CompileError, ValueError):
            raise HTTPException(
                status_code=422,
                detail={"code": "invalid_draft", "message": "The draft has errors: fix them."},
            ) from None
    version_id: int | None = None
    if source.startswith("version:") and source[8:].isdigit():
        version_id = _version_by_number(factory, int(source[8:]))
    elif source not in ("prod", "dev"):
        raise HTTPException(status_code=422, detail="source: base, draft, prod, dev or version:N")
    compiled = store.load_compiled(
        factory, version_id, variant="dev" if source == "dev" else "prod"
    )
    if compiled is None:
        raise HTTPException(
            status_code=404, detail={"code": "no_version", "message": f"There is no {source}."}
        )
    return compiled, {"id": compiled.version_id, "number": compiled.number}


def _meta(factory: Any, version_id: int | None) -> dict[str, Any]:
    if version_id is None:
        return {}
    return dict(store.version(factory, version_id)["graph"].get("meta") or {})


def _metas(factory: Any, source: str) -> tuple[dict[str, Any], dict[str, Any]] | None:
    """The name and description *source* has, and the published version's; None for ``base``,
    which has none."""
    if source == "base":
        return None
    shown = store.reader(factory)
    published = shown["published"]["id"] if shown["published"] else None
    if source == "draft":
        mine = dict(shown["draft"].get("meta") or {})
    elif source == "dev":
        mine = _meta(factory, shown["dev"]["id"] if shown["dev"] else None)
    elif source.startswith("version:"):
        mine = _meta(factory, _version_by_number(factory, int(source[8:])))
    else:
        mine = _meta(factory, published)
    return mine, _meta(factory, published)


def _differences(
    values: dict[str, Any],
    on: frozenset[str],
    prod: dict[str, Any],
    prod_on: frozenset[str],
    metas: tuple[dict[str, Any], dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """What differs from the published version: a prompt only by name (its texts are long), and
    the name or description it is shown by."""
    out: list[dict[str, Any]] = []
    if metas is not None:
        mine, published = metas
        for key in ("name", "description"):
            if (mine.get(key) or "") != (published.get(key) or ""):
                out.append({"meta": key, "value": mine.get(key) or "", "prod": published.get(key)})
    for target in sorted(values):
        if values[target] == prod.get(target):
            continue
        if target.startswith("prompt."):
            out.append({"target": target, "text": True})
        else:
            out.append({"target": target, "value": values[target], "prod": prod.get(target)})
    for step in sorted(on ^ prod_on):
        out.append({"step": step, "on": step in on})
    return out


@router.post("/agents/reader/assist")
def post_assist(given: Assist, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Texts for a step, as the admin asks for them: suggested, not saved. A model is called
    (AI Management's ``assist_model``), and the run is in the log (``editor_assist``)."""
    from pipeline.agents import assistant, lock
    from pipeline.runtime_config import get_runtime_config

    factory = _ledger(request)
    runtime = get_runtime_config(factory)
    if not runtime.get("assist_model"):
        # None named: the reading's model, the published version's if it sets one.
        reading = lock.with_owned(runtime, lock.of_group(lock.owned(factory), "runtime"))
        runtime = {**runtime, "assist_model": reading.get("extract_model", "")}
    try:
        return assistant.suggest(
            graph=given.graph,
            node_id=given.node_id,
            instruction=given.instruction,
            types=[t.model_dump() for t in given.types],
            field=given.field,
            gateway=_gateway_from_app(request),
            session_factory=factory,
            runtime=runtime,
            timeout=request.app.state.config.llm_converter_timeout_secs,
            actor=request_actor(),
        )
    except assistant.AssistError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail()) from None


@router.get("/agents/reader/effective")
def get_effective(
    request: Request,
    _auth: AuthDep,
    source: str = Query("prod", max_length=40),
) -> dict[str, Any]:
    """Every setting as a reading by *source* runs with it (``base``: as a version that sets
    nothing does, i.e. what a blank setting inherits), and how that differs from the published
    version."""
    from pipeline.runtime_config import get_runtime_config

    factory = _ledger(request)
    runtime = get_runtime_config(factory)
    try:
        compiled, version = _compiled(factory, source)
        prod = store.load_compiled(factory) or CompiledReading()
    except store.AgentEditorError as exc:
        raise _refused(exc) from None
    except LookupError:
        raise HTTPException(status_code=404, detail="no such version") from None
    mine = compiled or CompiledReading()
    values = effective_values(compiled, session_factory=factory, runtime=runtime)
    prod_values = effective_values(prod, session_factory=factory, runtime=runtime)
    return {
        "source": source,
        "version": version,
        "values": values,
        "own": sorted(mine.values),
        "on": sorted(mine.on),
        "diff_vs_prod": _differences(
            values, mine.on, prod_values, prod.on, _metas(factory, source)
        ),
    }


@router.post("/agents/reader/deploy-dev")
def post_deploy_dev(given: Freeze, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Freeze the draft as the dev version, which test readings run."""
    try:
        return store.deploy_dev(
            _ledger(request),
            actor=request_actor(),
            known_models=_known_models(request),
            revision=given.revision,
        )
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.post("/agents/reader/publish")
def post_publish(given: Publish, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Freeze the draft as a release, which every reading from now on runs."""
    note = (given.note or "").strip() or None
    try:
        return store.publish(
            _ledger(request),
            note=note,
            actor=request_actor(),
            known_models=_known_models(request),
            revision=given.revision,
        )
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.post("/agents/reader/rollback")
def post_rollback(given: VersionChoice, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Point the published version back at an earlier release."""
    try:
        return store.rollback(_ledger(request), given.version_id, actor=request_actor())
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.post("/agents/reader/draft/reset")
def post_reset_draft(given: DraftFrom, request: Request, _auth: AuthDep) -> dict[str, Any]:
    """The draft becomes a copy of a version."""
    try:
        return store.reset_draft(
            _ledger(request), given.version_id, actor=request_actor(), revision=given.revision
        )
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.post("/agents/reader/adopt")
def post_adopt(request: Request, _auth: AuthDep, given: Freeze | None = None) -> dict[str, Any]:
    """The draft becomes the adopted one again: every setting inherited."""
    revision = given.revision if given is not None else None
    try:
        return store.readopt(_ledger(request), actor=request_actor(), revision=revision)
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.get("/agents/reader/versions")
def get_versions(request: Request, _auth: AuthDep) -> dict[str, Any]:
    try:
        return {"versions": store.versions(_ledger(request))}
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.get("/agents/reader/versions/{version_id}")
def get_version(version_id: int, request: Request, _auth: AuthDep) -> dict[str, Any]:
    try:
        return store.version(_ledger(request), version_id)
    except store.AgentEditorError as exc:
        raise _refused(exc) from None


@router.get("/agents/reader/deployments")
def get_deployments(
    request: Request, _auth: AuthDep, limit: int = Query(100, ge=1, le=500)
) -> dict[str, Any]:
    try:
        return {"deployments": store.deployments(_ledger(request), limit)}
    except store.AgentEditorError as exc:
        raise _refused(exc) from None
