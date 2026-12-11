"""``POST /mcp`` (kb_api/mcp.py): who may ask, and the protocol as pacod-gw speaks it."""

from __future__ import annotations

import base64
import json
import os
from pathlib import Path
from typing import Any

import httpx
import pytest

from kb_api import identity as identity_module
from kb_api import mcp, mcp_tools
from tests.levels_support import Agent, Levels, Person
from tests.web_support import wait_until

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

SNAPSHOT = Path(__file__).parent / "snapshots" / "agent_tools.json"
SECRET = "nightingale"
MODERN = "2026-07-28"
META = "io.modelcontextprotocol/protocolVersion"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def robot(levels: Levels, acme: str) -> Agent:
    return levels.agent(levels.at())


def _headers(method: str, name: str = "", **more: str) -> dict[str, str]:
    sent = {"MCP-Protocol-Version": MODERN, "Mcp-Method": method}
    return sent | ({"Mcp-Name": name} if name else {}) | more


def _modern(agent: Agent, method: str, params: Any = None, **more: str) -> httpx.Response:
    given = {**(params or {}), "_meta": {META: MODERN}}
    return agent.rpc(method, given, **_headers(method, given.get("name", ""), **more))


# ---- who may ask -------------------------------------------------------------------------------


def _ask(levels: Levels, authorization: str | None) -> httpx.Response:
    headers = {} if authorization is None else {"Authorization": authorization}
    body = {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}
    return levels.client.post("/mcp", json=body, headers=headers)


@pytest.mark.parametrize("sent", [None, "", "Basic eDp5", "Bearer", "Bearer ", "pidt_x"])
def test_without_a_token(levels: Levels, acme: str, sent: str | None) -> None:
    r = _ask(levels, sent)
    assert r.status_code == 401
    assert r.headers["www-authenticate"].startswith("Bearer")
    assert r.json()["error"]["message"]


def test_a_token_nobody_knows(levels: Levels, acme: str) -> None:
    assert _ask(levels, "Bearer pidt_unknown").status_code == 401


def test_a_persons_sign_in_is_no_agents_token(levels: Levels, acme: str) -> None:
    person = levels.person("ann", "kb.org_curator", *levels.at())
    levels.give(person.sub, "kb.agent", *levels.at())
    token = levels.fake.access_token(person.sub, person.sid)
    assert _ask(levels, f"Bearer {token}").status_code == 403
    # Nor is a token of a person's own.
    own = levels.fake.service_token(person.sub)
    assert _ask(levels, f"Bearer {own}").status_code == 401


def test_a_service_account_that_is_no_agent(levels: Levels, acme: str) -> None:
    levels.give("svc_other", "kb.org_member", *levels.at())
    token = levels.fake.service_token("svc_other")
    assert _ask(levels, f"Bearer {token}").status_code == 403


def test_a_revoked_token_is_refused_at_once(levels: Levels, robot: Agent) -> None:
    assert robot.rpc("tools/list").status_code == 200
    levels.heard(levels.fake.revoke_token(robot.token))
    assert robot.rpc("tools/list").status_code == 401


def test_a_disabled_account_is_refused_at_once(levels: Levels, robot: Agent) -> None:
    assert robot.rpc("tools/list").status_code == 200
    levels.heard(levels.fake.disable(robot.sub))
    assert robot.rpc("tools/list").status_code == 401


def test_a_token_is_asked_about_once_in_a_while(
    levels: Levels, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    for _ in range(3):
        assert robot.rpc("tools/list").status_code == 200
    assert levels.fake.calls["introspect"] == 1
    monkeypatch.setattr(identity_module, "_BELIEVED_SECS", 0.0)
    assert robot.rpc("tools/list").status_code == 200
    assert levels.fake.calls["introspect"] == 2


def test_so_is_one_that_is_not_valid(levels: Levels, robot: Agent) -> None:
    for _ in range(3):
        assert _ask(levels, "Bearer pidt_unknown").status_code == 401
    assert levels.fake.calls["introspect"] == 1


def test_not_all_tokens_are_remembered(
    levels: Levels, acme: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(identity_module, "_TOKENS_MAX", 3)
    for n in range(10):
        _ask(levels, f"Bearer pidt_{n}")
    assert len(levels.service.identity._tokens) <= 3
    assert not any("pidt_" in key for key in levels.service.identity._tokens)


def test_while_pacod_id_cannot_be_asked(
    levels: Levels, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    levels.fake.unreachable = True
    assert robot.rpc("tools/list").status_code == 503
    levels.fake.unreachable = False
    wait_until(lambda: robot.rpc("tools/list").status_code == 200)
    # Nor when who may do what is too old to decide on.
    cache = levels.service.identity.cache
    monkeypatch.setattr(type(cache), "feed_age", property(lambda _self: 1000.0))
    assert robot.rpc("tools/list").status_code == 503


def test_an_agents_token_opens_nothing_else(levels: Levels, acme: str, robot: Agent) -> None:
    for path in ("/v1/spaces", f"/v1/spaces/{acme}", f"/v1/spaces/{acme}/publications"):
        r = levels.client.get(path, headers={"Authorization": f"Bearer {robot.token}"})
        assert r.status_code == 401, (path, r.text)


# ---- as pacod-gw asks (2026-07-28) --------------------------------------------------------------


def test_discover(robot: Agent) -> None:
    r = _modern(robot, "server/discover")
    result = r.json()["result"]
    assert (r.status_code, r.json()["id"]) == (200, 7)
    assert result["supportedVersions"] == [MODERN]
    assert "tools" in result["capabilities"]
    assert result["resultType"] == "complete"
    assert result["_meta"]["io.modelcontextprotocol/serverInfo"]["name"] == "pacod-kb"


def test_the_tools(robot: Agent) -> None:
    tools = _modern(robot, "tools/list").json()["result"]["tools"]
    assert tools == mcp_tools.TOOLS
    assert [t["name"] for t in tools] == list(mcp_tools.GIVEN)


def test_calling_one(robot: Agent) -> None:
    r = _modern(robot, "tools/call", {"name": "catalogue", "arguments": {}})
    assert r.status_code == 200
    result = r.json()["result"]
    assert result["isError"] is False
    assert json.loads(result["content"][0]["text"])["publications"] == []
    encoded = "=?base64?" + base64.b64encode(b"catalogue").decode() + "?="
    r = _modern(robot, "tools/call", {"name": "catalogue"}, **{"Mcp-Name": encoded})
    assert r.status_code == 200


@pytest.mark.parametrize(
    ("headers", "code", "status"),
    [
        ({"MCP-Protocol-Version": "2025-11-25"}, None, 400),
        ({"MCP-Protocol-Version": "2030-01-01"}, mcp.HEADER_MISMATCH, 400),
        ({"Mcp-Method": "tools/list"}, mcp.HEADER_MISMATCH, 400),
        ({"Mcp-Name": "search"}, mcp.HEADER_MISMATCH, 400),
        ({"Mcp-Name": "=?base64?%%%?="}, mcp.HEADER_MISMATCH, 400),
    ],
)
def test_headers_that_do_not_fit(
    robot: Agent, headers: dict[str, str], code: int | None, status: int
) -> None:
    r = _modern(robot, "tools/call", {"name": "catalogue"}, **headers)
    assert r.status_code == status, r.text
    assert code is None or r.json()["error"]["code"] == code


def test_headers_that_are_missing(robot: Agent) -> None:
    params = {"name": "catalogue", "_meta": {META: MODERN}}
    complete = _headers("tools/call", "catalogue")
    for name in complete:
        sent = {k: v for k, v in complete.items() if k != name}
        r = robot.rpc("tools/call", params, **sent)
        assert (r.status_code, r.json()["error"]["code"]) == (400, mcp.HEADER_MISMATCH), name
    r = robot.rpc("tools/call", {"name": "catalogue"}, **complete)
    assert (r.status_code, r.json()["error"]["code"]) == (400, mcp.INVALID_PARAMS)


def test_a_version_it_does_not_speak(robot: Agent) -> None:
    later = "2031-01-01"
    headers = {**_headers("tools/list"), "MCP-Protocol-Version": later}
    r = robot.rpc("tools/list", {"_meta": {META: later}}, **headers)
    error = r.json()["error"]
    assert (r.status_code, error["code"]) == (400, mcp.UNSUPPORTED_VERSION)
    assert error["data"] == {"supported": [MODERN, "2025-11-25"], "requested": later}


# ---- as older clients ask ------------------------------------------------------------------------


def test_initialize(robot: Agent) -> None:
    for asked, answered in (("2025-06-18", "2025-06-18"), ("1999-01-01", "2025-11-25")):
        r = robot.rpc("initialize", {"protocolVersion": asked, "capabilities": {}})
        result = r.json()["result"]
        assert result["protocolVersion"] == answered
        assert result["serverInfo"]["name"] == "pacod-kb"
        assert "resultType" not in result
    assert robot.rpc("ping").json()["result"] == {}
    r = robot.rpc("tools/list", **{"MCP-Protocol-Version": "2025-11-25"})
    assert r.json()["result"] == {"tools": mcp_tools.TOOLS}


def test_a_notification_has_no_answer(levels: Levels, robot: Agent) -> None:
    r = levels.client.post(
        "/mcp",
        json={"jsonrpc": "2.0", "method": "notifications/initialized"},
        headers={"Authorization": f"Bearer {robot.token}"},
    )
    assert (r.status_code, r.content) == (202, b"")


def test_there_is_no_stream(levels: Levels, robot: Agent) -> None:
    for method in ("GET", "DELETE"):
        r = levels.client.request(method, "/mcp")
        assert (r.status_code, r.headers["allow"]) == (405, "POST")


def test_errors_of_the_protocol(levels: Levels, robot: Agent) -> None:
    r = robot.rpc("resources/list")
    assert (r.status_code, r.json()["error"]["code"]) == (200, mcp.METHOD_NOT_FOUND)
    assert _modern(robot, "resources/list").status_code == 404
    r = robot.rpc("tools/call", {"name": "drop"})
    assert (r.status_code, r.json()["error"]["code"]) == (200, mcp.INVALID_PARAMS)
    assert r.json()["id"] == 7
    for body, code in (
        (b"{", mcp.PARSE_ERROR),
        (b"[" * 100_000, mcp.PARSE_ERROR),
        (b"\xff\xfe", mcp.PARSE_ERROR),
        (b"[]", mcp.INVALID_REQUEST),
        (b'{"id":1,"method":"ping"}', mcp.INVALID_REQUEST),
        (b'{"jsonrpc":"2.0","id":1,"method":7}', mcp.INVALID_REQUEST),
    ):
        headers = {"Authorization": f"Bearer {robot.token}"}
        r = levels.client.post("/mcp", content=body, headers=headers)
        assert (r.status_code, r.json()["error"]["code"]) == (400, code), body[:20]


def test_a_request_that_is_too_large(levels: Levels, robot: Agent) -> None:
    r = robot.rpc("tools/call", {"name": "search", "arguments": {"query": "x" * 300_000}})
    assert r.status_code == 413


@pytest.mark.parametrize("given", [None, {}])
def test_arguments_may_be_left_out(robot: Agent, given: Any) -> None:
    r = robot.rpc("tools/call", {"name": "catalogue", "arguments": given})
    assert r.json()["result"]["isError"] is False


@pytest.mark.parametrize("given", [[], "x", 7, {"more": 1}])
def test_arguments_that_are_none(robot: Agent, given: Any) -> None:
    r = robot.rpc("tools/call", {"name": "catalogue", "arguments": given})
    assert r.status_code == 200
    assert r.json()["result"]["isError"] is True


def test_an_answer_that_is_too_large(robot: Agent, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(mcp, "RESULT_MAX", 10)
    assert "too much" in robot.told("catalogue")


def test_a_tool_that_breaks_says_nothing_of_why(
    robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def _broken(*_args: Any) -> Any:
        raise RuntimeError(SECRET)

    monkeypatch.setitem(mcp_tools._TOOLS, "catalogue", _broken)
    said = robot.told("catalogue")
    assert SECRET not in said
    assert "Try again" in said


def test_what_is_asked_and_answered_is_not_logged(
    levels: Levels, acme: str, robot: Agent, caplog: pytest.LogCaptureFixture
) -> None:
    curator = Person(levels, "usr_curator")
    levels.person("curator", "kb.org_curator", *levels.at())
    thing = curator.makes_type(acme, {"key": "city", "label": "City", "kind": "text"})
    curator.writes(acme, thing, "Ann", city="Graz")
    levels.settle()
    curator.publishes(acme)
    caplog.clear()
    robot.ask("search", query=f"{SECRET} Ann")
    robot.told("get", id=SECRET)
    told = [r for r in caplog.records if r.name == "kb_api.mcp"]
    assert [(r.tool, r.outcome, r.agent) for r in told] == [  # type: ignore[attr-defined]
        ("search", "ok", robot.sub), ("get", "refused", robot.sub),
    ]  # fmt: skip
    ours = [r for r in caplog.records if r.name.startswith("kb_api")]
    assert not any(SECRET in str(r.__dict__) or "Graz" in str(r.__dict__) for r in ours)


# ---- the definitions -----------------------------------------------------------------------


def test_the_definitions_have_not_changed(kb: Any) -> None:
    """An administrator must approve changed ones at the gateway before agents can go on using
    them: when this is meant, say so in CHANGELOG.md, and run with KB_UPDATE_TOOL_SNAPSHOTS=1."""
    now = {
        t["name"]: {"hash": mcp_tools.pinned_hash(t), "definition": t} for t in mcp_tools.TOOLS
    }
    if os.environ.get("KB_UPDATE_TOOL_SNAPSHOTS"):
        SNAPSHOT.write_text(json.dumps(now, indent=2, ensure_ascii=False) + "\n", "utf-8")
    assert now == json.loads(SNAPSHOT.read_text("utf-8"))


def test_the_definitions_say_what_the_tools_take(kb: Any) -> None:
    for tool in mcp_tools.TOOLS:
        schema, given = tool["inputSchema"], mcp_tools.GIVEN[tool["name"]]
        assert set(schema["properties"]) == set(given.model_fields)
        needed = {n for n, f in given.model_fields.items() if f.is_required()}
        assert set(schema.get("required", [])) == needed
        for name, field in given.model_fields.items():
            said = schema["properties"][name]
            if "default" in said:
                assert field.default == said["default"], (tool["name"], name)
        assert all(tool["annotations"][k] is v for k, v in (
            ("readOnlyHint", True), ("destructiveHint", False),
        ))  # fmt: skip


def test_the_limits_in_the_definitions_are_kept(levels: Levels, robot: Agent) -> None:
    for tool in mcp_tools.TOOLS:
        properties = tool["inputSchema"]["properties"]
        for name, said in properties.items():
            need = dict.fromkeys(tool["inputSchema"].get("required", []), "x")
            wrong: list[Any] = []
            if "maxLength" in said:
                wrong.append("x" * (said["maxLength"] + 1))
            if "maximum" in said:
                wrong.append(said["maximum"] + 1)
            if "minimum" in said:
                wrong.append(said["minimum"] - 1)
            if said["type"] == "string" and name in need:
                wrong.append("")
            if said["type"] == "integer":
                wrong.append("many")
            for value in wrong:
                assert name in robot.told(tool["name"], **{**need, name: value})
