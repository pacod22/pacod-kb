"""The MCP tool search_passages: the vector store, as agents get to search it."""

from __future__ import annotations

import json
from typing import Any

import pytest

from kb_api.db import Document
from tests.levels_support import Agent, Levels, Person
from tests.test_kb_api_entries import CITY

SECRET = "nightingale"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(acme, CITY, name="Supplier")


@pytest.fixture()
def robot(levels: Levels, sales: str) -> Agent:
    """An agent of the workspace."""
    return levels.agent(levels.at(workspace=sales))


def _asked(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> list[Any]:
    """The bodies of the searches kb-api sends the pipeline."""
    asked: list[Any] = []
    request = levels.service.pipeline.http.request

    async def _seen(method: str, path: str, **kwargs: Any) -> Any:
        if path == "/query":
            asked.append(kwargs["json"])
        return await request(method, path, **kwargs)

    monkeypatch.setattr(levels.service.pipeline.http, "request", _seen)
    return asked


def test_the_passages_nearest_in_meaning(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    one = curator.writes(sales, supplier, "Ann", city="Graz")["id"]
    curator.writes(sales, supplier, f"The {SECRET}", city="Graz")
    paper = curator.has(sales, "The plan for Graz.", "plan.md")
    levels.settle()
    curator.publishes(sales, items=[one, paper])
    asked = _asked(levels, monkeypatch)
    said = robot.ask("search_passages", query="Graz")
    (body,) = asked
    assert body["keyword"] is False
    assert body["wrap_untrusted"] is True
    found = {x["of"]["title"]: x for x in said["passages"]}
    assert set(found) == {"Ann", "plan.md"}
    assert found["Ann"]["of"]["id"] == one
    assert found["plan.md"]["of"]["category"] == "Documents"
    assert all(isinstance(x["similarity"], float) for x in said["passages"])
    similarities = [x["similarity"] for x in said["passages"]]
    assert similarities == sorted(similarities, reverse=True)
    assert "Graz" in found["Ann"]["text"]
    assert SECRET not in json.dumps(said)
    assert robot.ask("get", id=found["plan.md"]["of"]["id"])["title"] == "plan.md"


def test_narrowed_to_a_category(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    curator.writes(sales, supplier, "Ann", city="Graz")
    curator.has(sales, "The plan for Graz.", "plan.md")
    levels.settle()
    curator.publishes(sales)
    said = robot.ask("search_passages", query="Graz", category="Suppliers")
    assert [x["of"]["title"] for x in said["passages"]] == ["Ann"]
    said = robot.ask("search_passages", query="Graz", category="Documents")
    assert [x["of"]["title"] for x in said["passages"]] == ["plan.md"]


def test_at_most_as_many_as_asked(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    for name in ("Ann", "Bea", "Cid"):
        curator.writes(sales, supplier, name, city="Graz")
    levels.settle()
    curator.publishes(sales)
    assert len(robot.ask("search_passages", query="Graz", limit=2)["passages"]) == 2


def test_what_is_kept_out_of_the_vector_store_is_found_by_its_words_alone(
    levels: Levels, curator: Person, sales: str, robot: Agent
) -> None:
    r = curator.add(sales, "The okapi plan for Graz.", "okapi.md", vectors="false")
    assert r.status_code == 202, r.text
    levels.settle()
    assert levels.rows(Document)[0].vectors is False
    curator.publishes(sales)
    assert robot.ask("search_passages", query="okapi")["passages"] == []
    assert robot.finds("okapi") == ["okapi.md"]


def test_a_passage_of_something_that_was_not_asked_for(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    curator.writes(sales, supplier, "Ann", city="Graz")
    levels.settle()
    curator.publishes(sales)
    search = levels.service.pipeline.search

    async def _more(*args: Any, **kwargs: Any) -> Any:
        hits = await search(*args, **kwargs)
        other = {**hits[0], "text": SECRET}
        return [{**other, "project": "elsewhere"}, {**other, "source_id": "elsewhere"}, *hits]

    monkeypatch.setattr(levels.service.pipeline, "search", _more)
    said = robot.ask("search_passages", query="Graz")
    assert [x["of"]["title"] for x in said["passages"]] == ["Ann"]
    assert SECRET not in json.dumps(said)
