"""kb's AI gateway: the deployment's or another set in AI Management; a key keeps to its address."""

from __future__ import annotations

import dataclasses
import json
from collections.abc import Iterator
from contextlib import asynccontextmanager
from dataclasses import replace
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from pipeline import content_security, gateway, gateway_config, runtime_config, settings_store
from pipeline.db_models import AppSetting
from pipeline.document_store import _session_scope
from pipeline.gateway_config import CONSOLE, DEPLOYMENT, KEYS, NONE, GatewayConfigError
from pipeline.ledger import ledger_session_factory

SECRET = "pipeline-api-secret-for-tests"
DEPLOYED = "http://gw-a.test"
KEY_A = "pgw_deployment_key_aaaa"
OTHER = "http://gw-b.test:9090"
KEY_B = "pgw_other_key_bbbb"


@pytest.fixture(autouse=True)
def _fresh(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    gateway_config.invalidate()
    runtime_config._CACHE.clear()
    monkeypatch.setattr(gateway, "_gateways", {})
    yield
    gateway_config.configure(None, "")
    runtime_config._CACHE.clear()


@pytest.fixture()
def cfg(config: Any) -> Any:
    return replace(
        config,
        gateway_url=DEPLOYED,
        gateway_api_key=KEY_A,
        gateway_agent_id="agent-a",
        gateway_idle_timeout_secs=120.0,
    )


@pytest.fixture()
def factory(config: Any) -> Any:
    return ledger_session_factory(config)


def _rows(factory: Any) -> dict[str, str]:
    with _session_scope(factory) as s:
        rows = s.execute(select(AppSetting).where(AppSetting.key.in_(KEYS))).scalars().all()
        return {r.key: r.value for r in rows}


def _conn(cfg: Any, factory: Any, secret: str = SECRET) -> gateway_config.GatewayConnection:
    return gateway_config.get_connection(cfg, factory, secret)


def _save(cfg: Any, factory: Any, changes: dict[str, Any], **kw: Any) -> Any:
    return gateway_config.save(cfg, factory, SECRET, changes, **kw)


def test_the_deployment_is_in_force_until_an_admin_sets_something(cfg: Any, factory: Any) -> None:
    conn = _conn(cfg, factory)
    assert (conn.url, conn.api_key, conn.agent_id, conn.idle_timeout) == (
        DEPLOYED,
        KEY_A,
        "agent-a",
        120.0,
    )
    assert set(conn.sources.values()) == {DEPLOYMENT}
    assert conn.configured
    assert KEY_A not in repr(conn)


def test_another_gateway_gets_its_own_key_stored_encrypted(cfg: Any, factory: Any) -> None:
    conn = _save(cfg, factory, {"url": OTHER + "/"}, api_key=f"  {KEY_B} ")
    assert (conn.url, conn.api_key) == (OTHER, KEY_B)
    assert conn.sources["url"] == conn.sources["api_key"] == CONSOLE
    # The deployment's agent id belongs to the deployment's gateway: none goes to this one.
    assert (conn.agent_id, conn.sources["agent_id"]) == ("", NONE)
    rows = _rows(factory)
    assert rows[gateway_config.API_KEY_URL_KEY] == OTHER
    assert KEY_B not in json.dumps(rows)
    # A ciphertext read as the broker's token is no token: each has its own key.
    stored = rows[gateway_config.API_KEY_KEY]
    assert settings_store.decrypt(SECRET, b"pacod-kb broker token v1", stored) is None
    assert _conn(cfg, factory) == conn


def test_another_address_without_its_key_is_refused_and_nothing_is_written(
    cfg: Any, factory: Any
) -> None:
    with pytest.raises(GatewayConfigError) as refused:
        _save(cfg, factory, {"url": OTHER})
    assert refused.value.code == "key_required"
    assert _rows(factory) == {}
    # Back at the deployment's address, the deployment's key goes again.
    conn = _save(cfg, factory, {"url": DEPLOYED})
    assert (conn.api_key, conn.sources["api_key"]) == (KEY_A, DEPLOYMENT)


def test_a_saved_key_stays_with_its_address(cfg: Any, factory: Any) -> None:
    _save(cfg, factory, {"url": OTHER}, api_key=KEY_B)
    with pytest.raises(GatewayConfigError) as refused:
        _save(cfg, factory, {"url": "http://gw-c.test"})
    assert refused.value.code == "key_required"
    # Dropping the saved key at an address only it served would leave no key either.
    with pytest.raises(GatewayConfigError):
        _save(cfg, factory, {}, api_key=None)
    assert _conn(cfg, factory).api_key == KEY_B


def test_an_agent_id_belongs_to_its_address_and_blank_is_none(cfg: Any, factory: Any) -> None:
    conn = _save(cfg, factory, {"url": OTHER}, api_key=KEY_B, agent_id="agent-b")
    assert (conn.agent_id, conn.sources["agent_id"]) == ("agent-b", CONSOLE)
    conn = _save(cfg, factory, {}, agent_id="")
    assert (conn.agent_id, conn.sources["agent_id"]) == ("", CONSOLE)
    conn = _save(cfg, factory, {"url": None})  # the deployment's address and its pairing
    assert (conn.url, conn.api_key, conn.agent_id) == (DEPLOYED, KEY_A, "agent-a")
    with pytest.raises(GatewayConfigError) as refused:
        _save(cfg, factory, {}, agent_id="agent b")
    assert refused.value.code == "invalid_agent_id"


@pytest.mark.parametrize(
    ("changes", "kw", "code"),
    [
        ({"url": "ftp://gw.test"}, {"api_key": KEY_B}, "invalid_url"),
        ({"url": "http://user:pw@gw.test"}, {"api_key": KEY_B}, "invalid_url"),
        ({"url": "http://gw.test/?a=1"}, {"api_key": KEY_B}, "invalid_url"),
        ({"idle_timeout_seconds": 5}, {}, "invalid_timeout"),
        ({"idle_timeout_seconds": 901}, {}, "invalid_timeout"),
        ({"idle_timeout_seconds": True}, {}, "invalid_timeout"),
        ({}, {"api_key": "two words"}, "invalid_key"),
        ({}, {"api_key": "   "}, "invalid_key"),
    ],
)
def test_bad_values_are_refused_before_anything_is_written(
    cfg: Any, factory: Any, changes: dict[str, Any], kw: dict[str, Any], code: str
) -> None:
    with pytest.raises(GatewayConfigError) as refused:
        _save(cfg, factory, changes, **kw)
    assert refused.value.code == code
    assert _rows(factory) == {}


def test_without_the_secret_no_key_is_stored(cfg: Any, factory: Any) -> None:
    with pytest.raises(GatewayConfigError) as refused:
        gateway_config.save(cfg, factory, "", {"url": OTHER}, api_key=KEY_B)
    assert (refused.value.code, refused.value.status) == ("secrets_disabled", 503)
    assert gateway_config.describe(cfg, _conn(cfg, factory, ""), "")["editable"] is False


def test_a_blank_address_turns_ai_off_without_asking_for_a_key(cfg: Any, factory: Any) -> None:
    conn = _save(cfg, factory, {"url": ""})
    assert (conn.url, conn.api_key, conn.configured) == ("", "", False)


def test_a_key_saved_under_another_secret_is_sent_nowhere(cfg: Any, factory: Any) -> None:
    _save(cfg, factory, {"url": OTHER}, api_key=KEY_B)
    conn = _conn(cfg, factory, "a-new-secret")
    assert (conn.url, conn.api_key, conn.key_unreadable, conn.configured) == (
        OTHER,
        "",
        True,
        False,
    )
    assert gateway_config.describe(cfg, conn, "a-new-secret")["api_key"]["unreadable"] is True
    # Other settings may still change; the key is asked for again.
    conn = gateway_config.save(
        cfg, factory, "a-new-secret", {"idle_timeout_seconds": 60}, updated_by="t"
    )
    assert conn.idle_timeout == 60.0
    conn = gateway_config.save(cfg, factory, "a-new-secret", {}, api_key=KEY_B)
    assert (conn.api_key, conn.key_unreadable) == (KEY_B, False)


def test_reset_returns_to_the_deployment(cfg: Any, factory: Any) -> None:
    _save(cfg, factory, {"url": OTHER, "idle_timeout_seconds": 30}, api_key=KEY_B)
    gateway_config.reset(factory)
    assert _rows(factory) == {}
    conn = _conn(cfg, factory)
    assert (conn.url, conn.api_key, conn.idle_timeout) == (DEPLOYED, KEY_A, 120.0)


def test_describe_never_holds_the_key(cfg: Any, factory: Any) -> None:
    _save(cfg, factory, {"url": OTHER}, api_key=KEY_B)
    described = gateway_config.describe(cfg, _conn(cfg, factory), SECRET)
    assert KEY_B not in json.dumps(described) and KEY_A not in json.dumps(described)
    assert described["api_key"] == {
        "configured": True,
        "source": CONSOLE,
        "last4": "bbbb",
        "deployment_configured": True,
        "unreadable": False,
    }
    assert described["url"] == {"value": OTHER, "source": CONSOLE, "default": DEPLOYED}


# ---- every call follows the gateway in force -------------------------------------------


def test_the_security_screen_calls_the_gateway_set_in_ai_management(
    cfg: Any, factory: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Code that calls get_gateway(config) itself (conversion, the security screen) gets the
    # gateway in force, with its own key and agent: the one the lifespan bound reads it.
    seen: list[httpx.Request] = []

    def handler(req: httpx.Request) -> httpx.Response:
        seen.append(req)
        return httpx.Response(
            200,
            json={
                "id": "c1",
                "model": "anthropic/claude-haiku-4-5",
                "choices": [
                    {
                        "index": 0,
                        "message": {
                            "role": "assistant",
                            "content": '{"verdict": "clean", "confidence": 0.1}',
                        },
                        "finish_reason": "stop",
                    }
                ],
                "usage": {"prompt_tokens": 3, "completion_tokens": 2},
            },
        )

    real = httpx.Client
    monkeypatch.setattr(
        gateway.httpx,
        "Client",
        lambda **kw: real(**{**kw, "transport": httpx.MockTransport(handler)}),
    )
    gateway_config.configure(factory, SECRET)
    screened = dataclasses.replace(cfg, content_security_llm_enabled=True)
    body = "A short note about excise duty rates and their thresholds in Bulgaria."

    content_security.scan_content(body, "Doc", screened)
    assert str(seen[-1].url) == f"{DEPLOYED}/v1/chat/completions"
    assert seen[-1].headers["authorization"] == f"Bearer {KEY_A}"

    _save(cfg, factory, {"url": OTHER}, api_key=KEY_B, agent_id="agent-b")
    before = gateway.get_gateway(cfg)
    content_security.scan_content(body, "Doc", screened)
    assert str(seen[-1].url) == f"{OTHER}/v1/chat/completions"
    assert seen[-1].headers["authorization"] == f"Bearer {KEY_B}"
    assert seen[-1].headers["x-gw-agent-id"] == "agent-b"
    assert gateway.get_gateway(cfg) is before  # one client per connection

    gateway_config.reset(factory)
    content_security.scan_content(body, "Doc", screened)
    assert str(seen[-1].url) == f"{DEPLOYED}/v1/chat/completions"
    assert seen[-1].headers["x-gw-agent-id"] == "agent-a"


# ---- the routes ------------------------------------------------------------------------


@pytest.fixture()
def api_client(cfg: Any, factory: Any, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    from pipeline import api

    @asynccontextmanager
    async def _noop(_: Any) -> Any:
        yield

    monkeypatch.setattr(api, "_PIPELINE_API_SECRET", SECRET)
    monkeypatch.setattr(api.app.router, "lifespan_context", _noop)
    state = api.app.state
    saved = {k: getattr(state, k, None) for k in ("config", "ledger_factory", "gateway")}
    state.config = cfg
    state.ledger_factory = factory
    if hasattr(state, "gateway"):
        del state.gateway  # the gateway in force, not a test's
    try:
        with TestClient(api.app, headers={"X-API-Key": SECRET}) as c:
            yield c
    finally:
        for key, value in saved.items():
            if value is None:
                if hasattr(state, key):
                    delattr(state, key)
            else:
                setattr(state, key, value)


def test_the_routes_change_the_gateway_and_never_answer_its_key(api_client: TestClient) -> None:
    described = api_client.get("/ai/gateway/config").json()
    assert described["url"] == {"value": DEPLOYED, "source": "deployment", "default": DEPLOYED}

    resp = api_client.put("/ai/gateway/config", json={"url": OTHER})
    assert resp.status_code == 422
    assert resp.json()["detail"]["code"] == "key_required"

    resp = api_client.put(
        "/ai/gateway/config", json={"url": OTHER, "api_key": KEY_B, "agent_id": ""}
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["url"]["source"] == "console"
    assert resp.json()["idle_timeout_seconds"]["source"] == "deployment"  # omitted: kept
    assert KEY_B not in resp.text
    status = api_client.get("/ai/gateway").json()
    assert status["url"] == OTHER  # the status follows the gateway in force

    resp = api_client.put("/ai/gateway/config", json={"idle_timeout_seconds": 300})
    assert resp.json()["url"]["value"] == OTHER  # omitted again: kept
    assert api_client.put("/ai/gateway/config", json={"surprise": 1}).status_code == 422

    resp = api_client.delete("/ai/gateway/config")
    assert resp.json()["url"]["source"] == "deployment"
    assert KEY_A not in resp.text
    assert api_client.get("/ai/gateway").json()["url"] == DEPLOYED


def test_the_status_names_the_models_in_use_another_gateway_does_not_offer(
    api_client: TestClient, cfg: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline import api
    from pipeline.gateway import Gateway

    lists: list[str] = []

    def listing(req: httpx.Request) -> httpx.Response:
        lists.append(req.url.path)
        return httpx.Response(200, json={"data": [{"id": "anthropic/claude-sonnet-5-5"}]})

    api.app.state.gateway = Gateway(OTHER, KEY_B, transport=httpx.MockTransport(listing))
    monkeypatch.setitem(api._runtime, "llm_converter_enabled", True)
    api.app.state.config = replace(cfg, content_security_llm_enabled=False)
    status = api_client.get("/ai/gateway").json()
    # The security screen is switched off: its model is not missed.
    expected = {status["converter_model"], status["extract_model"]}
    assert status["models_missing"] == sorted(expected - {"anthropic/claude-sonnet-5-5"})
    assert lists == ["/v1/models"]


def test_a_gateway_that_does_not_answer_costs_the_status_one_wait(
    api_client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline import api
    from pipeline.gateway import Gateway

    tries: list[str] = []

    def down(req: httpx.Request) -> httpx.Response:
        tries.append(req.url.path)
        raise httpx.ConnectTimeout("no answer", request=req)

    api.app.state.gateway = Gateway(OTHER, KEY_B, transport=httpx.MockTransport(down))
    # Templates in use would each have asked for the list again.
    runtime_config.set_runtime_config(
        api.app.state.ledger_factory, {"converter_model": "@careful", "extract_model": "@thorough"}
    )
    status = api_client.get("/ai/gateway").json()
    assert status["models_missing"] is None
    assert status["converter_model_uses"] is None
    assert tries == ["/v1/models"]
    # The connection is a ledger read: it answers whatever the gateway does.
    assert api_client.get("/ai/gateway/config").json()["url"]["value"] == DEPLOYED
