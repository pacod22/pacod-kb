"""The reading agent (pipeline/agents): advanced reading's settings as a draft and versions, what
a round runs with, the AI Management settings a published version takes over, and kb-api's
readings, which keep to the version their first round was given."""

from __future__ import annotations

import copy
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
from pipeline.agents.effective import base_sources, resolve
from pipeline.agents.graph import parse_graph
from pipeline.agents.registry import NODE_TYPES, SLOTS, TARGET_GROUPS, adopted_graph
from pipeline.agents.store import AgentEditorError
from pipeline.agents.validate import validate_graph
from pipeline.extraction import KNOWN_MAX, MAX_DOC_CHARS, run_round
from tests import test_kb_api_extracting as readings
from tests.fake_id import FakeId
from tests.levels_support import Levels, Person
from tests.pipeline_support import Kb
from tests.test_extraction import (
    PROPOSAL,
    REVIEW,
    FakeGateway,
    FakeStore,
    _completion,
    _Config,
    _request,
)
from tests.test_kb_api_extracting import COMPLETE, GOOD, _cell, _model, _proposal, _read, _tender
from tests.web_support import login_as, web_client

# kb-api's fixtures: an organisation, its curator, a workspace, people and tenders.
acme, curator, sales, kinds = readings.acme, readings.curator, readings.sales, readings.kinds

SONNET = "anthropic/claude-sonnet-5-5"
RUNTIME = {"extract_model": SONNET, "extract_max_tokens": 9000}


@pytest.fixture()
def ledger(tmp_path: Any) -> Any:
    """A ledger of its own, the reader adopted."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    from pipeline.db_models import Base

    engine = create_engine(f"sqlite:///{tmp_path}/ledger.db")
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine)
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


# ---- the steps -------------------------------------------------------------------------------


def test_every_setting_of_a_step_stands_for_one_there_is() -> None:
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


# ---- adopting --------------------------------------------------------------------------------


def test_the_reader_is_adopted_once_and_reads_as_before(ledger: Any) -> None:
    from pipeline.prompt_config import get_prompt_text, set_prompt_text

    assert store.ensure_reader(ledger) is False
    told = store.reader(ledger)
    assert told["revision"] == 1 and told["issues"] == [] and told["dev"] is None
    assert (told["published"]["number"], told["published"]["kind"]) == (1, "release")
    assert told["draft"] == adopted_graph()
    assert [d["action"] for d in store.deployments(ledger)] == ["adopt"]

    compiled = store.load_compiled(ledger)
    assert compiled is not None and dict(compiled.values) == {}
    assert compiled.on == {s.type for s in SLOTS} - {"route.types"}  # picking types: off
    # Every setting inherited: AI Management's, the environment's, the code's.
    set_prompt_text(ledger, "extract_system", "Read it my way.")
    reading = resolve(compiled, session_factory=ledger, runtime=RUNTIME)
    assert (reading.version_id, reading.number) == (told["published"]["id"], 1)
    assert (reading.model, reading.max_tokens) == (SONNET, 9000)
    assert (reading.review_model, reading.review_max_tokens) == (SONNET, 9000)
    assert reading.prompt == "Read it my way."
    assert reading.review_prompt == get_prompt_text(ledger, "extract_review_system")
    assert reading.review and reading.quotes and reading.use_file_name and reading.use_path
    assert not reading.route and reading.type_instructions == {}
    assert (reading.max_chars, reading.known_max_sent) == (MAX_DOC_CHARS, KNOWN_MAX)
    assert (reading.pdf_text_threshold, reading.known_min_word_len) == (200, 4)
    assert (reading.max_rounds, reading.attempts, reading.stop_when_unchanged) == (None, None, True)
    assert reading.own == frozenset()


# ---- the draft and its versions ------------------------------------------------------------


def test_a_draft_is_saved_over_its_own_revision_alone(ledger: Any) -> None:
    saved = store.save_draft(ledger, _graph(draft={"model": "b/model-b"}), 1, actor="usr_a")
    assert saved["revision"] == 2 and saved["issues"] == []
    with pytest.raises(AgentEditorError) as stale:
        store.save_draft(ledger, _graph(), 1, actor="usr_b")
    _refused("stale_revision", 409)(stale.value)

    # Work in progress is kept, errors and all; the steps in the template's order.
    broken = _graph(draft={"enabled": False})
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
    store.save_draft(ledger, _graph(draft={"prompt": "   "}), 1, actor="usr_a")
    with pytest.raises(AgentEditorError) as refused:
        store.publish(ledger, note="", actor="usr_a")
    _refused("invalid_graph", 422)(refused.value)
    assert [i.code for i in refused.value.issues] == ["invalid_prompt"]
    assert store.reader(ledger)["published"] == v1

    v2 = _publish(ledger, "Model B", draft={"model": "b/model-b"}, review={"enabled": False})
    assert (v2["number"], v2["kind"], v2["note"]) == (2, "release", "Model B")
    compiled = store.load_compiled(ledger)
    assert compiled is not None and dict(compiled.values) == {"runtime.extract_model": "b/model-b"}
    assert "check.review" not in compiled.on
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
    assert _node(reset, "draft")["config"] == {"model": "b/model-b"}
    assert store.readopt(ledger, actor="usr_a")["draft"] == adopted_graph()
    with pytest.raises(LookupError):
        store.load_compiled(ledger, 99)


def test_a_draft_keeps_its_settings_as_their_types_say(ledger: Any) -> None:
    # A form sends text: a number as digits, a line end as \r\n.
    graph = _graph(draft={"max_tokens": "9000", "prompt": "Read.\r\nThen check."})
    saved = store.save_draft(ledger, graph, 1, actor="usr_a")
    assert _node(saved["graph"], "draft")["config"] == {
        "max_tokens": 9000,
        "prompt": "Read.\nThen check.",
    }
    assert saved["issues"] == []
    # One that is not valid stays as it came, for its issue to name.
    saved = store.save_draft(ledger, _graph(loop={"max_rounds": "lots"}), 2, actor="usr_a")
    assert _node(saved["graph"], "loop")["config"] == {"max_rounds": "lots"}
    assert [(i["code"], i["field"]) for i in saved["issues"]] == [("invalid_config", "max_rounds")]


def test_a_draft_changed_since_it_was_seen_does_not_go_out(ledger: Any) -> None:
    store.save_draft(ledger, _graph(draft={"model": "b/model-b"}), 1, actor="usr_a")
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

    named = _graph(draft={"model": "b/model-b"})
    assert codes(named) == []  # the gateway's list unknown: models are not checked
    assert codes(named, known_models={"b/model-b"}) == []
    assert codes(named, known_models={"a/model-a"}) == ["unknown_model"]
    no_draft = _graph()
    no_draft["nodes"] = [n for n in no_draft["nodes"] if n["id"] != "draft"]
    assert codes(no_draft) == ["missing_required_node"]
    twice = _graph()
    twice["nodes"].append({"id": "again", "type": "input.document", "config": {}})
    assert codes(twice) == ["duplicate_node"]
    unknown = _graph()
    unknown["nodes"].append({"id": "web", "type": "tool.web_search", "config": {}})
    assert codes(unknown) == ["unknown_node_type"]
    (issue,) = validate_graph(_graph(loop={"max_rounds": 99}))
    assert (issue.code, issue.node_id, issue.field) == ("invalid_config", "loop", "max_rounds")
    assert codes(_graph(review={"enabled": False}, quotes={"enabled": False})) == []
    (alone,) = validate_graph(_graph(route={"enabled": True}, review={"enabled": False}))
    assert (alone.code, alone.severity) == ("route_without_review", "warning")
    assert codes(_graph(route={"enabled": True})) == []
    assert codes([]) == ["invalid_graph"]


# ---- a round -----------------------------------------------------------------------------------


def _reading(**steps: dict[str, Any]) -> Any:
    compiled = compile_graph(parse_graph(_graph(**steps)), version_id=7, number=4)
    return resolve(compiled, session_factory=None, runtime=RUNTIME)


def _round(gw: FakeGateway, reading: Any) -> dict[str, Any]:
    return run_round(
        _request(),
        store=FakeStore(),  # type: ignore[arg-type]
        config=_Config(),  # type: ignore[arg-type]
        gateway=gw,  # type: ignore[arg-type]
        session_factory=None,
        runtime=RUNTIME,
        trace="ext_1",
        actor="usr_1",
        reading=reading,
    )


def test_a_round_runs_as_its_version_says() -> None:
    gw = FakeGateway(_completion(PROPOSAL), _completion(REVIEW))
    reading = _reading(
        input={"use_path": False},
        draft={"prompt": "Find them."},
        review={"model": "x/reviewer", "max_tokens": 5000},
        loop={"max_rounds": 2},
    )
    out = _round(gw, reading)
    draft, review = gw.calls
    assert draft["system"] == "Find them." and (draft["model"], draft["max_tokens"]) == (
        SONNET,
        9000,
    )
    assert "File name: Tender ACME.docx" in draft["user"] and "Folder path" not in draft["user"]
    cell = draft["response_format"]["json_schema"]["schema"]["properties"]["entries"]["items"]
    assert cell["properties"]["cells"]["items"]["properties"]["source"]["enum"] == [
        "document", "file_name",
    ]  # fmt: skip
    assert (review["model"], review["max_tokens"]) == ("x/reviewer", 5000)
    assert out["agent"] == {
        "version_id": 7, "number": 4, "max_rounds": 2, "attempts": None,
        "stop_when_unchanged": True,
    }  # fmt: skip


def test_a_version_without_the_checks_asks_once_and_finds_no_quotes_wanting() -> None:
    misquoted = copy.deepcopy(PROPOSAL)
    misquoted["entries"][1]["cells"][0]["quote"] = "nowhere in it"
    gw = FakeGateway(_completion(misquoted))
    out = _round(gw, _reading(review={"enabled": False}, quotes={"enabled": False}))
    assert len(gw.calls) == 1
    assert out["review"]["verdict"] == "unknown" and out["quote_problems"] == []

    gw = FakeGateway(_completion(misquoted), _completion(REVIEW))
    assert len(_round(gw, _reading())["quote_problems"]) == 1  # with them, as before


# ---- the pipeline's route --------------------------------------------------------------------


def test_the_route_runs_the_published_version_or_the_one_named(kb: Kb) -> None:
    from tests.test_extraction import TYPES, _stored

    ledger = api._ledger_factory
    v1 = store.reader(ledger)["published"]
    v2 = _publish(ledger, draft={"model": "b/model-b"})
    doc_id = _stored(kb)
    body = {"project": "alpha", "doc_id": doc_id, "file_name": "t.md", "types": TYPES}

    def round_by(version: int | None) -> tuple[httpx.Response, FakeGateway]:
        gw = FakeGateway(_completion(PROPOSAL), _completion(REVIEW))
        api.app.state.gateway = gw
        with kb.as_kb_api():
            return kb.post("/extract", {**body, "agent_version": version}), gw

    r, gw = round_by(None)
    assert r.status_code == 202, r.text
    assert r.json()["agent"]["version_id"] == v2["id"] and r.json()["agent"]["number"] == 2
    assert [c["model"] for c in gw.calls] == ["b/model-b", "b/model-b"]
    with kb.as_kb_api():
        job = kb.get(f"/jobs/{r.json()['job_id']}").json()
        assert job["result"]["agent"]["version_id"] == v2["id"]
        run = kb.get(f"/traces/{r.json()['job_id']}").json()
    assert run["agent_version"] == v2["id"]

    r, gw = round_by(v1["id"])
    assert r.json()["agent"]["number"] == 1 and gw.calls[0]["model"] == SONNET
    r, gw = round_by(999)
    assert r.status_code == 404 and gw.calls == []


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
    _publish(ledger, draft={"model": "b/model-b", "prompt": "The agent's own."})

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
    assert prompts["extract_system"]["managed"] and not prompts["converter_system"]["managed"]
    assert prompts["extract_system"]["value"] == "The agent's own."
    assert patch("/llm-prompts/extract_system", {"value": "Mine."}).status_code == 409
    assert patch("/llm-prompts/extract_system", {"value": "The agent's own."}).status_code == 200
    assert stored("prompt.extract_system") is None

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
                {"id": "extract_system", "label": "Reading", "description": "", "value": "Own.",
                 "default": "", "overridden": False, "managed": True},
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

    told = client.post("/kb/pipeline/settings/llm-prompts/extract_system", data={"value": "x"})
    assert "Set by the agent: x" in told.text and "Saved." not in told.text
    told = client.post("/kb/pipeline/settings/llm-config", data={"extract_model": "a/other"})
    assert "Set by the agent: x" in told.text
    assert [p for p, _ in pipe.patches] == ["/llm-prompts/extract_system", "/llm-config"]


# ---- kb-api --------------------------------------------------------------------------------


def test_a_reading_keeps_to_the_version_its_first_round_was_given(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    ledger = api._ledger_factory
    v1 = store.reader(ledger)["published"]
    lacking = _proposal(_tender(_cell("value", "120000 EUR")))
    gw = _model(lacking, COMPLETE, GOOD, COMPLETE)
    published: list[Any] = []
    asked = gw.complete

    def complete(**kwargs: Any) -> Any:
        # While the first round is read, another version is published.
        if len(gw.calls) == 1 and not published:
            published.append(_publish(ledger, draft={"model": "b/model-b"}))
        return asked(**kwargs)

    gw.complete = complete  # type: ignore[method-assign]
    _read(curator, sales, levels)
    assert published and [c["model"] for c in gw.calls] == [SONNET] * 4
    (x,) = levels.rows(Extraction)
    assert x.round == 2 and x.agent_version_id == v1["id"]
    assert json.loads(x.settings) == {"stop_when_unchanged": True}

    gw = _model(GOOD, COMPLETE)
    _read(curator, sales, levels, name="other.md")
    assert [c["model"] for c in gw.calls] == ["b/model-b"] * 2


def test_the_version_says_how_many_rounds_there_are(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _publish(api._ledger_factory, loop={"max_rounds": 1})
    lacking = _proposal(_tender(_cell("value", "120000 EUR")))
    gw = _model(lacking, COMPLETE, GOOD, COMPLETE)
    _read(curator, sales, levels)
    assert len(gw.calls) == 2  # one round, though something was wrong
    (x,) = levels.rows(Extraction)
    assert x.round == 1 and x.status == "done"
    assert json.loads(x.settings) == {"max_rounds": 1, "stop_when_unchanged": True}


# ---- picking the types (route.types) ---------------------------------------------------------

TENDER_ONLY: dict[str, Any] = {**PROPOSAL, "entries": PROPOSAL["entries"][:1]}
PICKED_TENDERS = {"types": [{"key": "tenders", "why": "A call for tenders."}]}


def _enum(call: dict[str, Any]) -> list[str]:
    schema = call["response_format"]["json_schema"]["schema"]
    found: list[str] = schema["properties"]["entries"]["items"]["properties"]["type"]["enum"]
    return found


def test_picking_the_types_first_reads_for_those_alone() -> None:
    gw = FakeGateway(_completion(PICKED_TENDERS), _completion(TENDER_ONLY), _completion(REVIEW))
    reading = _reading(
        route={"enabled": True, "max_tokens": 500},
        draft={"type_instructions": {"tenders": "The deadline is the day offers are due."}},
    )
    out = _round(gw, reading)
    route, draft, review = gw.calls
    picking = route["response_format"]["json_schema"]["schema"]["properties"]["types"]
    assert picking["items"]["properties"]["key"]["enum"] == ["tenders", "people"]
    assert (route["model"], route["max_tokens"]) == (SONNET, 500)
    assert route["system"].startswith("You decide which types of entries a document holds")
    assert "Fields: Deadline, Status, Value, Contacts" in route["user"]
    assert "The beginning of the document:" in route["user"]

    assert _enum(draft) == ["tenders"]
    assert "- tenders: Tender" in draft["user"] and "- people: Person" not in draft["user"]
    assert "  How to read it: The deadline is the day offers are due." in draft["user"]
    told = review["user"].split("not read for this time:")[1]
    assert "- people: Person" in told and "- tenders" not in told
    assert out["routed"] == {**PICKED_TENDERS, "by": "model"}
    assert (out["read_for"], out["widen"]) == (["tenders"], False)


def test_what_the_second_opinion_finds_of_a_type_left_out_widens_the_reading() -> None:
    found_more = {
        "verdict": "needs_changes",
        "issues": [{"entry": "Jane Doe", "field": "", "kind": "missing_entry",
                    "detail": "The contact Jane Doe should be a Person."}],
    }  # fmt: skip
    gw = FakeGateway(_completion(PICKED_TENDERS), _completion(TENDER_ONLY), _completion(found_more))
    assert _round(gw, _reading(route={"enabled": True}))["widen"] is True

    # Something missing of a type read for, or wrong in a value, does not widen it.
    from pipeline.extraction import Review, TypeSpec, widens

    people = [TypeSpec.model_validate(t) for t in _request().model_dump()["types"][1:]]
    for issue in (
        {"entry": "Website relaunch", "kind": "missing_entry", "detail": "A second tender."},
        {"entry": "Jane Doe", "kind": "wrong", "detail": "This person's email is wrong."},
    ):
        assert widens(Review.model_validate({"issues": [issue]}), people) is False


def test_picking_that_comes_to_nothing_reads_for_every_type() -> None:
    from pipeline.gateway import GatewayError

    for picked, why in (
        (GatewayError("The AI provider is busy", status=503), "The AI provider is busy"),
        (_completion({"types": []}), "No type was picked."),
    ):
        gw = FakeGateway(picked, _completion(PROPOSAL), _completion(REVIEW))
        out = _round(gw, _reading(route={"enabled": True}))
        assert _enum(gw.calls[1]) == ["tenders", "people"]
        assert out["routed"]["by"] == "all" and why in out["routed"]["why"]
        assert "not read for this time" not in gw.calls[2]["user"]


def test_a_later_round_reads_for_the_types_it_is_given() -> None:
    gw = FakeGateway(_completion(TENDER_ONLY), _completion(REVIEW))
    out = run_round(
        _request(routed=["people"]),
        store=FakeStore(),  # type: ignore[arg-type]
        config=_Config(),  # type: ignore[arg-type]
        gateway=gw,  # type: ignore[arg-type]
        session_factory=None,
        runtime=RUNTIME,
        trace="ext_1",
        actor="usr_1",
        reading=_reading(route={"enabled": True}),
    )
    assert len(gw.calls) == 2 and _enum(gw.calls[0]) == ["people"]
    assert out["routed"] is None and out["read_for"] == ["people"]


def test_a_reading_picks_its_types_once_and_reports_them(
    screens: Any, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _publish(api._ledger_factory, route={"enabled": True})
    lacking = _proposal(_tender(_cell("value", "120000 EUR")))
    mended = _proposal(_tender(_cell("deadline", "2026-03-31"), _cell("value", "120000 EUR")))
    gw = _model(PICKED_TENDERS, lacking, COMPLETE, mended, COMPLETE)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 5  # picking once, then two rounds of two calls
    assert "Which of these types" not in gw.calls[3]["user"]
    assert _enum(gw.calls[1]) == _enum(gw.calls[3]) == ["tenders"]
    (x,) = levels.rows(Extraction)
    assert json.loads(x.routed) == {**PICKED_TENDERS, "by": "model"}
    report = readings._report(curator, doc)
    assert report["routed"] == {
        "types": [{"key": "tenders", "name": "Tender", "why": "A call for tenders."}],
        "by": "model",
        "widened": False,
    }
    screens.sign_in(curator)
    shown = screens.page(f"/documents/{doc}")
    assert "<strong>Read for</strong>:" in shown
    assert "<li><strong>Tender</strong>: A call for tenders.</li>" in shown


def test_a_type_left_out_that_the_check_finds_is_read_for_next(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _publish(api._ledger_factory, route={"enabled": True})
    tender = _proposal(_tender(_cell("deadline", "2026-03-31"), _cell("value", "120000 EUR")))
    found_more = {
        "verdict": "needs_changes",
        "issues": [{"entry": "Jane Doe", "field": "", "kind": "missing_entry",
                    "detail": "Jane Doe is a person named as the contact."}],
    }  # fmt: skip
    gw = _model(PICKED_TENDERS, tender, found_more, GOOD, COMPLETE)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 5
    assert sorted(_enum(gw.calls[3])) == ["people", "tenders"]
    assert "not read for this time" not in gw.calls[4]["user"]
    routed = readings._report(curator, doc)["routed"]
    assert routed["widened"] is True and [t["key"] for t in routed["types"]] == ["tenders"]


# ---- the editor's routes -------------------------------------------------------------------


def test_the_editor_is_told_each_steps_kind_and_the_instructions_inherited(kb: Kb) -> None:
    registry = kb.client.get("/agents/registry", headers=kb.key).json()
    kinds = {t["type"]: t["category"] for t in registry["node_types"]}
    assert kinds["generate.draft"] == "generate" and kinds["check.trial_save"] == "check"
    assert set(kinds.values()) == {
        "input", "route", "context", "generate", "check", "loop", "output"
    }  # fmt: skip
    prompt = registry["prompts"]["extract_system"]
    assert prompt["value"] == prompt["default"]  # AI Management sets none
    changed = kb.client.patch(
        "/llm-prompts/extract_system", json={"value": "Mine."}, headers=kb.key
    )
    assert changed.status_code == 200, changed.text
    registry = kb.client.get("/agents/registry", headers=kb.key).json()
    assert registry["prompts"]["extract_system"]["value"] == "Mine."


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
    assert registry["prompts"]["extract_system"]["label"]
    draft_schema = next(t for t in registry["node_types"] if t["type"] == "generate.draft")
    assert draft_schema["config_schema"]["properties"]["model"]["x-widget"] == "model"

    told = call("GET", "/agents/reader").json()
    assert (told["revision"], told["published"]["number"]) == (1, 1)
    unknown = _graph(draft={"model": "a/model-a"})
    issues = call("POST", "/agents/reader/validate", {"graph": unknown}).json()["issues"]
    assert [i["code"] for i in issues] == ["unknown_model"]

    graph = _graph(draft={"model": "b/model-b", "max_tokens": "9000"}, route={"enabled": True})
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
        {"step": "route.types", "on": True},
    ]  # fmt: skip
    prompt = _graph(draft={"prompt": "Mine."})
    assert call("PUT", "/agents/reader/draft", {"graph": prompt, "revision": 2}).status_code == 200
    diff = call("GET", "/agents/reader/effective", source="draft").json()["diff_vs_prod"]
    assert diff == [{"target": "prompt.extract_system", "text": True}]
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
    assert v1["diff_vs_prod"] == [{"target": "prompt.extract_system", "text": True}]

    versions = call("GET", "/agents/reader/versions").json()["versions"]
    assert [v["number"] for v in versions] == [3, 2, 1]
    assert call("GET", f"/agents/reader/versions/{v2['id']}").json()["graph"] == _graph(
        draft={"prompt": "Mine."}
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
    assert reset.json()["draft"] == _graph(draft={"prompt": "Mine."})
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
