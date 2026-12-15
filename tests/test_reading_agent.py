"""The reading agent (pipeline/agents): advanced reading's capabilities and policies as a draft
and versions, what a turn runs with, the fixed reader's versions retired, the AI Management
settings a published version takes over, and kb-api's readings, which keep to the version their
first turn was given."""

from __future__ import annotations

import json
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from kb_api.db import Extraction
from pipeline import api
from pipeline.agents import store
from pipeline.agents.compile import compile_graph
from pipeline.agents.effective import (
    FIND_LIMIT,
    HEAD_CHARS,
    READ_MAX_CHARS,
    REVIEW_MANY,
    base_sources,
    resolve,
)
from pipeline.agents.graph import parse_graph
from pipeline.agents.registry import (
    NODE_TYPES,
    SLOTS,
    TARGET_GROUPS,
    TEMPLATE,
    TOOLS_OF,
    adopted_graph,
)
from pipeline.agents.store import AgentEditorError, RetiredVersionError
from pipeline.agents.validate import validate_graph
from tests import test_kb_api_extracting as readings
from tests import test_reading_turn as turns
from tests.fake_id import FakeId
from tests.levels_support import Levels, Person
from tests.pipeline_support import Kb
from tests.reading_support import FakeGateway, answer, call, turn
from tests.test_kb_api_extracting import FINISH, JANE, TENDER, _model, _read, _report
from tests.web_support import login_as, web_client

# kb-api's fixtures: an organisation, its curator, a workspace, people and tenders.
acme, curator, sales, kinds = readings.acme, readings.curator, readings.sales, readings.kinds

SONNET = "anthropic/claude-sonnet-5-5"
RUNTIME = {"extract_model": SONNET, "extract_max_tokens": 9000}
EVERY_TOOL = {name for names in TOOLS_OF.values() for name in names}

# A version of the fixed reader, as it was stored.
FIXED = {
    "schema_version": 1,
    "template": "entry_reading_v1",
    "meta": {"name": "Reader", "description": "Reads a document in rounds."},
    "nodes": [
        {"id": "draft", "type": "generate.draft", "enabled": True, "config": {"model": "b/x"}},
        {"id": "loop", "type": "loop.rounds", "enabled": True, "config": {"max_rounds": 2}},
    ],
}


def _factory(tmp_path: Any) -> Any:
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    from pipeline.db_models import Base

    engine = create_engine(f"sqlite:///{tmp_path}/ledger.db")
    Base.metadata.create_all(engine)
    return sessionmaker(engine)


@pytest.fixture()
def ledger(tmp_path: Any) -> Any:
    """A ledger of its own, the reader adopted."""
    factory = _factory(tmp_path)
    assert store.ensure_reader(factory) is True
    return factory


def _graph(**steps: dict[str, Any]) -> dict[str, Any]:
    """The adopted graph with *steps* (node id → ``config`` items, ``enabled``) changed."""
    graph = adopted_graph()
    for node in graph["nodes"]:
        change = dict(steps.get(node["id"], {}))
        if "enabled" in change:
            node["enabled"] = change.pop("enabled")
        node["config"].update(change)
    return graph


def _node(graph: dict[str, Any], node_id: str) -> dict[str, Any]:
    found: dict[str, Any] = next(n for n in graph["nodes"] if n["id"] == node_id)
    return found


def _publish(ledger: Any, note: str = "", **steps: dict[str, Any]) -> dict[str, Any]:
    revision = store.reader(ledger)["revision"]
    store.save_draft(ledger, _graph(**steps), revision, actor="usr_admin")
    return store.publish(ledger, note=note, actor="usr_admin")["published"]


def _refused(code: str, status: int) -> Any:
    def check(exc: AgentEditorError) -> None:
        assert (exc.code, exc.status) == (code, status), exc.detail()

    return check


def _fixed_version(ledger: Any, number: int, kind: str = "release") -> int:
    """A version of the fixed reader in *ledger*, as one was stored before the agent."""
    from pipeline.db_models import AgentVersion

    with ledger() as s, s.begin():
        v = AgentVersion(
            agent_id="reader",
            number=number,
            kind=kind,
            graph=json.dumps(FIXED),
            revision=1,
            created_at="2026-01-01T00:00:00+00:00",
        )
        s.add(v)
        s.flush()
        return int(v.id)


# ---- the capabilities ------------------------------------------------------------------------


def test_every_setting_of_a_capability_stands_for_one_there_is() -> None:
    from pipeline.prompt_config import _PROMPTS_BY_ID
    from pipeline.runtime_config import _FIELDS

    base = base_sources(None, None)
    for nt in NODE_TYPES.values():
        for target in nt.field_targets().values():
            group, name = target.split(".", 1)
            assert group in TARGET_GROUPS, target
            assert target in base, target
            if group == "runtime":
                assert name in _FIELDS, target
            if group == "prompt":
                assert name in _PROMPTS_BY_ID, target
    assert [s.type for s in SLOTS] == list(NODE_TYPES)
    assert set(TOOLS_OF) <= set(NODE_TYPES)


# ---- adopting --------------------------------------------------------------------------------


def test_the_reader_is_adopted_once_with_every_capability_and_nothing_of_its_own(
    ledger: Any,
) -> None:
    from pipeline.prompt_config import get_prompt_text, set_prompt_text

    assert store.ensure_reader(ledger) is False
    told = store.reader(ledger)
    assert told["revision"] == 1 and told["issues"] == [] and told["dev"] is None
    assert told["template"] == TEMPLATE
    assert (told["published"]["number"], told["published"]["kind"]) == (1, "release")
    assert told["published"]["note"] == "Adopted: the reader as an agent"
    assert told["published"]["retired"] is False
    assert told["draft"] == adopted_graph()
    assert [d["action"] for d in store.deployments(ledger)] == ["adopt"]

    compiled = store.load_compiled(ledger)
    assert compiled is not None and dict(compiled.values) == {}
    assert compiled.on == {s.type for s in SLOTS}
    # Every setting inherited: AI Management's, the environment's, the code's.
    set_prompt_text(ledger, "reader_agent_system", "Read it my way.")
    reading = resolve(compiled, session_factory=ledger, runtime=RUNTIME)
    assert (reading.version_id, reading.number) == (told["published"]["id"], 1)
    assert (reading.model, reading.max_tokens, reading.reasoning_effort) == (SONNET, 9000, None)
    assert (reading.review_model, reading.review_max_tokens) == (SONNET, 9000)
    assert reading.prompt == "Read it my way."
    assert reading.review_prompt == get_prompt_text(ledger, "reader_second_opinion_system")
    assert reading.review and reading.use_file_name and reading.use_path
    assert reading.tools == EVERY_TOOL and reading.type_instructions == {}
    assert (reading.head_chars, reading.pdf_text_threshold) == (HEAD_CHARS, 200)
    assert reading.own == frozenset()
    # What kb-api applies itself.
    assert reading.agent() == {
        "version_id": told["published"]["id"], "number": 1, "tools": sorted(EVERY_TOOL),
        "read_max_chars": READ_MAX_CHARS, "find_limit": FIND_LIMIT, "find_by_meaning": True,
        "review_required": "unsure", "review_many": REVIEW_MANY, "auto_confidence": 0.8,
        "suggest_confidence": 0.4, "max_turns": 60, "max_cost": 1.0, "attempts": 3,
    }  # fmt: skip


def test_the_fixed_reader_gives_way_to_the_agent_and_its_versions_are_retired(
    tmp_path: Any,
) -> None:
    from pipeline.db_models import AgentDefinition

    ledger = _factory(tmp_path)
    old = _fixed_version(ledger, 1)
    on_dev = _fixed_version(ledger, 2, "dev_snapshot")
    with ledger() as s, s.begin():
        s.add(
            AgentDefinition(
                id="reader",
                template="entry_reading_v1",
                draft=json.dumps(FIXED),
                revision=4,
                published_version=old,
                dev_version=on_dev,
                updated_at="2026-01-01T00:00:00+00:00",
                updated_by="usr_admin",
            )
        )

    assert store.ensure_reader(ledger) is True
    assert store.ensure_reader(ledger) is False  # once
    told = store.reader(ledger)
    assert told["template"] == TEMPLATE and told["draft"] == adopted_graph()
    assert told["revision"] == 5 and told["dev"] is None
    assert (told["published"]["number"], told["published"]["kind"]) == (3, "release")
    assert told["published"]["note"] == (
        "Adopted: the reader as an agent, in place of the fixed reader"
    )
    listed = [(v["number"], v["retired"]) for v in store.versions(ledger)]
    assert listed == [(3, False), (2, True), (1, True)]
    assert store.version(ledger, old)["graph"] == FIXED  # as it was stored

    # It no longer runs, nor comes back.
    with pytest.raises(RetiredVersionError):
        store.load_compiled(ledger, old)
    with pytest.raises(AgentEditorError) as refused:
        store.rollback(ledger, old, actor="usr_admin")
    _refused("retired", 422)(refused.value)
    with pytest.raises(AgentEditorError) as refused:
        store.reset_draft(ledger, old, actor="usr_admin")
    _refused("retired", 422)(refused.value)
    assert [i.code for i in validate_graph(FIXED)] == ["retired_template"]
    assert store.reader(ledger)["draft"] == adopted_graph()


# ---- the draft and its versions ------------------------------------------------------------


def test_a_draft_is_saved_over_its_own_revision_alone(ledger: Any) -> None:
    saved = store.save_draft(ledger, _graph(agent={"model": "b/model-b"}), 1, actor="usr_a")
    assert saved["revision"] == 2 and saved["issues"] == []
    with pytest.raises(AgentEditorError) as stale:
        store.save_draft(ledger, _graph(), 1, actor="usr_b")
    _refused("stale_revision", 409)(stale.value)

    # Work in progress is kept, errors and all; the capabilities in the template's order.
    broken = _graph(agent={"enabled": False})
    broken["nodes"].reverse()
    saved = store.save_draft(ledger, broken, 2, actor="usr_a")
    assert [i["code"] for i in saved["issues"]] == ["not_toggleable"]
    assert [n["id"] for n in store.reader(ledger)["draft"]["nodes"]] == [s.id for s in SLOTS]
    assert store.reader(ledger)["revision"] == 3

    for graph, code in (
        ({"nodes": "x"}, "invalid_graph"),
        ({"template": "x"}, "template_mismatch"),
    ):
        with pytest.raises(AgentEditorError) as refused:
            store.save_draft(ledger, graph, 3, actor="usr_a")
        _refused(code, 422)(refused.value)


def test_only_a_draft_without_errors_goes_out_and_versions_stay_as_they_were(ledger: Any) -> None:
    v1 = store.reader(ledger)["published"]
    store.save_draft(ledger, _graph(agent={"prompt": "   "}), 1, actor="usr_a")
    with pytest.raises(AgentEditorError) as refused:
        store.publish(ledger, note="", actor="usr_a")
    _refused("invalid_graph", 422)(refused.value)
    assert [i.code for i in refused.value.issues] == ["invalid_prompt"]
    assert store.reader(ledger)["published"] == v1

    v2 = _publish(ledger, "Model B", agent={"model": "b/model-b"}, review={"enabled": False})
    assert (v2["number"], v2["kind"], v2["note"]) == (2, "release", "Model B")
    compiled = store.load_compiled(ledger)
    assert compiled is not None and dict(compiled.values) == {"runtime.extract_model": "b/model-b"}
    assert "tool.second_opinion" not in compiled.on
    assert store.version(ledger, v1["id"])["graph"] == adopted_graph()  # as it was

    # Dev: a snapshot of its own, the published version untouched.
    told = store.deploy_dev(ledger, actor="usr_a")
    assert (told["dev"]["number"], told["dev"]["kind"]) == (3, "dev_snapshot")
    assert told["published"]["id"] == v2["id"]
    assert store.load_compiled(ledger, variant="dev") is not None
    with pytest.raises(AgentEditorError) as not_released:
        store.rollback(ledger, told["dev"]["id"], actor="usr_a")
    _refused("not_a_release", 422)(not_released.value)

    assert store.rollback(ledger, v1["id"], actor="usr_a")["published"]["id"] == v1["id"]
    assert dict(store.load_compiled(ledger).values) == {}  # type: ignore[union-attr]
    assert [d["action"] for d in store.deployments(ledger)] == [
        "rollback", "deploy_dev", "publish", "adopt",
    ]  # fmt: skip
    assert [v["number"] for v in store.versions(ledger)] == [3, 2, 1]

    reset = store.reset_draft(ledger, v2["id"], actor="usr_a")["draft"]
    assert _node(reset, "agent")["config"] == {"model": "b/model-b"}
    assert store.readopt(ledger, actor="usr_a")["draft"] == adopted_graph()
    with pytest.raises(LookupError):
        store.load_compiled(ledger, 99)


def test_a_draft_keeps_its_settings_as_their_types_say(ledger: Any) -> None:
    # A form sends text: a number as digits, a line end as \r\n.
    graph = _graph(
        agent={"max_tokens": "9000", "prompt": "Read.\r\nThen check."},
        decisions={"auto": "0.9"},
        budget={"max_cost": "2.5"},
    )
    saved = store.save_draft(ledger, graph, 1, actor="usr_a")
    assert _node(saved["graph"], "agent")["config"] == {
        "max_tokens": 9000,
        "prompt": "Read.\nThen check.",
    }
    assert _node(saved["graph"], "decisions")["config"] == {"auto": 0.9}
    assert _node(saved["graph"], "budget")["config"] == {"max_cost": 2.5}
    assert saved["issues"] == []
    # One that is not valid stays as it came, for its issue to name.
    saved = store.save_draft(ledger, _graph(budget={"max_turns": "lots"}), 2, actor="usr_a")
    assert _node(saved["graph"], "budget")["config"] == {"max_turns": "lots"}
    assert [(i["code"], i["field"]) for i in saved["issues"]] == [("invalid_config", "max_turns")]


def test_a_draft_changed_since_it_was_seen_does_not_go_out(ledger: Any) -> None:
    store.save_draft(ledger, _graph(agent={"model": "b/model-b"}), 1, actor="usr_a")
    with pytest.raises(AgentEditorError) as stale:
        store.publish(ledger, note="", actor="usr_b", revision=1)
    _refused("stale_revision", 409)(stale.value)
    with pytest.raises(AgentEditorError) as stale:
        store.deploy_dev(ledger, actor="usr_b", revision=1)
    _refused("stale_revision", 409)(stale.value)
    assert [v["number"] for v in store.versions(ledger)] == [1]
    told = store.publish(ledger, note="", actor="usr_b", revision=2)
    assert told["published"]["number"] == 2


def test_who_changed_the_reader_goes_with_their_account(kb: Kb) -> None:
    from pipeline.db_models import AgentDefinition, AgentDeployment, AgentVersion

    ledger = api._ledger_factory
    store.save_draft(ledger, _graph(), 1, actor="usr_gone")
    store.publish(ledger, note="", actor="usr_gone")
    r = kb.post("/people/usr_gone/erase")
    assert r.status_code == 200, r.text
    assert (r.json()["agent_definitions"], r.json()["agent_versions"]) == (1, 1)
    with ledger() as s:
        who = {
            *s.scalars(select(AgentDefinition.updated_by)),
            *s.scalars(select(AgentVersion.created_by)),
            *s.scalars(select(AgentDeployment.by)),
        }
    assert "usr_gone" not in who and "deleted-user" in who


def test_what_is_wrong_with_a_graph() -> None:
    def codes(graph: Any, **kw: Any) -> list[str]:
        return [i.code for i in validate_graph(graph, **kw)]

    named = _graph(agent={"model": "b/model-b"})
    assert codes(named) == []  # the gateway's list unknown: models are not checked
    assert codes(named, known_models={"b/model-b"}) == []
    assert codes(named, known_models={"a/model-a"}) == ["unknown_model"]
    no_agent = _graph()
    no_agent["nodes"] = [n for n in no_agent["nodes"] if n["id"] != "agent"]
    assert codes(no_agent) == ["missing_required_node"]
    twice = _graph()
    twice["nodes"].append({"id": "again", "type": "input.document", "config": {}})
    assert codes(twice) == ["duplicate_node"]
    unknown = _graph()
    unknown["nodes"].append({"id": "web", "type": "tool.web_search", "config": {}})
    assert codes(unknown) == ["unknown_node_type"]
    (issue,) = validate_graph(_graph(budget={"max_turns": 999}))
    assert (issue.code, issue.node_id, issue.field) == ("invalid_config", "budget", "max_turns")
    assert codes(_graph(review={"enabled": False}, read={"enabled": False})) == []
    (crossed,) = validate_graph(_graph(decisions={"auto": 0.5, "suggest": 0.7}))
    assert (crossed.code, crossed.field, crossed.severity) == (
        "thresholds_crossed", "suggest", "error",
    )  # fmt: skip
    (blind,) = validate_graph(_graph(find={"enabled": False}))
    assert (blind.code, blind.severity) == ("no_lookup", "warning")
    assert codes({**_graph(), "template": "entry_reading_v1"}) == ["retired_template"]
    assert codes({**_graph(), "template": "other"}) == ["unknown_template"]
    assert codes([]) == ["invalid_graph"]


# ---- a turn ----------------------------------------------------------------------------------


def _reading(**steps: dict[str, Any]) -> Any:
    compiled = compile_graph(parse_graph(_graph(**steps)), version_id=7, number=4)
    return resolve(compiled, session_factory=None, runtime=RUNTIME)


ASKED = {
    "role": "assistant",
    "content": None,
    "tool_calls": [
        {"id": "c7", "type": "function", "function": {"name": "second_opinion", "arguments": "{}"}}
    ],
}


def test_a_turn_runs_as_its_version_says() -> None:
    reading = _reading(
        input={"use_path": False},
        agent={
            "prompt": "Find them.",
            "reasoning_effort": "low",
            "type_instructions": {"tenders": "Mind the deadline."},
        },
        find={"enabled": False},
        review={"model": "x/reviewer", "max_tokens": 5000, "required": "always"},
        decisions={"auto": 0.9, "suggest": 0.5},
        budget={"max_turns": 20, "max_cost": 2.5},
    )
    gw = FakeGateway(turn(call("check")))
    out = turns._turn(gw, reading=reading)
    (asked,) = gw.calls
    assert asked["messages"][0] == {"role": "system", "content": "Find them."}
    assert (asked["model"], asked["max_tokens"], asked["reasoning_effort"]) == (SONNET, 9000, "low")
    opening = asked["messages"][1]["content"]
    assert "File name: Tender ACME.docx" in opening and "Folder path" not in opening
    assert "How to read it: Mind the deadline." in opening
    offered = {t["function"]["name"] for t in asked["tools"]}
    assert "find_entries" not in offered and {"put_entry", "second_opinion"} <= offered
    assert out["agent"] == {
        "version_id": 7, "number": 4, "tools": sorted(EVERY_TOOL - {"find_entries"}),
        "read_max_chars": READ_MAX_CHARS, "find_limit": FIND_LIMIT, "find_by_meaning": True,
        "review_required": "always", "review_many": REVIEW_MANY, "auto_confidence": 0.9,
        "suggest_confidence": 0.5, "max_turns": 20, "max_cost": 2.5, "attempts": 3,
    }  # fmt: skip

    # The second opinion, by its own model.
    gw = FakeGateway(answer(turns.REVIEW), turn(call("finish", summary="")))
    review = {"call_id": "c7", "focus": "", "staged": {}}
    turns._turn(gw, turns._request(turn=2, messages=[ASKED], review=review), reading=reading)
    check, _ = gw.calls
    assert (check["model"], check["max_tokens"]) == ("x/reviewer", 5000)


def test_without_the_second_opinion_it_is_neither_offered_nor_required() -> None:
    reading = _reading(review={"enabled": False, "required": "always"})
    gw = FakeGateway(turn(call("check")))
    out = turns._turn(gw, reading=reading)
    offered = {t["function"]["name"] for t in gw.calls[0]["tools"]}
    assert "second_opinion" not in offered
    assert out["agent"]["review_required"] == "never"


# ---- the pipeline's route --------------------------------------------------------------------


def test_the_route_runs_the_published_version_or_the_one_named(kb: Kb) -> None:
    ledger = api._ledger_factory
    v1 = store.reader(ledger)["published"]
    v2 = _publish(ledger, agent={"model": "b/model-b"})
    old = _fixed_version(ledger, 9)
    body = turns._body(turns._stored(kb), run_id="ext_7")

    def turn_by(version: int | None, **more: Any) -> tuple[httpx.Response, FakeGateway]:
        gw = FakeGateway(turn(call("check")))
        api.app.state.gateway = gw
        with kb.as_kb_api():
            return kb.post("/reading/turn", {**body, "agent_version": version, **more}), gw

    r, gw = turn_by(None)
    assert r.status_code == 202, r.text
    assert r.json()["agent"]["version_id"] == v2["id"] and r.json()["agent"]["number"] == 2
    assert [c["model"] for c in gw.calls] == ["b/model-b"]
    with kb.as_kb_api():
        job = kb.get(f"/jobs/{r.json()['job_id']}").json()
        assert job["result"]["agent"]["version_id"] == v2["id"]
        run = kb.get("/traces/ext_7").json()
    assert run["agent_version"] == v2["id"]

    r, gw = turn_by(v1["id"])
    assert r.json()["agent"]["number"] == 1 and gw.calls[0]["model"] == SONNET
    # A version of the fixed reader no longer runs: the published one does.
    r, gw = turn_by(old)
    assert r.status_code == 202 and r.json()["agent"]["version_id"] == v2["id"]
    r, gw = turn_by(999)
    assert r.status_code == 404 and gw.calls == []

    # A test runs the dev version, which must be there.
    r, gw = turn_by(None, test=True)
    assert r.status_code == 409 and gw.calls == []
    dev = store.deploy_dev(ledger, actor="usr_admin")["dev"]
    r, gw = turn_by(None, test=True)
    assert r.status_code == 202 and r.json()["agent"]["version_id"] == dev["id"]


# ---- AI Management ---------------------------------------------------------------------------


def test_ai_management_cannot_change_what_the_published_version_sets(kb: Kb) -> None:
    from pipeline.db_models import AppSetting

    ledger = api._ledger_factory

    def patch(path: str, body: dict[str, Any]) -> httpx.Response:
        return kb.client.patch(path, json=body, headers=kb.key)

    def stored(key: str) -> str | None:
        with ledger() as s:
            row = s.scalar(select(AppSetting).where(AppSetting.key == key))
            return None if row is None else str(row.value)

    assert patch("/llm-config", {"extract_model": "a/own"}).status_code == 200
    v1 = store.reader(ledger)["published"]
    _publish(ledger, agent={"model": "b/model-b", "prompt": "The agent's own."})

    told = kb.get("/llm-config").json()
    assert told["effective"]["extract_model"] == "b/model-b"
    assert told["managed"] == ["extract_model"]
    assert kb.get("/ai/gateway").json()["extract_model"] == "b/model-b"
    # The form sends back what it showed: no change, and nothing of the version's is stored.
    same = patch("/llm-config", {"converter_model": "c/conv", "extract_model": "b/model-b"})
    assert same.status_code == 200, same.text
    assert (stored("llm.extract_model"), stored("llm.converter_model")) == ("a/own", "c/conv")
    other = patch("/llm-config", {"extract_model": "a/other"})
    assert other.status_code == 409
    assert other.json()["detail"]["code"] == "managed_by_agent_editor"
    assert stored("llm.extract_model") == "a/own"

    prompts = {p["id"]: p for p in kb.get("/llm-prompts").json()["prompts"]}
    assert prompts["reader_agent_system"]["managed"]
    assert not prompts["reader_second_opinion_system"]["managed"]
    assert not prompts["converter_system"]["managed"]
    assert prompts["reader_agent_system"]["value"] == "The agent's own."
    mine = patch("/llm-prompts/reader_agent_system", {"value": "Mine."})
    assert mine.status_code == 409
    same = patch("/llm-prompts/reader_agent_system", {"value": "The agent's own."})
    assert same.status_code == 200
    assert stored("prompt.reader_agent_system") is None

    # Rolled back to a version that sets nothing: AI Management's own value is back.
    store.rollback(ledger, v1["id"], actor="usr_admin")
    told = kb.get("/llm-config").json()
    assert told["effective"]["extract_model"] == "a/own" and told["managed"] == []
    assert patch("/llm-config", {"extract_model": "a/other"}).status_code == 200


class _Pipeline:
    """AI Management's pipeline, a version setting the reading's model and prompt."""

    def __init__(self) -> None:
        self.patches: list[tuple[str, Any]] = []

    def handle(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if request.method == "PATCH":
            self.patches.append((path, json.loads(request.content)))
            detail = {"code": "managed_by_agent_editor", "message": "Set by the agent: x"}
            return httpx.Response(409, json={"detail": detail})
        if path == "/llm-config":
            return httpx.Response(
                200,
                json={
                    "effective": {"extract_model": "b/model-b", "extract_max_tokens": 9000},
                    "env_default": {},
                    "available_models": ["b/model-b"],
                    "managed": ["extract_model"],
                },
            )
        if path == "/llm-prompts":
            prompts = [
                {"id": "reader_agent_system", "label": "Reading", "description": "",
                 "value": "Own.", "default": "", "overridden": False, "managed": True},
                {"id": "converter_system", "label": "Converting", "description": "",
                 "value": "Conv.", "default": "Conv.", "overridden": False, "managed": False},
            ]  # fmt: skip
            return httpx.Response(200, json={"prompts": prompts})
        return httpx.Response(200, json={})


@pytest.fixture()
def ui() -> Iterator[tuple[TestClient, FakeId, _Pipeline]]:
    fake, pipe = FakeId(), _Pipeline()
    with web_client(fake, httpx.MockTransport(pipe.handle)) as client:
        yield client, fake, pipe


def test_ai_management_shows_what_the_reading_agent_sets(
    ui: tuple[TestClient, FakeId, _Pipeline],
) -> None:
    client, fake, pipe = ui
    login_as(client, fake, "admin")
    html = client.get("/kb/pipeline/ai-management").text
    assert '<select id="extract_model" class="sm mono" name="extract_model" disabled>' in html
    assert '<select id="converter_model" class="sm mono" name="converter_model" >' in html
    assert "Set by the reading agent's published version" in html
    assert 'change it in the <a href="/kb/agents/reader">Agent editor</a>' in html
    assert 'name="value" readonly>Own.</textarea>' in html
    assert 'name="value" >Conv.</textarea>' in html

    told = client.post("/kb/pipeline/settings/llm-prompts/reader_agent_system", data={"value": "x"})
    assert "Set by the agent: x" in told.text and "Saved." not in told.text
    told = client.post("/kb/pipeline/settings/llm-config", data={"extract_model": "a/other"})
    assert "Set by the agent: x" in told.text
    assert [p for p, _ in pipe.patches] == ["/llm-prompts/reader_agent_system", "/llm-config"]


# ---- kb-api --------------------------------------------------------------------------------


def test_a_reading_keeps_to_the_version_its_first_turn_was_given(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    ledger = api._ledger_factory
    v1 = store.reader(ledger)["published"]
    gw = _model(turn(TENDER), turn(FINISH))
    published: list[Any] = []
    asked = gw.converse

    def converse(**kwargs: Any) -> Any:
        # While the first turn is had, another version is published.
        if not published:
            published.append(_publish(ledger, agent={"model": "b/model-b"}))
        return asked(**kwargs)

    gw.converse = converse  # type: ignore[method-assign]
    _read(curator, sales, levels)
    assert published and [c["model"] for c in gw.turns()] == [SONNET] * 2
    (x,) = levels.rows(Extraction)
    assert x.status == "done" and x.agent_version_id == v1["id"]
    kept = json.loads(x.settings)
    assert (kept["version_id"], kept["max_turns"], kept["auto_confidence"]) == (v1["id"], 60, 0.8)

    gw = _model(turn(FINISH))
    _read(curator, sales, levels, name="other.md")
    assert [c["model"] for c in gw.turns()] == ["b/model-b"]


def test_the_version_says_what_the_reader_may_use_decide_and_spend(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _publish(
        api._ledger_factory,
        find={"enabled": False},
        review={"enabled": False},
        decisions={"auto": 0.99},
        budget={"max_turns": 3},
    )
    gw = _model(
        turn(TENDER, call("find_entries", query="ACME")),
        turn(JANE),
        turn(call("check")),
    )
    doc = _read(curator, sales, levels)
    assert len(gw.turns()) == 3  # stopped at its turns
    offered = {t["function"]["name"] for t in gw.turns()[0]["tools"]}
    assert "find_entries" not in offered and "second_opinion" not in offered
    assert "put_entry" in offered
    (refused,) = readings._answers(gw, 1, "find_entries")
    assert refused["error"] == "There is no tool “find_entries”."
    report = _report(curator, doc)
    assert report["stopped"] == "turns"
    # Sure as it was, the reader was not sure enough to save without asking.
    assert [e["what"] for e in report["entries"]] == ["waiting", "waiting"]
    assert {s["kind"] for s in readings._suggestions(curator, doc)} == {"entry"}
    (x,) = levels.rows(Extraction)
    kept = json.loads(x.settings)
    assert (kept["max_turns"], kept["auto_confidence"], kept["review_required"]) == (
        3, 0.99, "never",
    )  # fmt: skip


# ---- the editor's routes -------------------------------------------------------------------


def test_the_editor_is_told_each_capability_s_kind_and_the_instructions_inherited(
    kb: Kb,
) -> None:
    registry = kb.client.get("/agents/registry", headers=kb.key).json()
    kinds = {t["type"]: t["category"] for t in registry["node_types"]}
    assert kinds["generate.agent"] == "generate" and kinds["tool.find_entries"] == "tool"
    assert set(kinds.values()) == {"input", "generate", "tool", "policy", "output"}
    where = {t["type"]: t["where"] for t in registry["node_types"]}
    assert where["policy.budget"] == "kb-api" and where["tool.second_opinion"] == "pipeline"
    prompt = registry["prompts"]["reader_agent_system"]
    assert prompt["value"] == prompt["default"]  # AI Management sets none
    changed = kb.client.patch(
        "/llm-prompts/reader_agent_system", json={"value": "Mine."}, headers=kb.key
    )
    assert changed.status_code == 200, changed.text
    registry = kb.client.get("/agents/registry", headers=kb.key).json()
    assert registry["prompts"]["reader_agent_system"]["value"] == "Mine."


def test_a_draft_named_anew_differs_from_the_published_version(kb: Kb) -> None:
    graph = _graph()
    graph["meta"] = {"name": "Reader of tenders", "description": graph["meta"]["description"]}
    saved = kb.client.put(
        "/agents/reader/draft", json={"graph": graph, "revision": 1}, headers=kb.key
    )
    assert saved.status_code == 200, saved.text

    def diff(source: str) -> list[dict[str, Any]]:
        r = kb.client.get("/agents/reader/effective", params={"source": source}, headers=kb.key)
        found: list[dict[str, Any]] = r.json()["diff_vs_prod"]
        return found

    assert diff("draft") == [{"meta": "name", "value": "Reader of tenders", "prod": "Reader"}]
    assert diff("prod") == [] and diff("version:1") == []
    assert not [d for d in diff("base") if "meta" in d]  # a version that sets nothing


def test_the_editor_changes_the_reader_in_the_name_of_its_admin(
    kb: Kb, monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline.api_routes import agents

    monkeypatch.setattr(agents, "_known_models", lambda _request: ["b/model-b"])
    admin = {**kb.key, "X-KB-Actor": "usr_admin1"}

    def call(method: str, path: str, body: Any = None, **params: Any) -> httpx.Response:
        return kb.client.request(method, path, json=body, params=params, headers=admin)

    registry = call("GET", "/agents/registry").json()
    assert [s["id"] for s in registry["slots"]] == [s.id for s in SLOTS]
    assert registry["prompts"]["reader_agent_system"]["label"]
    agent_schema = next(t for t in registry["node_types"] if t["type"] == "generate.agent")
    assert agent_schema["config_schema"]["properties"]["model"]["x-widget"] == "model"

    told = call("GET", "/agents/reader").json()
    assert (told["revision"], told["published"]["number"]) == (1, 1)
    unknown = _graph(agent={"model": "a/model-a"})
    issues = call("POST", "/agents/reader/validate", {"graph": unknown}).json()["issues"]
    assert [i["code"] for i in issues] == ["unknown_model"]

    graph = _graph(agent={"model": "b/model-b", "max_tokens": "9000"}, find={"enabled": False})
    saved = call("PUT", "/agents/reader/draft", {"graph": graph, "revision": 1})
    assert saved.status_code == 200, saved.text
    assert saved.json()["revision"] == 2
    stale = call("PUT", "/agents/reader/draft", {"graph": graph, "revision": 1})
    assert stale.status_code == 409 and stale.json()["detail"]["code"] == "stale_revision"

    # What publishing would change: a prompt by its name alone.
    base = call("GET", "/agents/reader/effective", source="base").json()["values"]
    inherited = base["runtime.extract_model"]
    effective = call("GET", "/agents/reader/effective", source="draft").json()
    assert effective["values"]["runtime.extract_model"] == "b/model-b"
    assert effective["own"] == ["runtime.extract_max_tokens", "runtime.extract_model"]
    assert effective["diff_vs_prod"] == [
        {"target": "runtime.extract_max_tokens", "value": 9000,
         "prod": base["runtime.extract_max_tokens"]},
        {"target": "runtime.extract_model", "value": "b/model-b", "prod": inherited},
        {"step": "tool.find_entries", "on": False},
    ]  # fmt: skip
    prompt = _graph(agent={"prompt": "Mine."})
    assert call("PUT", "/agents/reader/draft", {"graph": prompt, "revision": 2}).status_code == 200
    diff = call("GET", "/agents/reader/effective", source="draft").json()["diff_vs_prod"]
    assert diff == [{"target": "prompt.reader_agent_system", "text": True}]
    assert call("GET", "/agents/reader/effective", source="dev").status_code == 404
    assert call("GET", "/agents/reader/effective", source="version:9").status_code == 404
    assert call("GET", "/agents/reader/effective", source="else").status_code == 422

    # A draft changed since the page was loaded is not published unseen.
    assert call("POST", "/agents/reader/publish", {"revision": 2}).status_code == 409
    published = call("POST", "/agents/reader/publish", {"note": " Mine ", "revision": 3})
    assert published.status_code == 200, published.text
    v2 = published.json()["published"]
    assert (v2["number"], v2["note"], v2["created_by"]) == (2, "Mine", "usr_admin1")
    dev = call("POST", "/agents/reader/deploy-dev", {"revision": 3}).json()["dev"]
    assert dev["number"] == 3
    on_dev = call("GET", "/agents/reader/effective", source="dev").json()
    assert on_dev["version"] == {"id": dev["id"], "number": 3} and on_dev["diff_vs_prod"] == []
    v1 = call("GET", "/agents/reader/effective", source="version:1").json()
    assert v1["own"] == []
    assert v1["diff_vs_prod"] == [{"target": "prompt.reader_agent_system", "text": True}]

    versions = call("GET", "/agents/reader/versions").json()["versions"]
    assert [v["number"] for v in versions] == [3, 2, 1]
    assert call("GET", f"/agents/reader/versions/{v2['id']}").json()["graph"] == _graph(
        agent={"prompt": "Mine."}
    )
    assert call("GET", "/agents/reader/versions/999").status_code == 404
    refused = call("POST", "/agents/reader/rollback", {"version_id": dev["id"]})
    assert refused.status_code == 422 and refused.json()["detail"]["code"] == "not_a_release"
    first = versions[-1]["id"]
    assert (
        call("POST", "/agents/reader/rollback", {"version_id": first}).json()["published"]["number"]
        == 1
    )
    stale = call("POST", "/agents/reader/draft/reset", {"version_id": v2["id"], "revision": 2})
    assert stale.status_code == 409
    reset = call("POST", "/agents/reader/draft/reset", {"version_id": v2["id"], "revision": 3})
    assert reset.json()["draft"] == _graph(agent={"prompt": "Mine."})
    assert reset.json()["revision"] == 4
    assert call("POST", "/agents/reader/adopt", {"revision": 3}).status_code == 409
    assert call("POST", "/agents/reader/adopt").json()["draft"] == adopted_graph()
    log = call("GET", "/agents/reader/deployments").json()["deployments"]
    assert [(d["action"], d["number"], d["by"]) for d in log] == [
        ("rollback", 1, "usr_admin1"),
        ("deploy_dev", 3, "usr_admin1"),
        ("publish", 2, "usr_admin1"),
        ("adopt", 1, None),
    ]
