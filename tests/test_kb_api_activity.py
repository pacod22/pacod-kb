"""What kb-api adds to the pipeline's log (pipeline/tracing.py), and kb's admins read of it
(kb_api/activity.py): AI agents' tool calls, people's searches, a reading's checks."""

from __future__ import annotations

import functools
from typing import Any

import pytest

from kb_api.db import Entry, Extraction, Space
from kb_api.pipeline_client import Run
from tests.levels_support import Agent, Levels, Person
from tests.reading_support import call, turn
from tests.test_kb_api_extracting import CONTACT, FINISH, JANE, TENDER, _model, _read
from tests.test_kb_api_extracting import kinds as kinds  # noqa: F401 - a fixture
from tests.test_kb_api_extracting import sales as sales  # noqa: F401 - a fixture

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

SECRET = "nightingale"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def admin(levels: Levels) -> Person:
    return levels.person("admin", "kb.admin")


@pytest.fixture()
def robot(levels: Levels, acme: str) -> Agent:
    return levels.agent(levels.at())


def _runs(admin: Person, **params: Any) -> list[dict[str, Any]]:
    runs: list[dict[str, Any]] = admin.ok("GET", "/v1/activity", params=params)["runs"]
    return runs


def _steps(admin: Person, run_id: str) -> list[dict[str, Any]]:
    steps: list[dict[str, Any]] = admin.ok("GET", f"/v1/activity/{run_id}")["steps_list"]
    return steps


def _full(admin: Person, run_id: str, step_id: int) -> dict[str, Any]:
    full: dict[str, Any] = admin.ok("GET", f"/v1/activity/{run_id}/steps/{step_id}")
    return full


def _published(levels: Levels, curator: Person, acme: str) -> str:
    thing = curator.makes_type(acme, {"key": "city", "label": "City", "kind": "text"})
    entry = curator.writes(acme, thing, f"Ann {SECRET}", city="Graz")
    levels.settle()
    curator.publishes(acme)
    return str(entry["id"])


def test_an_agents_tool_call_is_logged_with_what_it_asked_and_got(
    levels: Levels, acme: str, curator: Person, admin: Person, robot: Agent
) -> None:
    entry = _published(levels, curator, acme)
    robot.ask("get", id=entry)
    (run,) = _runs(admin, kind="agent_tool")
    assert run["title"] == "get" and run["agent"] == robot.sub and run["status"] == "ok"
    (step,) = _steps(admin, run["id"])
    assert step["kind"] == "tool" and step["name"] == "get"
    full = _full(admin, run["id"], step["id"])
    assert entry in full["request"] and "Graz" in full["response"]


def test_an_agents_search_holds_the_pipelines_search(
    levels: Levels, acme: str, curator: Person, admin: Person, robot: Agent
) -> None:
    _published(levels, curator, acme)
    robot.ask("search", query=SECRET)
    (run,) = _runs(admin, kind="agent_tool")
    assert [(x["kind"], x["name"]) for x in _steps(admin, run["id"])] == [
        ("rag", "search"),
        ("tool", "search"),
    ]


def test_erasing_an_entry_blanks_what_an_agent_was_told_of_it(
    levels: Levels, acme: str, curator: Person, admin: Person, robot: Agent
) -> None:
    entry = _published(levels, curator, acme)
    robot.ask("get", id=entry)
    robot.ask("catalogue")
    assert curator.call("DELETE", f"/v1/entries/{entry}").status_code == 202
    levels.settle()
    for run in _runs(admin, kind="agent_tool"):
        (step,) = _steps(admin, run["id"])
        full = _full(admin, run["id"], step["id"])
        if step["name"] == "get":
            assert step["erased"] and "Graz" not in str(full) and SECRET not in str(full)
        else:  # the catalogue named the space, which is still there
            assert not step["erased"]


def test_erasing_an_entry_the_pipeline_never_had_reaches_the_log(
    levels: Levels, acme: str, admin: Person, robot: Agent
) -> None:
    (space,) = [s for s in levels.rows(Space) if s.id == acme]
    entry_id = "ent_" + "7" * 20  # never indexed: the pipeline has no document of it
    run = Run.new("tool", "agent_tool", title="get", agent=robot.sub)
    told = {"kind": "tool", "name": "get", "response": SECRET,
            "refs": [{"project": space.project, "external_id": entry_id}]}  # fmt: skip
    worker, portal = levels.service.worker, levels.client.portal
    assert portal is not None
    portal.call(functools.partial(worker._pipeline.record, run, [told], finish=True))
    gone = Entry(id=entry_id, doc_id=None)
    assert portal.call(worker._erase_text, gone, space.project) is None
    (step,) = _steps(admin, run.id)
    assert step["erased"] and SECRET not in str(_full(admin, run.id, step["id"]))


def test_a_deleted_agent_leaves_runs_that_name_nobody(
    levels: Levels, acme: str, curator: Person, admin: Person, robot: Agent
) -> None:
    _published(levels, curator, acme)
    robot.ask("search", query=SECRET)
    assert levels.kb.post(f"/people/{robot.sub}/erase").status_code == 200
    (run,) = _runs(admin, kind="agent_tool")
    assert run["agent"] == "deleted-user" and run["title"] is None
    for step in _steps(admin, run["id"]):
        assert step["erased"] and SECRET not in str(_full(admin, run["id"], step["id"]))


def test_a_persons_search_is_a_run_of_its_own(
    levels: Levels, acme: str, curator: Person, admin: Person
) -> None:
    curator.has(acme, f"The {SECRET} sings.")
    curator.found(SECRET)
    (run,) = _runs(admin, kind="search")
    assert run["actor"] == curator.sub and run["title"] == SECRET
    assert [x["kind"] for x in _steps(admin, run["id"])] == ["rag"]


def test_a_reading_is_one_run_with_its_checks(
    levels: Levels,
    curator: Person,
    admin: Person,
    sales: str,  # noqa: F811
    kinds: dict[str, str],  # noqa: F811
) -> None:
    _model(
        turn(call("find_entries", query="Jane Doe")),
        turn(TENDER, JANE, CONTACT, call("check")),
        turn(FINISH),
    )
    _read(curator, sales, levels)
    (x,) = levels.rows(Extraction)
    (run,) = _runs(admin, kind="entry_reading")
    assert run["id"] == x.id and run["title"] == "tender.md" and run["status"] == "ok"
    assert run["actor"] == curator.sub and run["level"] is True
    # Each turn of the model, each tool it called, and what was decided at the end.
    assert [(s["kind"], s["name"]) for s in _steps(admin, x.id)] == [
        ("llm", "entry_extraction"),
        ("tool", "find_entries"),
        ("llm", "entry_extraction"),
        ("tool", "put_entry"),
        ("tool", "put_entry"),
        ("tool", "link"),
        ("tool", "check"),
        ("llm", "entry_extraction"),
        ("tool", "finish"),
        ("decision", "saved"),
        ("decision", "made: Website relaunch"),
        ("decision", "made: Jane Doe"),
        ("decision", "linked: Website relaunch › contacts → Jane Doe"),
    ]


def test_only_kbs_admins_read_the_log(
    levels: Levels, acme: str, curator: Person, admin: Person
) -> None:
    curator.has(acme, f"The {SECRET} sings.")
    curator.found(SECRET)
    assert curator.call("GET", "/v1/activity").status_code == 403
    assert _runs(admin)
    # kb-ui's own key reaches none of a level's runs.
    assert levels.kb.get("/traces").json()["runs"] == []


def test_erasing_a_read_document_blanks_its_reading(
    levels: Levels,
    curator: Person,
    admin: Person,
    sales: str,  # noqa: F811
    kinds: dict[str, str],  # noqa: F811
) -> None:
    _model(turn(TENDER, JANE, CONTACT), turn(FINISH))
    doc = _read(curator, sales, levels)
    assert curator.call("DELETE", f"/v1/documents/{doc}").status_code == 202
    levels.settle()
    (run,) = _runs(admin, kind="entry_reading")
    assert run["title"] is None  # the file's name
    steps = _steps(admin, run["id"])
    assert len(steps) == 10  # two turns, four tools, the saving and three decisions
    for step in steps:
        full = str(_full(admin, run["id"], step["id"]))
        assert step["erased"] and "jane@acme.example" not in full and "ACME GmbH" not in full
