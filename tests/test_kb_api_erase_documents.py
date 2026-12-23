"""Several documents of a space erased at once, each by itself."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api.db import Document
from tests.levels_support import Levels, Person


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _at_pipeline(levels: Levels, space: str) -> list[dict[str, Any]]:
    project = next(x.project for x in levels.rows() if x.id == space)
    with levels.kb.as_kb_api():
        r = levels.kb.get("/documents", project=project)
    found: list[dict[str, Any]] = r.json()["documents"] if r.status_code == 200 else []
    return found


def test_the_chosen_ones_are_erased_and_the_others_said_why(
    levels: Levels, curator: Person, sales: str
) -> None:
    larks = curator.has(sales, "The lark sings.", "larks.md")
    robins = curator.has(sales, "The robin sings.", "robins.md")
    busy = curator.has(sales, "The thrush sings.", "thrush.md")
    kept = curator.has(sales, "The wren sings.", "wren.md")
    elsewhere = curator.has(curator.private(), "Mine.", "mine.md")
    levels.set(Document, busy, status="sending")
    rows = {d["id"]: d for d in curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]}
    assert {i: r["may_erase"] for i, r in rows.items()} == {
        larks: True, robins: True, busy: False, kept: True,
    }  # fmt: skip

    chosen = [larks, robins, larks, busy, elsewhere, "doc_none"]
    told = curator.ok("POST", f"/v1/spaces/{sales}/documents/erase", json={"documents": chosen})
    assert told["erased"] == [
        {"id": larks, "name": "larks.md"},
        {"id": robins, "name": "robins.md"},
    ]
    assert [(r["id"], r["code"]) for r in told["refused"]] == [
        (busy, "busy"), (elsewhere, "not_found"), ("doc_none", "not_found"),
    ]  # fmt: skip
    levels.set(Document, busy, status="ok")
    levels.settle()
    listed = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert sorted(d["name"] for d in listed) == ["thrush.md", "wren.md"]
    assert len(_at_pipeline(levels, sales)) == 2
    assert curator.ok("GET", f"/v1/documents/{elsewhere}")["status"] == "ok"


def test_who_may_erase_several(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.has(sales, "The lark sings.", "larks.md")
    viewer = levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))
    (row,) = viewer.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert row["may_erase"] is False
    path = f"/v1/spaces/{sales}/documents/erase"
    assert viewer.post(path, {"documents": [doc]}).status_code == 403
    for bad in ([], ["x"] * 501):
        assert curator.post(path, {"documents": bad}).status_code == 422, len(bad)
    assert curator.ok("GET", f"/v1/documents/{doc}")["status"] == "ok"
