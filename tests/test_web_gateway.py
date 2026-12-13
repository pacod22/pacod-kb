"""AI Management's gateway: admins only, the form as the pipeline's body, the key never shown."""

from __future__ import annotations

import json
import re
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from tests.fake_id import FakeId
from tests.web_support import login_as, web_client

_CONNECTION: dict[str, Any] = {
    "configured": True,
    "url": {"value": "http://gw-a.test", "source": "deployment", "default": "http://gw-a.test"},
    "api_key": {"configured": True, "source": "deployment", "last4": "aaaa",
                "deployment_configured": True, "unreadable": False},
    "agent_id": {"value": "agent-a", "source": "deployment", "default": "agent-a"},
    "idle_timeout_seconds": {"value": 120.0, "source": "deployment", "default": 120.0},
    "editable": True,
    "bounds": {"idle_timeout_seconds": {"min": 10.0, "max": 900.0}},
}  # fmt: skip

_STATUS: dict[str, Any] = {
    "configured": True,
    "url": "http://gw-a.test",
    "models_missing": ["@careful"],
    "converter_model": "@careful",
    "security_model": "anthropic/claude-haiku-4-5",
    "extract_model": "anthropic/claude-sonnet-5-5",
}

_UNCHANGED = {"url": "http://gw-a.test", "url_current": "http://gw-a.test",
              "agent_id": "agent-a", "agent_id_current": "agent-a",
              "idle_timeout_seconds": "120.0", "idle_timeout_current": "120.0"}  # fmt: skip


class _Pipeline:
    """The pipeline API as AI Management sees it; records the PUT bodies."""

    def __init__(self) -> None:
        self.puts: list[dict[str, Any]] = []
        self.deletes = 0
        self.put_answer: httpx.Response | None = None
        self.status_down = False

    def handle(self, request: httpx.Request) -> httpx.Response:
        path, method = request.url.path, request.method
        if path == "/ai/gateway":
            if self.status_down:  # the gateway set does not answer: the status times out
                raise httpx.ReadTimeout("no answer", request=request)
            return httpx.Response(200, json=_STATUS)
        if path == "/ai/gateway/config" and method == "GET":
            return httpx.Response(200, json=_CONNECTION)
        if path == "/ai/gateway/config" and method == "PUT":
            self.puts.append(json.loads(request.content))
            return self.put_answer or httpx.Response(200, json=_CONNECTION)
        if path == "/ai/gateway/config" and method == "DELETE":
            self.deletes += 1
            return httpx.Response(200, json=_CONNECTION)
        if path == "/llm-config":
            return httpx.Response(
                200,
                json={"effective": {}, "env_default": {}, "available_models": ["b/model-b"]},
            )
        return httpx.Response(200, json={})


@pytest.fixture()
def fake() -> FakeId:
    return FakeId()


@pytest.fixture()
def pipe() -> _Pipeline:
    return _Pipeline()


@pytest.fixture()
def client(fake: FakeId, pipe: _Pipeline) -> Iterator[TestClient]:
    with web_client(fake, httpx.MockTransport(pipe.handle)) as c:
        yield c


@pytest.mark.parametrize("role", ["viewer", "editor"])
@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("POST", "/kb/pipeline/ai/gateway/config"),
        ("POST", "/kb/pipeline/ai/gateway/config/reset"),
        ("GET", "/kb/pipeline/settings/llm-config"),
    ],
)
def test_the_gateway_routes_are_for_admins_only(
    client: TestClient, fake: FakeId, pipe: _Pipeline, role: str, method: str, path: str
) -> None:
    login_as(client, fake, role)
    resp = client.request(method, path, data=_UNCHANGED, follow_redirects=False)
    assert resp.status_code == 403, (method, path, resp.status_code)
    assert pipe.puts == [] and pipe.deletes == 0


def test_the_page_shows_the_gateway_in_force_and_never_its_key(
    client: TestClient, fake: FakeId
) -> None:
    login_as(client, fake, "admin")
    html = client.get("/kb/pipeline/ai-management").text
    assert "Change the gateway" in html
    assert "ending <code>aaaa</code>" in html
    key_input = re.search(r'<input type="password" name="api_key"[^>]*>', html)
    assert key_input is not None and "value=" not in key_input.group(0)
    # A model in use that this gateway does not offer is named.
    assert "This gateway does not offer <code>@careful</code>" in html
    # The Models panel reloads when the gateway changes.
    assert 'hx-trigger="gateway-changed from:body"' in html


@pytest.mark.parametrize(
    ("form", "body"),
    [
        (
            {"url": "http://gw-b.test", "key_action": "set", "api_key": "pgw_new_key_bbbb"},
            {"url": "http://gw-b.test", "api_key": "pgw_new_key_bbbb"},
        ),
        # An agent id left as it was is not carried to another address.
        (
            {"url": "http://gw-b.test", "key_action": "set", "api_key": "pgw_b", "agent_id": "b"},
            {"url": "http://gw-b.test", "api_key": "pgw_b", "agent_id": "b"},
        ),
        ({"url": ""}, {"url": ""}),
        ({"url_deployment": "1"}, {"url": None}),
        ({"agent_id": ""}, {"agent_id": ""}),
        ({"agent_id_deployment": "1"}, {"agent_id": None}),
        ({"idle_timeout_seconds": "300"}, {"idle_timeout_seconds": 300.0}),
        ({"idle_timeout_deployment": "1"}, {"idle_timeout_seconds": None}),
        ({"key_action": "deployment"}, {"api_key": None}),
    ],
)
def test_the_form_sends_only_what_changed(
    client: TestClient, fake: FakeId, pipe: _Pipeline, form: dict[str, str], body: dict[str, Any]
) -> None:
    login_as(client, fake, "admin")
    resp = client.post(
        "/kb/pipeline/ai/gateway/config", data={**_UNCHANGED, "key_action": "keep", **form}
    )
    assert resp.status_code == 200
    assert pipe.puts == [body]
    assert "Saved." in resp.text
    assert resp.headers.get("hx-trigger") == "gateway-changed"
    assert "pgw_new_key_bbbb" not in resp.text


@pytest.mark.parametrize(
    ("form", "message"),
    [
        ({"key_action": "keep"}, "Nothing changed."),
        # The same values, written differently, are no change either.
        ({"idle_timeout_seconds": "120", "url": "http://gw-a.test/"}, "Nothing changed."),
        ({"key_action": "set", "api_key": "  "}, "Enter the key"),
        ({"idle_timeout_seconds": "soon"}, "number of seconds"),
    ],
)
def test_an_incomplete_form_sends_nothing(
    client: TestClient, fake: FakeId, pipe: _Pipeline, form: dict[str, str], message: str
) -> None:
    login_as(client, fake, "admin")
    resp = client.post("/kb/pipeline/ai/gateway/config", data={**_UNCHANGED, **form})
    assert message in resp.text
    assert pipe.puts == []
    assert "hx-trigger" not in resp.headers


def test_the_pipelines_refusal_is_shown(client: TestClient, fake: FakeId, pipe: _Pipeline) -> None:
    login_as(client, fake, "admin")
    refusal = {"code": "key_required", "message": "This gateway needs its own key."}
    pipe.put_answer = httpx.Response(422, json={"detail": refusal})
    resp = client.post(
        "/kb/pipeline/ai/gateway/config",
        data={**_UNCHANGED, "url": "http://gw-c.test", "key_action": "keep"},
    )
    assert "This gateway needs its own key." in resp.text
    assert "hx-trigger" not in resp.headers


def test_reset_returns_to_the_deployment_and_reloads_the_models(
    client: TestClient, fake: FakeId, pipe: _Pipeline
) -> None:
    login_as(client, fake, "admin")
    resp = client.post("/kb/pipeline/ai/gateway/config/reset")
    assert resp.status_code == 200 and pipe.deletes == 1
    assert resp.headers.get("hx-trigger") == "gateway-changed"
    models = client.get("/kb/pipeline/settings/llm-config")
    assert models.status_code == 200 and "b/model-b" in models.text


def test_a_gateway_that_does_not_answer_leaves_the_form_and_its_reset(
    client: TestClient, fake: FakeId, pipe: _Pipeline
) -> None:
    # An address that hangs costs the status its facts, never the way back.
    login_as(client, fake, "admin")
    pipe.status_down = True
    html = client.get("/kb/pipeline/ai-management").text
    assert "not set up" in html
    assert "Change the gateway" in html and "Reset to the deployment" in html
    resp = client.post("/kb/pipeline/ai/gateway/config/reset")
    assert pipe.deletes == 1
    assert "Saved." in resp.text and "Reset to the deployment" in resp.text
