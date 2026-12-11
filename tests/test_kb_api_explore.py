"""What a person may read, seen as a whole (kb_api/explore.py), and entries by their days."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api import explore
from kb_api.fields import Definition
from tests.levels_support import Levels, Person
from tests.test_kb_api_entries import _code, _retype

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "from", "label": "From", "kind": "date"},
    {"key": "to", "label": "To", "kind": "date"},
    {"key": "see", "label": "See also", "kind": "link"},
    {"key": "mine", "label": "Mine", "kind": "link", "shown_to": "owner"},
    {"key": "when", "label": "When", "kind": "date", "shown_to": "owner"},
]
TYPE = {"name": "Meeting", "plural": "Meetings", "fields": FIELDS, "ends": "to"}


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
def viewer(levels: Levels, sales: str) -> Person:
    return levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def meeting(curator: Person, acme: str) -> str:
    return str(curator.ok("POST", f"/v1/spaces/{acme}/types", json=TYPE)["id"])


def _days(person: Person, first: str, last: str, **more: Any) -> list[tuple[str, str, str]]:
    found = person.ok("GET", "/v1/calendar", params={"first": first, "last": last, **more})
    return [(e["title"], e["first"], e["last"]) for e in found["entries"]]


def _graph(person: Person, **about: str) -> tuple[list[str], list[tuple[str, str]]]:
    found = person.ok("GET", "/v1/graph", params=about)
    titles = {n["id"]: n["title"] for n in found["nodes"]}
    assert len(titles) == len(found["nodes"])
    return list(titles.values()), [
        (titles[x["source"]], titles[x["target"]]) for x in found["links"]
    ]


# ---- days -------------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("named", "values", "span"),
    [
        ({}, {"from": "2026-03-01"}, ("2026-03-01", "2026-03-01")),
        ({}, {"from": "2026-03-01", "to": "2026-03-05"}, ("2026-03-01", "2026-03-01")),
        ({"ends": "to"}, {"from": "2026-03-01", "to": "2026-03-05"},
         ("2026-03-01", "2026-03-05")),
        ({"ends": "to"}, {"from": "2026-03-01"}, ("2026-03-01", "2026-03-01")),
        # It ends before it begins: someone mistyped one of them.
        ({"ends": "to"}, {"from": "2026-03-01", "to": "2026-02-05"},
         ("2026-03-01", "2026-03-01")),
        ({"ends": "to"}, {"to": "2026-03-05"}, None),
        ({"starts": "to"}, {"from": "2026-03-01", "to": "2026-03-05"},
         ("2026-03-05", "2026-03-05")),
        ({"ends": "from"}, {"from": "2026-03-05", "to": "2026-03-01"},
         ("2026-03-01", "2026-03-05")),
        ({}, {}, None),
    ],
)  # fmt: skip
def test_the_days_of_an_entry(
    kb: Any, named: dict[str, str], values: dict[str, str], span: Any
) -> None:
    of = Definition.model_validate({**TYPE, "ends": "", **named})
    assert of.span("workspace", values) == span


def test_a_day_that_only_the_owner_sees(kb: Any) -> None:
    of = Definition.model_validate({**TYPE, "starts": "when", "ends": ""})
    values = {"from": "2026-03-01", "when": "2026-04-01"}
    assert of.span("private", values) == ("2026-04-01", "2026-04-01")
    assert of.span("workspace", values) == ("2026-03-01", "2026-03-01")


@pytest.mark.parametrize(
    ("wrong", "said"),
    [
        ({"starts": "see"}, "starts: “see” is no date field"),
        ({"ends": "gone"}, "ends: “gone” is no date field"),
        ({"board_by": "from"}, "board_by: “from” is no choice field"),
        ({"starts": "to", "ends": "to"}, "starts and ends name the same field"),
        ({"views": ["chart"]}, "views.0"),
    ],
)
def test_a_type_that_names_the_wrong_field(
    curator: Person, acme: str, wrong: dict[str, Any], said: str
) -> None:
    r = curator.post(f"/v1/spaces/{acme}/types", {**TYPE, **wrong})
    assert r.status_code == 422 and said in r.json()["error"]["message"]


def test_a_new_types_fields_by_their_number(curator: Person, acme: str) -> None:
    """On screen a new field has no key yet."""
    body = {
        "name": "Trip", "plural": "Trips", "board_by": "#0", "starts": "#2", "ends": "#1",
        "fields": [
            {"label": "How", "kind": "choice", "choices": ["Train"]},
            {"label": "Back", "kind": "date"}, {"label": "Out", "kind": "date"},
        ],
    }  # fmt: skip
    made = curator.ok("POST", f"/v1/spaces/{acme}/types", json=body)
    assert (made["board_by"], made["starts"], made["ends"]) == ("how", "out", "back")
    for nothing in ("#3", "#x", "#"):
        assert _code(curator.post(f"/v1/spaces/{acme}/types", {**body, "starts": nothing})) == (
            422, "bad_definition",
        )


def test_the_calendar(
    levels: Levels, curator: Person, viewer: Person, acme: str, sales: str, meeting: str
) -> None:
    curator.writes(sales, meeting, "Long", **{"from": "2026-01-20", "to": "2026-03-10"})
    curator.writes(sales, meeting, "March", **{"from": "2026-03-31"})
    curator.writes(sales, meeting, "April", **{"from": "2026-04-01"})
    curator.writes(sales, meeting, "Some day")
    curator.writes(acme, meeting, "All of us", **{"from": "2026-03-02"})
    own = curator.writes(curator.private(), meeting, "Mine", **{"when": "2026-03-03"})
    plain = curator.makes_type(sales, name="Note")
    curator.writes(sales, plain, "Nothing")

    march = ("2026-03-01", "2026-03-31")
    long = ("Long", "2026-01-20", "2026-03-10")
    last = ("March", "2026-03-31", "2026-03-31")
    assert _days(viewer, *march) == [long, last]
    assert _days(curator, *march) == [long, ("All of us", "2026-03-02", "2026-03-02"), last]
    assert _days(curator, *march, space=sales) == [long, last]
    # Only its owner goes by a date only they see; and only when the type names no other.
    assert curator.entry(own["id"])["values"] == {"when": "2026-03-03"}
    assert "Mine" not in str(_days(curator, "2000-01-01", "2099-01-01"))
    r = curator.call("GET", "/v1/calendar", params={"first": "x", "last": "2026-01-01"})
    assert r.status_code == 422

    def _listed(**params: Any) -> list[str]:
        found = viewer.ok("GET", f"/v1/spaces/{sales}/entries", params=params)
        assert found["total"] == len(found["entries"])
        return [e["title"] for e in found["entries"]]

    days = {"first": march[0], "last": march[1]}
    assert _listed(type=meeting, sort="from", **days) == ["Long", "March"]
    assert _listed(type=meeting, q="mar", **days) == ["March"]
    assert _listed(type=plain, **days) == []
    assert len(_listed(type=meeting)) == 4


def test_the_calendar_when_the_type_changes(
    curator: Person, acme: str, sales: str, meeting: str
) -> None:
    curator.writes(sales, meeting, "Long", **{"from": "2026-01-20", "to": "2026-03-10"})
    hidden = [{**f, "hidden": f["key"] == "from"} for f in FIELDS]
    _retype(curator, acme, meeting, *hidden)  # the date it went by is no longer used
    assert _days(curator, "2000-01-01", "2099-01-01") == [("Long", "2026-03-10", "2026-03-10")]


def test_a_shared_type_keeps_its_views(
    levels: Levels, curator: Person, viewer: Person, sales: str
) -> None:
    """Of the fields it names, those only an owner sees are gone."""
    own = viewer.private()
    body = {**TYPE, "starts": "when", "views": ["timeline", "graph"]}
    kind = viewer.ok("POST", f"/v1/spaces/{own}/types", json=body)["id"]
    made = viewer.writes(own, kind, "Talk", **{"from": "2026-03-01"})
    proposal = viewer.ok("POST", "/v1/proposals", json={"source": made["id"], "space": sales})
    path = f"/v1/proposals/{proposal['proposals'][0]}"
    copy = curator.ok("POST", f"{path}/approve", json={"revision": 1})["id"]
    of = curator.entry(copy)["type"]
    assert (of["starts"], of["ends"], of["views"]) == ("", "to", ["timeline", "graph"])
    assert _days(curator, "2026-03-01", "2026-03-01") == [("Talk", "2026-03-01", "2026-03-01")]


# ---- links ------------------------------------------------------------------------------------


def test_the_graph_shows_what_one_may_read(
    levels: Levels, curator: Person, viewer: Person, acme: str, sales: str, meeting: str
) -> None:
    own = curator.private()
    wide = curator.writes(acme, meeting, "Wide")
    secret = curator.writes(own, meeting, "Nightingale")
    b = curator.writes(sales, meeting, "B", see=[wide["id"], secret["id"]])
    curator.writes(sales, meeting, "A", see=[b["id"]])
    curator.writes(sales, meeting, "Alone")
    curator.saves(secret, mine=[wide["id"]])

    titles, links = _graph(curator)
    assert titles == ["A", "B", "Nightingale", "Wide"]
    assert sorted(links) == [("A", "B"), ("B", "Nightingale"), ("B", "Wide"),
                             ("Nightingale", "Wide")]  # fmt: skip
    r = viewer.call("GET", "/v1/graph")
    assert "ightingale" not in r.text and "Wide" not in r.text and secret["id"] not in r.text
    assert _graph(viewer) == (["A", "B"], [("A", "B")])
    assert r.json()["alone"] == 1 and r.json()["left_out"] == 0
    assert {x["by"] for x in r.json()["links"]} == {"See also"}

    # Around one entry; alone, it is still there.
    assert _graph(viewer, entry=b["id"]) == (["A", "B"], [("A", "B")])
    assert viewer.get("/v1/graph", entry=secret["id"]).status_code == 404
    lonely = curator.writes(own, meeting, "Lonely")
    assert _graph(curator, entry=lonely["id"]) == (["Lonely"], [])


def test_a_part_of_the_graph(
    curator: Person, acme: str, sales: str, meeting: str
) -> None:
    other = curator.makes_type(
        acme, {"key": "in", "label": "In", "kind": "link"}, name="Talk"
    )
    a = curator.writes(acme, meeting, "A")
    b = curator.writes(sales, meeting, "B", see=[a["id"]])
    talk = curator.writes(sales, other, "Talk", **{"in": [b["id"]]})
    curator.writes(acme, meeting, "C", see=[a["id"]])
    titles, links = _graph(curator, space=sales)
    assert titles == ["A", "B", "Talk"] and len(links) == 2
    found = curator.ok("GET", "/v1/graph", params={"type": "talks"})
    assert [(n["title"], n["chosen"]) for n in found["nodes"]] == [("B", False), ("Talk", True)]
    assert _graph(curator, space=acme, type="talks") == ([], [])
    # Two steps from the one it is about, and no more.
    assert _graph(curator, entry=talk["id"])[0] == ["A", "B", "Talk"]


def test_a_field_no_longer_used_links_nothing(
    curator: Person, acme: str, sales: str, meeting: str
) -> None:
    a = curator.writes(sales, meeting, "A")
    curator.writes(sales, meeting, "B", see=[a["id"]])
    assert len(_graph(curator)[1]) == 1
    _retype(curator, acme, meeting, *({**f, "hidden": f["key"] == "see"} for f in FIELDS))
    assert _graph(curator) == ([], [])


def test_a_graph_that_is_too_large(
    curator: Person, sales: str, meeting: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(explore, "GRAPH_MAX", 3)
    ids = [curator.writes(sales, meeting, f"N{i}")["id"] for i in range(5)]
    hub = curator.writes(sales, meeting, "Hub", see=ids)
    found = curator.ok("GET", "/v1/graph")
    assert len(found["nodes"]) == 3 and found["left_out"] == 3
    assert "Hub" in [n["title"] for n in found["nodes"]] and len(found["links"]) == 2
    found = curator.ok("GET", "/v1/graph", params={"entry": ids[4]})
    assert {"Hub", "N4"} <= {n["title"] for n in found["nodes"]} and hub


# ---- how much is where ------------------------------------------------------------------------


def test_how_much_is_where(
    levels: Levels, curator: Person, viewer: Person, acme: str, sales: str, meeting: str
) -> None:
    gone = curator.writes(sales, meeting, "Gone")
    curator.writes(sales, meeting, "B")
    curator.writes(acme, meeting, "Wide")
    curator.has(sales, "Barley.")
    viewer.private()
    curator.call("DELETE", f"/v1/entries/{gone['id']}")
    found = {x["space"]: x for x in viewer.ok("GET", "/v1/overview")["spaces"]}
    assert set(found) == {sales, viewer.private()}
    assert found[sales]["documents"] == 1
    assert found[sales]["types"] == [
        {
            "id": meeting, "key": "meetings", "name": "Meetings", "icon": "tag", "entries": 1,
            "published": 0,
        }
    ]  # fmt: skip
    assert found[viewer.private()] == {
        "space": viewer.private(), "types": [], "documents": 0, "documents_published": 0,
    }  # fmt: skip
    assert acme in {x["space"] for x in curator.ok("GET", "/v1/overview")["spaces"]}
