"""The reader's search_passages (pipeline/agents/registry.py, kb_api/reading_tools.py): off
unless a version switches it on; then the vector store's passages of the other documents and the
entries of the reading's scope, never the document read nor what lies outside the scope."""

from __future__ import annotations

import json
from typing import Any

import pytest

from kb_api.db import Document
from kb_api.reading_tools import DEFAULT_TOOLS, KB_TOOLS
from pipeline import api
from pipeline.agents import store
from pipeline.agents.registry import SLOTS, adopted_graph, registry_payload
from tests import test_kb_api_extracting as readings
from tests.levels_support import Levels, Person
from tests.reading_support import call, turn
from tests.test_kb_api_agents import DRAFTS
from tests.test_kb_api_entries import PAPERS
from tests.test_kb_api_extracting import FINISH, _model, _read
from tests.test_reading_agent import _graph, _publish

# kb-api's fixtures: an organisation, its curator, a workspace, people and tenders.
acme, curator, sales, kinds = readings.acme, readings.curator, readings.sales, readings.kinds
SECRET = "nightingale"
ASK = call("search_passages", query="the website budget")


def _searches(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> list[dict[str, Any]]:
    """The keyword arguments of kb-api's searches of the pipeline."""
    seen: list[dict[str, Any]] = []
    search = levels.service.pipeline.search

    async def _seen(*args: Any, **kwargs: Any) -> Any:
        seen.append(kwargs)
        return await search(*args, **kwargs)

    monkeypatch.setattr(levels.service.pipeline, "search", _seen)
    return seen


def _passages(answer: dict[str, Any]) -> list[dict[str, Any]]:
    """The passages of search_passages' answer, out of their fence."""
    fenced = str(answer["passages"])
    inside = fenced.split("\n", 1)[1].rsplit("\n", 1)[0]
    found: list[dict[str, Any]] = json.loads(inside)
    return found


def test_it_is_off_unless_switched_on(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    assert next(s for s in SLOTS if s.id == "passages").default_on is False
    assert "search_passages" in KB_TOOLS and "search_passages" not in DEFAULT_TOOLS
    assert {"id": "passages", "type": "tool.search_passages", "enabled": False, "config": {}} in (
        adopted_graph()["nodes"]
    )
    slot = next(s for s in registry_payload()["slots"] if s["id"] == "passages")
    assert (slot["required"], slot["default_on"]) == (False, False)
    searches = _searches(levels, monkeypatch)
    gw = _model(turn(ASK), turn(FINISH))
    _read(curator, sales, levels)
    offered = {t["function"]["name"] for t in gw.turns()[0]["tools"]}
    assert "search_passages" not in offered and "find_entries" in offered
    (refused,) = readings._answers(gw, 1, "search_passages")
    assert refused["error"] == "There is no tool “search_passages”."
    assert all(s.get("keyword", True) for s in searches)


def test_a_draft_saved_before_it_was_there_shows_it_off(levels: Levels) -> None:
    ledger = api._ledger_factory
    graph = adopted_graph()
    graph["nodes"] = [n for n in graph["nodes"] if n["id"] != "passages"]
    store.save_draft(ledger, graph, store.reader(ledger)["revision"], actor="usr_admin")
    shown = store.reader(ledger)["draft"]["nodes"]
    assert {"id": "passages", "type": "tool.search_passages", "enabled": False, "config": {}} in (
        shown
    )


def test_switched_on_it_finds_the_passages_of_the_reading_s_scope(
    levels: Levels, curator: Person, acme: str, sales: str, kinds: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    labs = levels.workspace(curator, acme, "Labs")
    curator.has(sales, "The website budget is 120000 EUR, approved in March.", "budget.md")
    curator.has(acme, "The website budget of every workspace is set by the board.", "board.md")
    curator.has(labs, f"The website budget of the {SECRET} project.", "labs.md")
    levels.settle()
    _publish(api._ledger_factory, passages={"enabled": True})
    searches = _searches(levels, monkeypatch)
    gw = _model(turn(ASK), turn(FINISH))
    _read(curator, sales, levels)
    offered = {t["function"]["name"] for t in gw.turns()[0]["tools"]}
    assert "search_passages" in offered
    (answer,) = readings._answers(gw, 1, "search_passages")
    found = _passages(answer)
    names = {x["of"]["name"]: x for x in found if "document" in x["of"]}
    assert set(names) == {"budget.md", "board.md"}  # neither the one read nor Labs'
    assert names["budget.md"]["of"]["where"] == "here"
    assert names["board.md"]["of"]["where"] == "the organisation space “Acme”"
    assert "120000 EUR, approved" in names["budget.md"]["passage"]
    assert all(isinstance(x["similarity"], float) for x in found)
    assert SECRET not in json.dumps(answer)
    (asked,) = [s for s in searches if s.get("keyword") is False]
    assert not asked.get("for_ai")  # the reader's own fence marks it, as its other tools'


def test_a_passage_of_something_gone_since_is_left_out(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    gone = curator.has(sales, "The website budget is 120000 EUR.", "budget.md")
    levels.settle()
    _publish(api._ledger_factory, passages={"enabled": True})
    search = levels.service.pipeline.search

    async def _deleted_meanwhile(*args: Any, **kwargs: Any) -> Any:
        hits = await search(*args, **kwargs)
        if kwargs.get("keyword") is False:
            assert hits
            levels.set(Document, gone, status="erasing")
        return hits

    monkeypatch.setattr(levels.service.pipeline, "search", _deleted_meanwhile)
    gw = _model(turn(ASK), turn(FINISH))
    _read(curator, sales, levels)
    (answer,) = readings._answers(gw, 1, "search_passages")
    assert answer["found"] == 0 and "passages" not in answer


def test_an_empty_query_is_refused(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _publish(api._ledger_factory, passages={"enabled": True})
    gw = _model(turn(call("search_passages", query=" ")), turn(FINISH))
    _read(curator, sales, levels)
    (answer,) = readings._answers(gw, 1, "search_passages")
    assert answer["error"] == "Say what to look for."


def test_the_graph_helper_knows_the_step() -> None:
    graph = _graph(passages={"enabled": True})
    assert next(n for n in graph["nodes"] if n["id"] == "passages")["enabled"] is True


def test_of_an_entry_s_files_only_those_of_a_field_meant_for_agents(
    levels: Levels, curator: Person, acme: str, sales: str, kinds: dict[str, str]
) -> None:
    supplier = curator.makes_type(acme, PAPERS, DRAFTS, name="Supplier")
    one = curator.writes(sales, supplier, "Ann")["id"]
    for field, text in (("papers", "the website budget"), ("drafts", f"the {SECRET} budget")):
        file = {"file": (f"{field}.md", f"# {field}\n\nAbout {text}.\n".encode())}
        curator.ok("POST", f"/v1/entries/{one}/files", files=file, data={"field": field})
    levels.settle()
    _publish(api._ledger_factory, passages={"enabled": True})
    gw = _model(turn(ASK), turn(FINISH))
    _read(curator, sales, levels)
    (answer,) = readings._answers(gw, 1, "search_passages")
    names = {x["of"]["name"] for x in _passages(answer) if "document" in x["of"]}
    assert "papers" in names and "drafts" not in names  # by their titles
    assert SECRET not in json.dumps(answer)


def test_of_a_private_space_only_what_its_owner_had_read_in_advanced_mode(
    levels: Levels, acme: str, kinds: dict[str, str]
) -> None:
    """A document added there otherwise may have been kept from AI on purpose."""
    ann = levels.person("ann", "kb.org_member", *levels.at())
    mine = ann.private()
    assert ann.add(mine, f"The website budget, {SECRET}.", "basic.md").status_code == 202
    levels.settle()
    _publish(api._ledger_factory, passages={"enabled": True})
    _model(turn(FINISH))
    _read(ann, mine, levels, "The website budget plan, read before.", "plan.md")
    gw = _model(turn(ASK), turn(FINISH))
    _read(ann, mine, levels)
    (answer,) = readings._answers(gw, 1, "search_passages")
    names = {x["of"]["name"] for x in _passages(answer) if "document" in x["of"]}
    assert names == {"plan.md"}
    assert SECRET not in json.dumps(answer)
