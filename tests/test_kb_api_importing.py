"""Many entries at once, from rows of plain text (kb_api/importing.py)."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api.db import Audit, Entry
from kb_api.fields import KINDS
from kb_api.importing import ROWS_MAX
from tests.levels_support import PG_URL, Levels, Person

pytestmark = pytest.mark.parametrize(
    "kb",
    [
        "filesystem",
        pytest.param(
            "postgres",
            marks=pytest.mark.skipif(not PG_URL, reason="KB_TEST_PG_URL is not set"),
        ),
    ],
    indirect=True,
)

FIELDS: list[dict[str, Any]] = [
    {"key": "email", "label": "Email", "kind": "email"},
    {"key": "city", "label": "City", "kind": "text"},
    {"key": "staff", "label": "Staff", "kind": "number"},
    {"key": "since", "label": "Since", "kind": "date"},
    {"key": "until", "label": "Until", "kind": "date"},
    {"key": "status", "label": "Status", "kind": "choice", "choices": ["Open", "Won"]},
    {"key": "vip", "label": "VIP", "kind": "yes_no"},
    {"key": "site", "label": "Site", "kind": "web"},
    {"key": "phone", "label": "Phone", "kind": "phone"},
    {"key": "fee", "label": "Fee", "kind": "money"},
    {"key": "skills", "label": "Skills", "kind": "tags"},
    {"key": "about", "label": "About", "kind": "text", "long": True},
    {"key": "see", "label": "See also", "kind": "link"},
    {"key": "boss", "label": "Boss", "kind": "link", "to": ["others"]},
    {"key": "papers", "label": "Papers", "kind": "file"},
    {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"},
]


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
    return curator.makes_type(acme, *FIELDS, name="Supplier")


def _row(title: str, **cells: str) -> dict[str, Any]:
    return {"title": title, "cells": cells}


def _import(
    person: Person, space: str, kind: str, *rows: dict[str, Any], **more: Any
) -> list[tuple[str, str]]:
    """What became of each row: what, and its title."""
    return [(x["what"], x["title"]) for x in _told(person, space, kind, *rows, **more)["rows"]]


def _told(person: Person, space: str, kind: str, *rows: dict[str, Any], **more: Any) -> Any:
    body = {"type": kind, "rows": list(rows), **more}
    return person.ok("POST", f"/v1/spaces/{space}/import", json=body)


def _there(person: Person, space: str, kind: str) -> dict[str, dict[str, Any]]:
    found = person.ok("GET", f"/v1/spaces/{space}/entries", params={"type": kind})
    return {e["title"]: e for e in found["entries"]}


def _read(
    person: Person, space: str, kind: str, key: str, *cells: str
) -> list[Any]:
    """What each of the *cells* of one column is taken for; what is left out as an exception's
    text would say it."""
    rows = [_row(f"{n}", **{key: cell}) for n, cell in enumerate(cells)]
    told = _told(person, space, kind, *rows)["rows"]
    there = _there(person, space, kind)
    return [
        f"! {x['left_out'][key]}" if key in x["left_out"] else there[x["title"]]["values"].get(key)
        for x in told
    ]


# ---- what becomes of the rows ----------------------------------------------------------------


def test_rows_become_entries(
    levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    told = _told(
        curator, sales, supplier,
        _row(" Bolt  Ltd ", city="Sofia", staff=" 12 ", email="", since="  "), _row("Nut"),
    )  # fmt: skip
    assert told == {
        "counts": {"add": 2},
        "rows": [
            {"what": "add", "title": "Bolt Ltd", "left_out": {}},
            {"what": "add", "title": "Nut", "left_out": {}},
        ],
    }
    there = _there(curator, sales, supplier)
    assert there["Bolt Ltd"]["values"] == {"city": "Sofia", "staff": "12"}
    assert there["Nut"]["values"] == {} and there["Nut"]["created_by"]["sub"] == curator.sub
    levels.settle()  # searches find them like any other
    assert _there(curator, sales, supplier)["Nut"]["search"] == "ready"
    assert [a.action for a in levels.rows(Audit)].count("entry.added") == 2


def test_first_what_would_happen(
    levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    rows = [_row("Bolt", city="Varna"), _row("Nut"), _row("")]
    before = len(levels.rows(Audit))
    told = _told(curator, sales, supplier, *rows, dry=True, existing="update")
    assert told["counts"] == {"change": 1, "add": 1, "wrong": 1}
    assert [e.title for e in levels.rows(Entry)] == ["Bolt"]
    assert _there(curator, sales, supplier)["Bolt"]["values"] == {"city": "Sofia"}
    assert len(levels.rows(Audit)) == before
    # And that is what happens.
    assert _told(curator, sales, supplier, *rows, existing="update") == told


def test_what_is_there_already(curator: Person, sales: str, supplier: str) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia", staff="5")
    rows = [_row("bolt", city="Varna"), _row("Nut"), _row("NUT")]
    assert [x for x, _ in _import(curator, sales, supplier, *rows)] == ["skip", "add", "skip"]
    assert _there(curator, sales, supplier)["Bolt"]["version"] == 1
    # It gets what the row says, and keeps what the row does not say.
    told = _import(curator, sales, supplier, *rows, existing="update")
    assert [x for x, _ in told] == ["change", "same", "change"]
    there = _there(curator, sales, supplier)
    assert there["bolt"]["values"] == {"city": "Varna", "staff": "5"}
    assert there["bolt"]["version"] == 2 and set(there) == {"bolt", "NUT"}
    again = _import(curator, sales, supplier, rows[0], rows[2], existing="update")
    assert [x for x, _ in again] == ["same", "same"]
    assert _there(curator, sales, supplier)["bolt"]["version"] == 2


def test_people_who_share_a_name(curator: Person, sales: str, supplier: str) -> None:
    rows = [
        _row("Ada", email="ada@one.test", city="One"),
        _row("Ada", email="ada@two.test", city="Two"),
        _row("Bob", email="ada@one.test"),  # and those who share an address
    ]
    assert [x for x, _ in _import(curator, sales, supplier, *rows)] == ["add"] * 3
    more = [
        _row("Ada", email="ADA@two.test", city="Zwei"), _row("Ada", email="ada@three.test"),
        _row("Bob", city="Three"),
    ]  # fmt: skip
    told = _import(curator, sales, supplier, *more, existing="update")
    assert [x for x, _ in told] == ["change", "add", "change"]
    found = curator.ok("GET", f"/v1/spaces/{sales}/entries", params={"type": supplier})
    cities = {e["values"]["email"].casefold(): e["values"].get("city") for e in found["entries"]
              if e["title"] == "Ada"}  # fmt: skip
    assert cities == {"ada@one.test": "One", "ada@two.test": "Zwei", "ada@three.test": None}


def test_only_this_space_and_type_count_as_there(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    other = curator.makes_type(acme, *FIELDS, name="Other")
    curator.writes(acme, supplier, "Bolt")
    curator.writes(sales, other, "Bolt")
    gone = curator.writes(sales, supplier, "Bolt")
    curator.ok("DELETE", f"/v1/entries/{gone['id']}")
    assert _import(curator, sales, supplier, _row("Bolt")) == [("add", "Bolt")]


def test_a_row_without_what_it_needs(curator: Person, sales: str) -> None:
    fields = [{**FIELDS[0], "required": True}, FIELDS[1]]
    kind = curator.makes_type(sales, *fields, name="Deal")
    told = _told(
        curator, sales, kind,
        _row("Fine", email="a@example.test"), _row("Wrong", email="nonsense"),
        _row("None"), _row("  ", email="a@example.test"), _row("x" * 201, email="a@b.test"),
        _row("Last", email="b@example.test"),
    )  # fmt: skip
    assert [x["what"] for x in told["rows"]] == ["add", "wrong", "wrong", "wrong", "wrong", "add"]
    assert told["rows"][1]["left_out"] == {"email": "“nonsense”: This is an email address."}
    assert told["rows"][2]["left_out"] == {"email": "This is needed."}
    assert set(told["rows"][3]["left_out"]) == set(told["rows"][4]["left_out"]) == {"title"}
    assert set(_there(curator, sales, kind)) == {"Fine", "Last"}


def test_a_cell_that_cannot_be_read_is_left_out(
    curator: Person, sales: str, supplier: str
) -> None:
    (told,) = _told(
        curator, sales, supplier, _row("Bolt", city="Sofia", staff="many", since="soon")
    )["rows"]
    assert told["what"] == "add" and set(told["left_out"]) == {"staff", "since"}
    assert told["left_out"]["staff"].startswith("“many”: This is a number")
    assert _there(curator, sales, supplier)["Bolt"]["values"] == {"city": "Sofia"}
    # What an entry has stays as it is then.
    _import(curator, sales, supplier, _row("Bolt", city="x" * 501), existing="update")
    assert _there(curator, sales, supplier)["Bolt"]["values"] == {"city": "Sofia"}


def test_what_is_refused_altogether(curator: Person, sales: str, supplier: str) -> None:
    def _refused(*rows: dict[str, Any], **more: Any) -> tuple[int, str]:
        body = {"type": supplier, "rows": list(rows), **more}
        r = curator.call("POST", f"/v1/spaces/{sales}/import", json=body)
        return r.status_code, r.json().get("error", {}).get("code", "")

    # Fields that are not there: files come later, and an owner's own are in private spaces.
    for key in ("nothing", "papers", "notes", "title"):
        assert _refused({"title": "Bolt", "cells": {key: "x"}}) == (422, "bad_field"), key
    assert _refused(_row("Bolt"), type="typ_nothing") == (422, "bad_type")
    assert _refused(*[_row("Bolt")] * (ROWS_MAX + 1))[0] == 422
    assert _refused(_row("Bolt"), existing="erase")[0] == 422
    curator.ok("DELETE", f"/v1/types/{supplier}")
    assert _refused(_row("Bolt")) == (422, "bad_type")


def test_the_most_rows_there_can_be(curator: Person, sales: str, supplier: str) -> None:
    rows = [_row(f"Supplier {n}", city="Sofia", skills="a; b") for n in range(ROWS_MAX)]
    assert _told(curator, sales, supplier, *rows)["counts"] == {"add": ROWS_MAX}


# ---- what the cells say ----------------------------------------------------------------------


LEFT_OUT, TWO_WAYS = object(), object()

CELLS: dict[str, dict[str, Any]] = {
    "staff": {
        "12": "12", "-3": "-3", "12.5": "12.5", "12,5": "12.5", "1,250.50": "1250.5",
        "1.250,50": "1250.5", "1 250 000": "1250000", "1 250,5": "1250.5",
        "1'250.5": "1250.5", "1,250,000": "1250000", "1.250.000": "1250000",
        "0.125": "0.125", "0,125": "0.125", "1250.125": "1250.125", "12.50": "12.5",
        "1,250": TWO_WAYS, "1.250": TWO_WAYS, "1,25,0": LEFT_OUT, "twelve": LEFT_OUT,
        "1.2.3": LEFT_OUT,
    },
    "since": {
        "2026-03-31": "2026-03-31", "2026/3/1": "2026-03-01", "31.3.2026": "2026-03-31",
        "31. 3. 2026": "2026-03-31", "2026-03-31 10:15": "2026-03-31",
        "2026-03-31T10:15:00Z": "2026-03-31", "31 March 2026": "2026-03-31",
        "Mar 31, 2026": "2026-03-31", "31-Mar-2026": "2026-03-31", "5/5/2026": "2026-05-05",
        "3/4/2026": TWO_WAYS, "3-4-2026": TWO_WAYS, "31.2.2026": LEFT_OUT, "1.1.26": LEFT_OUT,
        "soon": LEFT_OUT, "2026": LEFT_OUT, "May 2026": LEFT_OUT,
    },
    "until": {"3/4/2026": "2026-04-03", "31/12/2026 8:00": "2026-12-31",
              "31-12-2026": "2026-12-31"},
    "status": {"Open": "Open", " open ": "Open", "WON": "Won", "lost": LEFT_OUT},
    "vip": {"yes": True, "X": True, "1": True, "TRUE": True, "no": False, "0": False,
            "maybe": LEFT_OUT},
    "site": {"https://a.test/b": "https://a.test/b", "www.a.test": "https://www.a.test",
             "a.test/b?c=d": "https://a.test/b?c=d", "a site": LEFT_OUT, "javascript:x": LEFT_OUT},
    "email": {"a@example.test": "a@example.test", "mailto:a@example.test": "a@example.test",
              "a@b@c": LEFT_OUT},
    "phone": {"'+359 88 123": "+359 88 123", "none": LEFT_OUT},
    "fee": {
        "1250 EUR": {"amount": "1250", "currency": "EUR"},
        "€1,250.50": {"amount": "1250.5", "currency": "EUR"},
        "1,250 usd": {"amount": "1250", "currency": "USD"},
        "£ 1.250": {"amount": "1250", "currency": "GBP"},
        "EUR 1250,5": {"amount": "1250.5", "currency": "EUR"},
        "BGN -5": {"amount": "-5", "currency": "BGN"},
        "1250": LEFT_OUT, "EUR": LEFT_OUT, "a lot of EUR": LEFT_OUT, "€5 $": LEFT_OUT,
    },
    "skills": {"a, b": ["a", "b"], "a; b;A": ["a", "b"], "a\nb": ["a", "b"], " ; ": None},
    "about": {"One.\r\n\r\nTwo.": "One.\n\nTwo.", "'quoted'": "'quoted'"},
    "city": {"New\nYork": "New York", "=1+1": "=1+1"},
}  # fmt: skip


@pytest.mark.parametrize("key", list(CELLS))
def test_what_cells_say(curator: Person, sales: str, supplier: str, key: str) -> None:
    cases = CELLS[key]
    read = _read(curator, sales, supplier, key, *cases)
    for (cell, wanted), found in zip(cases.items(), read, strict=True):
        if wanted is LEFT_OUT:
            assert isinstance(found, str) and found.startswith("! "), (cell, found)
        elif wanted is TWO_WAYS:
            assert "in two ways" in str(found), (cell, found)
        else:
            assert found == wanted, (cell, found)
    assert set(CELLS) | {"see", "boss", "papers", "notes"} == {f["key"] for f in FIELDS}


def test_a_column_of_dates_tells_how_they_are_written(
    curator: Person, sales: str, supplier: str
) -> None:
    assert _read(curator, sales, supplier, "since", "3/4/2026", "12/31/2026") == [
        "2026-03-04", "2026-12-31",
    ]  # fmt: skip
    # One that tells both ways tells nothing of the others.
    assert _read(
        curator, curator.private(), supplier, "since", "3/4/2026", "12/31/2026", "31/12/2026"
    ) == ["! “3/4/2026”: This can be read in two ways. Write it like 2026-03-31.",
          "2026-12-31", "2026-12-31"]  # fmt: skip


def test_links_go_by_titles(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    other = curator.makes_type(acme, {"key": "x", "label": "X", "kind": "text"}, name="Other")
    ids = {
        name: curator.writes(space, kind, title)["id"]
        for name, space, kind, title in (
            ("ada", sales, other, "Ada"), ("both", sales, other, "Ada; Bob"),
            ("bob", acme, other, "Bob"), ("twin", sales, other, "Twin"),
            ("far twin", acme, other, "Twin"), ("cy", acme, other, "Cy"),
            ("other cy", levels.workspace(curator, acme, "Else"), other, "Cy"),
            ("plain", sales, supplier, "Plain"),
        )
    }  # fmt: skip
    hidden = levels.person("hidden", "kb.org_member", *levels.at())
    hidden.writes(hidden.private(), other, "Hidden")

    rows = {
        "One": "ada", "Several": "Ada;bob\nPlain", "Whole": "ADA;  bob", "Near": "Twin",
        "Two": "Cy", "None": "Nobody", "Some": "Ada; Nobody", "Hidden one": "Hidden",
        "To one before": "One", "To itself": "To itself",
    }  # fmt: skip
    told = _told(
        curator, sales, supplier, *[_row(title, see=cell) for title, cell in rows.items()]
    )["rows"]
    there = _there(curator, sales, supplier)
    found = {t: [x["id"] for x in there[t]["links"].get("see", [])] for t in rows}
    assert found["One"] == [ids["ada"]] and found["Whole"] == [ids["both"]]
    assert found["Several"] == [ids["ada"], ids["bob"], ids["plain"]]
    assert found["Near"] == [ids["twin"]] and found["To one before"] == [there["One"]["id"]]
    left_out = {x["title"]: x["left_out"]["see"] for x in told if x["left_out"]}
    assert left_out["Two"] == "“Cy”: There is more than one “Cy”."
    assert set(left_out) == {"Two", "None", "Some", "Hidden one", "To itself"}
    for title in ("None", "Some", "Hidden one"):
        assert "to lead to." in left_out[title] and not found[title], title
    # Only where the field may lead to, and never to itself.
    told = _told(
        curator, sales, supplier, _row("Plain", boss="Plain"), _row("One", boss="ada"),
        _row("To itself", see="To itself", city="Sofia"), existing="update",
    )["rows"]  # fmt: skip
    assert "to lead to." in told[0]["left_out"]["boss"] and told[1]["what"] == "change"
    assert told[2]["what"] == "wrong" and "itself" in told[2]["left_out"]["see"]
    there = _there(curator, sales, supplier)
    assert [x["title"] for x in there["One"]["links"]["boss"]] == ["Ada"]
    assert there["To itself"]["links"] == {} and there["To itself"]["values"] == {}


def test_every_kind_of_field_is_tried_here(kb: Any) -> None:
    assert {f["kind"] for f in FIELDS} == set(KINDS)
