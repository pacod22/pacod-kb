"""Runtime settings, LLM configuration, prompts, and the AI gateway's status."""

from __future__ import annotations

import logging
import time
import uuid
from typing import Any, Literal

from fastapi import (
    APIRouter,
    HTTPException,
    Request,
)
from pydantic import BaseModel, ConfigDict, Field, field_validator

import pipeline.api as core
from pipeline import gateway_config, tracing
from pipeline.agents import lock
from pipeline.api import (
    AuthDep,
    _collection_owner,
    _gateway_from_app,
    _job_busy,
    _ledger_factory_from_app,
    _mutation_lock,
    _runtime,
    _switch_active_project,
    request_actor,
)
from pipeline.gateway import Completion, Gateway, GatewayError, GatewayModel
from pipeline.levels import is_level
from pipeline.prompt_config import (
    list_prompt_state,
    set_prompt_text,
)
from pipeline.runtime_config import (
    MODEL_FIELDS,
    get_runtime_config,
    get_runtime_config_state,
    set_runtime_config,
    valid_model_name,
)
from pipeline.vectorstore import QdrantVectorStore

logger = logging.getLogger(__name__)

router: APIRouter = APIRouter()

# ---------------------------------------------------------------------------
# Runtime settings
# ---------------------------------------------------------------------------


class SettingsRequest(BaseModel):
    content_security_enabled: bool | None = None
    llm_converter_enabled: bool | None = None
    language_validation_enabled: bool | None = None
    active_collection: str | None = None
    active_project: str | None = None
    reranker_enabled: bool | None = None


class LlmConfigUpdate(BaseModel):
    """AI Management overrides; model names are the gateway's (provider/model, @template)."""

    converter_model: str | None = None
    converter_max_tokens: int | None = Field(default=None, ge=1, le=200_000)
    converter_temperature: float | None = Field(default=None, ge=0.0, le=2.0)
    converter_temperature_enabled: bool | None = None
    security_model: str | None = None
    extract_model: str | None = None
    extract_max_tokens: int | None = Field(default=None, ge=1000, le=200_000)
    assist_model: str | None = None

    @field_validator("converter_model", "security_model", "extract_model")
    @classmethod
    def _gateway_model(cls, v: str | None) -> str | None:
        return valid_model_name(v) if v is not None else None

    @field_validator("assist_model")
    @classmethod
    def _assist_model(cls, v: str | None) -> str | None:
        # Blank: the reading's model, and no longer one of its own.
        return v if v is None or not v.strip() else valid_model_name(v)


class PromptPatchRequest(BaseModel):
    value: str


class GatewayPingRequest(BaseModel):
    # "models": GET /v1/models (free; checks address and key). "completion": one
    # tiny real call through the converter model (or *model*).
    mode: Literal["models", "completion"] = "models"
    model: str | None = None

    @field_validator("model")
    @classmethod
    def _gateway_model(cls, v: str | None) -> str | None:
        return valid_model_name(v) if v else None


def _settings_view(request: Request) -> dict[str, Any]:
    holder = getattr(request.app.state, "reranker", None)
    return {
        **_runtime,
        "gateway_configured": _gateway_from_app(request).configured(),
        "reranker": holder.status() if holder is not None else {"state": "disabled"},
    }


@router.get("/settings")
def get_settings(request: Request, _auth: AuthDep) -> dict[str, Any]:
    return _settings_view(request)


@router.post("/settings")
def update_settings(request: Request, req: SettingsRequest, _auth: AuthDep) -> dict[str, Any]:
    if req.content_security_enabled is not None:
        _runtime["content_security_enabled"] = req.content_security_enabled
    if req.llm_converter_enabled is not None:
        _runtime["llm_converter_enabled"] = req.llm_converter_enabled
    if req.language_validation_enabled is not None:
        _runtime["language_validation_enabled"] = req.language_validation_enabled
    if req.reranker_enabled is not None:
        _runtime["reranker_enabled"] = req.reranker_enabled
        if req.reranker_enabled:
            core._ensure_reranker(request.app)  # loads in the background
    if req.active_collection is not None or req.active_project is not None:
        _switch_target(request, req.active_collection, req.active_project)
    return _settings_view(request)


def _switch_target(request: Request, collection: str | None, project: str | None) -> None:
    """Swap the active collection/project while nothing is queued or running.

    Holding the mutation lock means the dropzone watcher and job runners
    cannot be mid-write to the old collection while it is replaced.

    Selecting a project's collection selects that project, so searches and writes
    keep its vectors and keyword rows paired. A collection no project owns can be
    selected for vector-only search; writes are refused until a project is chosen.
    """
    if _job_busy() or not _mutation_lock.acquire(blocking=False):
        raise HTTPException(
            status_code=409, detail="a job is queued or running; cannot switch project/collection"
        )
    try:
        current: QdrantVectorStore = request.app.state.vector_store
        if is_level(collection) or is_level(project):
            # For kb-api too: what is active is where kb-ui's uploads and searches go.
            raise HTTPException(status_code=404, detail="Project or collection not found")
        if collection is not None:
            # Never auto-create: a typo would otherwise silently start a new,
            # empty collection and redirect all writes into it.
            if not current.client.collection_exists(collection):
                raise HTTPException(
                    status_code=404, detail=f"Collection '{collection}' does not exist"
                )
            owner = _collection_owner(request.app, collection)
            if owner is not None and project is None:
                _switch_active_project(owner, request.app)
            else:
                request.app.state.vector_store = core.QdrantVectorStore(
                    current.client, collection
                )
                _runtime["active_collection"] = collection
        if project is not None:
            from pipeline.projects import ProjectStore

            registry: ProjectStore = request.app.state.project_registry
            if registry.get(project) is None:
                raise HTTPException(status_code=404, detail=f"Project '{project}' not found")
            _switch_active_project(project, request.app)
    finally:
        _mutation_lock.release()


def _gateway_model_rows(gateway: Gateway) -> list[GatewayModel]:
    """The gateway's models, then its templates; empty when not set up or unreachable."""
    if not gateway.configured():
        return []
    try:
        return gateway.model_rows()
    except GatewayError as exc:
        logger.info("Gateway model list unavailable: %s", exc)
        return []


def _broker_listing(request: Request, rows: list[GatewayModel]) -> dict[str, Any] | None:
    """The broker's models for the picker; None with no broker, ``error`` when it fails."""
    from pipeline import broker, broker_config

    conn = broker_config.get_connection(
        request.app.state.config, _ledger_factory_from_app(request), core._PIPELINE_API_SECRET
    )
    if not conn.configured:
        return None
    try:
        transport = getattr(request.app.state, "broker_transport", None)
        return {**broker.catalogue(conn, rows, transport=transport), "error": None}
    except broker.BrokerUnavailableError as exc:
        return {"items": [], "error": str(exc)}


def _llm_state(
    factory: Any, rows: list[GatewayModel], broker_listing: dict[str, Any] | None = None
) -> dict[str, Any]:
    """The settings as readings and conversions run with them: a setting the reading agent's
    published version sets itself shows its value, and is named in ``managed``."""
    templates = {r.id: r.model for r in rows if r.kind == "template" and r.model}
    state = get_runtime_config_state(factory, [r.id for r in rows], templates, broker_listing)
    mine = lock.of_group(lock.owned(factory), "runtime")
    state["effective"] = lock.with_owned(state.get("effective") or {}, mine)
    state["managed"] = sorted(mine)
    for name in (v for k, v in mine.items() if k in MODEL_FIELDS):
        if name not in state["available_models"]:
            state["available_models"].append(name)
    return state


@router.get("/llm-config")
def get_llm_config(request: Request, _auth: AuthDep) -> dict[str, Any]:
    rows = _gateway_model_rows(_gateway_from_app(request))
    return _llm_state(_ledger_factory_from_app(request), rows, _broker_listing(request, rows))


@router.patch("/llm-config")
def patch_llm_config(
    request: Request,
    req: LlmConfigUpdate,
    _auth: AuthDep,
) -> dict[str, Any]:
    factory = _ledger_factory_from_app(request)
    updates = req.model_dump(exclude_unset=True)
    # What the reading agent's published version sets is changed in the agent editor alone.
    mine = lock.of_group(lock.owned(factory), "runtime")
    refused = lock.conflicts(updates, mine)
    if refused:
        raise HTTPException(status_code=409, detail=lock.message(refused))
    updates = lock.without_owned(updates, mine)
    rows = _gateway_model_rows(_gateway_from_app(request))
    if rows:
        # Only a changed name is checked: the form sends both names on every save, and the
        # one left alone (often the env default, e.g. an unused security model) may not be
        # one the key may call. With no list (gateway away) nothing is checked.
        offered = {r.id for r in rows}
        current = get_runtime_config(factory)
        for field in MODEL_FIELDS:
            name = updates.get(field)
            if name and name != current.get(field) and name not in offered:
                raise HTTPException(
                    status_code=422,
                    detail={
                        "code": "unknown_model",
                        "message": f"The AI gateway does not offer {name} to kb's key.",
                    },
                )
    set_runtime_config(factory, updates, updated_by=request_actor() or "api")
    return _llm_state(factory, rows, _broker_listing(request, rows))


def _prompt_state(factory: Any) -> dict[str, Any]:
    """The prompts as calls use them: one the reading agent's published version sets itself
    shows its text, ``managed``."""
    state = list_prompt_state(factory)
    mine = lock.of_group(lock.owned(factory), "prompt")
    for prompt in state["prompts"]:
        prompt["managed"] = prompt["id"] in mine
        if prompt["managed"]:
            prompt["value"] = mine[prompt["id"]]
    return state


@router.get("/llm-prompts")
def get_llm_prompts(request: Request, _auth: AuthDep) -> dict[str, Any]:
    return _prompt_state(_ledger_factory_from_app(request))


@router.patch("/llm-prompts/{prompt_id}")
def patch_llm_prompt(
    request: Request,
    prompt_id: str,
    req: PromptPatchRequest,
    _auth: AuthDep,
) -> dict[str, Any]:
    factory = _ledger_factory_from_app(request)
    mine = lock.of_group(lock.owned(factory), "prompt")
    if prompt_id in mine:
        if req.value != mine[prompt_id]:
            raise HTTPException(status_code=409, detail=lock.message([prompt_id]))
        return _prompt_state(factory)  # the text shown, sent back: no change
    try:
        set_prompt_text(factory, prompt_id, req.value, updated_by=request_actor() or "api")
        return _prompt_state(factory)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"unknown prompt: {prompt_id}") from None
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"failed to save prompt '{prompt_id}'") from exc


# ---------------------------------------------------------------------------
# The AI gateway (pacod-gw)
# ---------------------------------------------------------------------------


@router.get("/ai/gateway")
def gateway_status(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """Whether AI is set up, where the gateway is, and the models in use (no key)."""
    gateway = _gateway_from_app(request)
    factory = _ledger_factory_from_app(request)
    effective = lock.with_owned(
        get_runtime_config(factory), lock.of_group(lock.owned(factory), "runtime")
    )
    converter, security = str(effective["converter_model"]), str(effective["security_model"])
    extract = str(effective["extract_model"])

    converter_on = bool(_runtime.get("llm_converter_enabled", False))
    security_on = bool(request.app.state.config.content_security_llm_enabled)

    # The gateway's list, read once (cached a minute): None when it is not set up or the list
    # cannot be read, so a gateway that does not answer costs one wait, not one per model.
    rows: list[GatewayModel] | None = None
    if gateway.configured():
        try:
            rows = gateway.model_rows()
        except GatewayError:
            rows = None
    templates = {r.id: r.model for r in rows or [] if r.kind == "template" and r.model}

    def uses(name: str) -> str | None:
        # The model behind a template; None for a model, or a template the list does not name.
        return templates.get(name) if name.startswith("@") else None

    # The models in use (a role switched off is not) that the gateway in force does not offer:
    # another gateway may not. None when its list cannot be read.
    roles = ((converter, converter_on), (security, security_on), (extract, True))
    in_use = {name for name, on in roles if on and name}
    models_missing = sorted(in_use - {r.id for r in rows}) if rows is not None else None

    return {
        "configured": gateway.configured(),
        "url": gateway.origin,
        "models_missing": models_missing,
        "converter_model": converter,
        "converter_model_uses": uses(converter),
        "security_model": security,
        "security_model_uses": uses(security),
        "extract_model": extract,
        "extract_model_uses": uses(extract),
        "converter_enabled": converter_on,
        "security_llm_enabled": security_on,
    }


def _log_ping(
    factory: Any, model: str, done: Completion | None, error: GatewayError | None
) -> None:
    from pipeline.llm_management import log_ai_interaction

    log_ai_interaction(
        session_factory=factory,
        provider=model,
        model=(done.model_served if done else None) or model,
        purpose="gateway_ping",
        status="ok" if error is None else "error",
        user_id=request_actor(),
        request_system='Answer with a JSON object whose "reply" is the word pong.',
        request_user="ping",
        response_text=done.text if done else None,
        max_tokens=64,
        finish_reason=done.finish_reason if done else (error.code if error else None),
        input_tokens=done.usage.input_tokens if done else 0,
        output_tokens=done.usage.output_tokens if done else 0,
        cost_usd=done.usage.cost if done else None,
        currency=done.usage.currency if done else None,
        request_id=(done.request_id if done else None) or (error.request_id if error else None),
        model_served=done.model_served if done else None,
        duration_ms=done.duration_ms if done else 0,
        error=str(error) if error is not None else None,
    )


@router.post("/ai/gateway/ping")
def gateway_ping(request: Request, req: GatewayPingRequest, _auth: AuthDep) -> dict[str, Any]:
    """Test the connection: the model list, or one tiny completion (recorded as usage)."""
    gateway = _gateway_from_app(request)
    started = time.monotonic()
    try:
        if req.mode == "models":
            rows = gateway.model_rows()
            return {
                "ok": True,
                "mode": "models",
                "models": [r.id for r in rows if r.kind == "model"],
                "templates": [r.id for r in rows if r.kind == "template"],
                "latency_ms": int((time.monotonic() - started) * 1000),
            }
        factory = _ledger_factory_from_app(request)
        model = req.model or str(get_runtime_config(factory)["converter_model"])
        with tracing.run_scope(
            f"ping_{uuid.uuid4().hex[:20]}",
            "gateway_test",
            actor=request_actor(),
            title=model,
            session_factory=factory,
        ):
            try:
                done = gateway.ping(model)
            except GatewayError as exc:
                _log_ping(factory, model, None, exc)
                raise
            _log_ping(factory, model, done, None)
    except GatewayError as exc:
        return {
            "ok": False,
            "mode": req.mode,
            "error": str(exc),
            "code": exc.code,
            "request_id": exc.request_id,
            "latency_ms": int((time.monotonic() - started) * 1000),
        }
    from pipeline.llm_management import record_usage_event

    record_usage_event(
        session_factory=factory,
        user_id=None,
        session_id=None,
        turn_id=None,
        model=done.model_served or model,
        purpose="gateway_ping",
        input_tokens=done.usage.input_tokens,
        output_tokens=done.usage.output_tokens,
        cached_tokens=done.usage.cached_tokens,
        cost_usd=done.usage.cost,
        currency=done.usage.currency,
        request_id=done.request_id,
    )
    return {
        "ok": True,
        "mode": "completion",
        "model": model,
        "model_served": done.model_served,
        "request_id": done.request_id,
        "latency_ms": done.duration_ms,
        "cost": done.usage.cost,
        "currency": done.usage.currency,
        "reply": done.text[:200],
    }


# ---- the connection: the deployment's PACOD_GW_*, or another gateway set here ----------


class GatewayConfigUpdate(BaseModel):
    """A field left out is kept; ``null`` returns it to the deployment's value.

    ``api_key``: left out = kept; ``null`` = the deployment's pairing; text = the key for the
    resulting address. ``agent_id``: the same, and ``""`` = none for the resulting address.
    """

    model_config = ConfigDict(extra="forbid")

    url: str | None = None
    api_key: str | None = None
    agent_id: str | None = None
    idle_timeout_seconds: float | None = None


def _describe_gateway(request: Request) -> dict[str, Any]:
    config = request.app.state.config
    factory = _ledger_factory_from_app(request)
    conn = gateway_config.get_connection(config, factory, core._PIPELINE_API_SECRET)
    return gateway_config.describe(config, conn, core._PIPELINE_API_SECRET)


@router.get("/ai/gateway/config")
def get_gateway_config(request: Request, _auth: AuthDep) -> dict[str, Any]:
    """The gateway connection: values, where each comes from, the deployment's; no key."""
    return _describe_gateway(request)


@router.put("/ai/gateway/config")
def put_gateway_config(
    request: Request, req: GatewayConfigUpdate, _auth: AuthDep
) -> dict[str, Any]:
    fields = req.model_fields_set
    changes: dict[str, Any] = {
        name: getattr(req, name) for name in ("url", "idle_timeout_seconds") if name in fields
    }
    # Left out: kept (save's default). Both belong to the address they are given with.
    paired: dict[str, str | None] = {
        name: getattr(req, name) for name in ("api_key", "agent_id") if name in fields
    }
    try:
        gateway_config.save(
            request.app.state.config,
            _ledger_factory_from_app(request),
            core._PIPELINE_API_SECRET,
            changes,
            updated_by=request_actor() or "api",
            **paired,
        )
    except gateway_config.GatewayConfigError as exc:
        raise HTTPException(
            status_code=exc.status, detail={"code": exc.code, "message": exc.message}
        ) from None
    logger.info(
        "AI gateway connection changed",
        extra={"fields": sorted(fields), "actor": request_actor() or "api"},
    )
    return _describe_gateway(request)


@router.delete("/ai/gateway/config")
def reset_gateway_config(request: Request, _auth: AuthDep) -> dict[str, Any]:
    gateway_config.reset(_ledger_factory_from_app(request))
    logger.info("AI gateway connection reset", extra={"actor": request_actor() or "api"})
    return _describe_gateway(request)
