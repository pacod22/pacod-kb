"""Taking in a file of entries on screen (web/tables.py, web/routers/importing.py)."""

from __future__ import annotations

import re
from html import unescape
from typing import Any

import httpx
import pytest

from tests.levels_support import Levels, Person, Screens
from tests.test_web_entries import EVIL, _text

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "email", "label": "Email", "kind": "email"},
    {"key": "company", "label": "Company", "kind": "text"},
    {"key": "skills", "label": "Skills", "kind": "tags"},
    {"key": "about", "label": "About", "kind": "text", "long": True},
    {"key": "papers", "label": "Papers", "kind": "file"},
    {"key": "comments", "label": "Comments", "kind": "text"},
    {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"},
]
CSV = (
    "First Name;Last Name;E-mail Address;Organization;Notes\r\n"
    "Ada;Lovelace;ada@example.test;Analytical;first\r\n"
    "Alan;Turing;nonsense;Bletchley;\r\n"
)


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
def person(curator: Person, acme: str) -> str:
    body = {"name": "Person", "plural": "People", "title_label": "Name", "fields": FIELDS}
    return str(curator.ok("POST", f"/v1/spaces/{acme}/types", json=body)["id"])


def _send(
    screens: Screens, space: str, kind: str, csv: str | bytes, **form: Any
) -> httpx.Response:
    data = csv if isinstance(csv, bytes) else csv.encode()
    return screens.browser.post(
        f"/kb/spaces/{space}/entries/import", data={"type": kind, **form},
        files={"file": ("people.csv", data, "text/csv")}, headers={"HX-Request": "true"},
    )  # fmt: skip


def _chosen(html: str) -> dict[str, str]:
    """Where each column goes, as the form has it."""
    found = re.findall(r'<td[^>]*class="strong break">([^<]*)</td>.*?<select(.*?)</select>', html,
                       re.S)  # fmt: skip
    return {
        unescape(name): next(iter(re.findall(r'value="([^"]*)" selected', options)), "")
        for name, options in found
    }


def _form(html: str) -> dict[str, str]:
    names = re.findall(r'<select class="sm" id="column-\d+" name="(column\.\d+)"', html)
    (signature,) = re.findall(r'name="signature" value="(\w+)"', html)
    return {**dict(zip(names, _chosen(html).values(), strict=True)), "signature": signature}


def _titles(person: Person, space: str) -> list[str]:
    return [e["title"] for e in person.ok("GET", f"/v1/spaces/{space}/entries")["entries"]]


def test_a_file_is_taken_in(
    screens: Screens, curator: Person, sales: str, person: str
) -> None:
    screens.sign_in(curator)
    path = f"/{sales}/entries/import?type={person}"
    assert path in screens.page(f"/{sales}/entries?type={person}")
    assert "Import People" in _text(screens.page(path))
    r = _send(screens, sales, person, CSV)
    assert r.status_code == 200 and "<html" not in r.text
    assert _chosen(r.text) == {
        "First Name": "title", "Last Name": "title", "E-mail Address": "f.email",
        "Organization": "f.company", "Notes": "",
    }  # fmt: skip
    text = " ".join(unescape(re.sub(r"<[^>]+>", " ", r.text)).split())
    assert "2 to add" in text and "Ada Lovelace" in text
    assert "3 Alan Turing Email “nonsense”: This is an email address." in text
    assert "ada@example.test; nonsense" in text  # examples of what a column holds
    assert _titles(curator, sales) == []  # nothing yet
    # Another choice of columns, and then for good.
    form = {**_form(r.text), "column.1": "f.company", "column.3": ""}
    r = _send(screens, sales, person, CSV, **form)
    assert _chosen(r.text)["Last Name"] == "f.company"
    r = _send(screens, sales, person, CSV, **form, do="import")
    assert "2 added." in r.text and "What was left out" in r.text
    assert _titles(curator, sales) == ["Ada", "Alan"]
    (ada, _) = curator.ok("GET", f"/v1/spaces/{sales}/entries")["entries"]
    assert ada["values"] == {"email": "ada@example.test", "company": "Lovelace"}


def test_what_is_there_already(
    screens: Screens, curator: Person, sales: str, person: str
) -> None:
    screens.sign_in(curator)
    curator.writes(sales, person, "Ada Lovelace", company="Old")
    r = _send(screens, sales, person, CSV)
    text = _text(r.text)
    assert "1 to add" in text and "1 there already" in text
    form = {**_form(r.text), "existing": "update"}
    r = _send(screens, sales, person, CSV, **form)
    assert "1 to change" in _text(r.text) and 'value="update" checked' in r.text
    assert "1 added, 1 changed" in _send(screens, sales, person, CSV, **form, do="import").text
    r = _send(screens, sales, person, CSV, **form)
    assert "2 stay the same" in _text(r.text) and re.search(r'id="import-go" disabled', r.text)


def test_columns_chosen_for_one_file_are_not_those_of_another(
    screens: Screens, curator: Person, sales: str, person: str
) -> None:
    screens.sign_in(curator)
    form = _form(_send(screens, sales, person, CSV).text)
    other = "Skills,Name\nred; blue,Ada\n"
    r = _send(screens, sales, person, other, **form)
    assert _chosen(r.text) == {"Skills": "f.skills", "Name": "title"}
    # Not chosen at all, or for something that is not there.
    form = {**_form(r.text), "column.1": "f.papers"}
    r = _send(screens, sales, person, other, **form, do="import")
    assert "Choose which column is the name" in r.text and "Import</button>" not in r.text
    assert _chosen(r.text)["Name"] == "" and _titles(curator, sales) == []


def test_an_owners_own_fields_are_taken_in_at_their_place(
    screens: Screens, curator: Person, sales: str, person: str
) -> None:
    screens.sign_in(curator)
    r = _send(screens, curator.private(), person, CSV)
    assert _chosen(r.text)["Notes"] == "f.notes" and "Not here:" not in r.text
    # Elsewhere nothing goes there, nor into what is alike: others would see it.
    r = _send(screens, sales, person, CSV.replace("Notes", "Remarks"))
    assert _chosen(r.text)["Remarks"] == "" and "Not here: Notes." in _text(r.text)


@pytest.mark.parametrize(
    ("data", "says"),
    [
        (b"", "nothing in this file"), (b"\n \n,,\n", "nothing in this file"),
        (b"Name\n", "only one line"), (b"PK\x03\x04 and so on", "Save it as CSV"),
        (b"Name\n\0\0", "not a CSV file"), (b"x" * 5_000_001, "too large"),
        (b"Name\n" + b"Ada\n" * 2001, "2001 rows"), (b",".join([b"x"] * 101) + b"\nx", "columns"),
        (b'Name\n"' + b"x" * 200_000, "line 2 is wrong"),
    ],
)  # fmt: skip
def test_a_file_that_is_no_table(
    screens: Screens, curator: Person, sales: str, person: str, data: bytes, says: str
) -> None:
    screens.sign_in(curator)
    r = _send(screens, sales, person, data, do="import")
    assert r.status_code == 200 and says in r.text and 'role="alert"' in r.text
    assert _titles(curator, sales) == []


def test_without_a_file(screens: Screens, curator: Person, sales: str, person: str) -> None:
    screens.sign_in(curator)
    r = screens.post(f"/{sales}/entries/import", type=person)
    assert r.status_code == 200 and "The file" in _text(r.text)


def test_only_who_writes_there_takes_in(
    screens: Screens, levels: Levels, curator: Person, sales: str, person: str
) -> None:
    viewer = levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))
    screens.sign_in(viewer)
    assert "entries/import" not in screens.page(f"/{sales}/entries?type={person}")
    assert screens.get(f"/{sales}/entries/import?type={person}").status_code == 403
    assert _send(screens, sales, person, CSV, do="import").status_code == 403
    other = levels.workspace(curator, curator.tree()["organisations"][0]["id"], "Other")
    assert _send(screens, other, person, CSV, do="import").status_code == 404
    screens.sign_in(curator)
    for kind in ("typ_nothing", "", "x"):
        assert _send(screens, sales, kind, CSV).status_code == 404, kind
    curator.ok("DELETE", f"/v1/types/{person}")
    assert _send(screens, sales, person, CSV).status_code == 404
    for space in (sales, other):
        assert _titles(curator, space) == []


def test_kb_api_refuses(
    screens: Screens, curator: Person, sales: str, person: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    from web import tables
    from web.routers import importing

    screens.sign_in(curator)
    wrong = [{"title": "Ada", "cells": {"nothing": "x"}}]
    monkeypatch.setattr(tables, "rows", lambda *_: wrong)
    r = _send(screens, sales, person, "Name\nAda\n")
    assert r.status_code == 200 and "There is no field" in r.text
    assert importing.tables is tables


def test_what_a_file_says_is_only_text(
    screens: Screens, curator: Person, sales: str, person: str
) -> None:
    screens.sign_in(curator)
    evil = EVIL.replace('"', '""')
    csv = f'Name,"{evil}",Email\n"{evil}","{evil}","{evil}"\n'
    r = _send(screens, sales, person, csv)
    assert "<script>" not in r.text and "{{ 7*7 }}" in r.text and "&lt;script&gt;" in r.text
    r = _send(screens, sales, person, csv, **{**_form(r.text), "column.1": "f.company"})
    assert "<script>" not in r.text
    r = _send(screens, sales, person, csv, **_form(r.text), do="import")
    assert "<script>" not in r.text and "1 added" in r.text
