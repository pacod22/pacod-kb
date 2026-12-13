"""A space as one file on screen, and such a file taken in (web/routers/exporting.py)."""

from __future__ import annotations

import json
import re
from datetime import date
from typing import Any

import httpx
import pytest

from tests.levels_support import Levels, Person, Screens
from tests.test_web_entries import EVIL, _text, _worked_out

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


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
def north(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme, "North")


@pytest.fixture()
def supplier(curator: Person, sales: str) -> str:
    city = {"key": "city", "label": "City", "kind": "text"}
    see = {"key": "see", "label": "See also", "kind": "link"}
    return curator.makes_type(sales, city, see, name="Supplier")


def _send(screens: Screens, space: str, data: bytes, **form: Any) -> httpx.Response:
    return screens.browser.post(
        f"/kb/spaces/{space}/import", data=form,
        files={"file": ("sales.json", data, "application/json")}, headers={"HX-Request": "true"},
    )  # fmt: skip


def _titles(person: Person, space: str) -> list[str]:
    out = []
    for kind in person.ok("GET", f"/v1/spaces/{space}/types")["types"]:
        found = person.ok("GET", f"/v1/spaces/{space}/entries", params={"type": kind["id"]})
        out += [e["title"] for e in found["entries"]]
    return sorted(out)


def test_a_space_goes_out_and_into_another_on_screen(
    screens: Screens, curator: Person, sales: str, north: str, supplier: str
) -> None:
    bolt = curator.writes(sales, supplier, "Bolt", city="Sofia")
    curator.writes(sales, supplier, "Nut", see=[bolt["id"]])
    screens.sign_in(curator)
    assert f'href="/kb/spaces/{sales}/export"' in screens.page(f"/{sales}")
    page = screens.page(f"/{sales}/export")
    assert f'href="/kb/spaces/{sales}/export/file"' in page
    assert f'hx-post="/kb/spaces/{sales}/import"' in page

    got = screens.get(f"/{sales}/export/file")
    assert got.status_code == 200 and got.headers["content-type"] == "application/json"
    disposition = got.headers["content-disposition"]
    assert disposition == f'attachment; filename="sales-{date.today()}.json"'
    file = got.json()
    assert file["format"] == "pacod-kb space"
    assert sorted(e["title"] for e in file["entries"]) == ["Bolt", "Nut"]

    looked = _send(screens, north, got.content)
    assert looked.status_code == 200
    text = _text(f"<main>{looked.text}</main>")
    assert "2 to add" in text and "Suppliers made here as suppliers" in text
    assert "Exported from Sales on " in text
    assert _titles(curator, north) == []  # not before it is told to

    done = _send(screens, north, got.content, do="import")
    assert "2 added." in _text(f"<main>{done.text}</main>")
    assert _titles(curator, north) == ["Bolt", "Nut"]
    again = _send(screens, north, got.content)
    assert "2 there already" in _text(f"<main>{again.text}</main>")
    assert 'id="import-go" disabled' in again.text


def test_what_is_left_out_is_said(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    file = curator.ok("GET", f"/v1/spaces/{sales}/export")
    file["entries"][0]["values"]["city"] = ["not", "text"]
    file["entries"].append({**file["entries"][0], "id": "ent_x", "family": "", "title": "",
                            "values": {}})  # fmt: skip
    own = curator.private()
    screens.sign_in(curator)
    looked = _send(screens, own, json.dumps(file).encode())
    table = looked.text.split("What is left out")[1].split("<tbody>")[1]
    rows = re.findall(r"<tr>(.*?)</tr>", table, re.S)
    said = [" ".join(re.sub(r"<[^>]+>", " ", r).split()) for r in rows]
    assert said == [
        "Bolt Supplier City This is a text.",
        "— Supplier all of it Title: This has 1 to 200 characters.",
    ]


def test_a_file_that_is_not_an_export_is_said_to_be_one(
    screens: Screens, curator: Person, sales: str, north: str, supplier: str
) -> None:
    file = curator.ok("GET", f"/v1/spaces/{sales}/export")
    screens.sign_in(curator)
    for data, said in (
        (b"Name;City\r\nBolt;Sofia\r\n", "This is not a file that a space was exported as."),
        (b'{"format": "something"}', "This is not a file that a space was exported as."),
        (json.dumps({**file, "version": 2}).encode(), "exported by another version"),
        (json.dumps({**file, "types": [{"id": "x"}]}).encode(), "(types.0.key: Field required)"),
    ):
        answer = _send(screens, north, data)
        assert answer.status_code == 200 and said in answer.text, answer.text
    assert _titles(curator, north) == []


def test_only_those_who_define_the_types_move_a_space(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    file = json.dumps(curator.ok("GET", f"/v1/spaces/{sales}/export")).encode()
    editor = levels.person("editor", "kb.ws_editor", *levels.at(workspace=sales))
    screens.sign_in(editor)
    assert "/export" not in screens.page(f"/{sales}")
    assert screens.get(f"/{sales}/export").status_code == 403
    assert screens.get(f"/{sales}/export/file").status_code == 403
    assert _send(screens, sales, file).status_code == 403
    # Their own private space they do.
    own = editor.private()
    assert f'href="/kb/spaces/{own}/export"' in screens.page(f"/{own}")
    assert "1 to add" not in _send(screens, own, file).text  # it has no entries
    assert "Suppliers" in _send(screens, own, file).text


def test_hostile_text_stays_text(
    screens: Screens, curator: Person, sales: str, north: str
) -> None:
    field = {"key": "a", "label": EVIL[:60], "kind": "text"}
    kind = curator.makes_type(sales, field, name=EVIL[:59])
    curator.writes(sales, kind, EVIL, a=EVIL)
    file = curator.ok("GET", f"/v1/spaces/{sales}/export")
    file["entries"][0]["values"]["a"] = [EVIL]
    file["space"]["name"] = EVIL
    screens.sign_in(curator)
    for do in ("", "import"):
        page = _send(screens, north, json.dumps(file).encode(), do=do).text
        assert "<script>alert" not in page and not _worked_out(_text(f"<main>{page}</main>"))
        assert EVIL[:20] in _text(f"<main>{page}</main>")
