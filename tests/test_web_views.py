"""How the UI shows entries: boards, calendars, timelines and glossaries, and all that one may
read in one picture (web/routers/explore.py)."""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime, timedelta
from html import unescape
from typing import Any

import httpx
import pytest

from tests.levels_support import Levels, Person, Screens
from tests.test_web_entries import EVIL, _text, _titles, _type

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "status", "label": "Status", "kind": "choice", "choices": ["Idea", "Done"]},
    {"key": "size", "label": "Size", "kind": "choice", "choices": ["Small", "Large"]},
    {"key": "asked", "label": "Asked", "kind": "date"},
    {"key": "from", "label": "From", "kind": "date", "in_lists": True},
    {"key": "to", "label": "To", "kind": "date"},
    {"key": "line", "label": "Line", "kind": "text"},
    {"key": "text", "label": "Text", "kind": "text", "long": True},
    {"key": "see", "label": "See also", "kind": "link"},
]
JOB: dict[str, Any] = {
    "name": "Job", "plural": "Jobs", "fields": FIELDS, "starts": "from", "ends": "to",
    "views": ["table", "cards", "board", "calendar", "timeline", "glossary", "graph"],
}  # fmt: skip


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
    levels.person("viewer", "kb.org_member", *levels.at())
    return levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def job(curator: Person, acme: str) -> str:
    return _define(curator, acme)


def _define(person: Person, space: str, **more: Any) -> str:
    return str(person.ok("POST", f"/v1/spaces/{space}/types", json={**JOB, **more})["id"])


def _shown(screens: Screens, space: str, kind: str, view: str, query: str = "") -> str:
    return screens.page(f"/{space}/entries?type={kind}&view={view}{query}")


def _columns(html: str) -> list[tuple[str, list[str]]]:
    """A board: its columns, with the titles in them."""
    found = re.findall(r'<section class="board-column"[^>]*>(.*?)</section>', html, re.S)
    titles = re.compile(r'class="strong break" href="[^"]+" draggable="false">([^<]*)<')
    return [(_heading(x), [unescape(t) for t in titles.findall(x)]) for x in found]


def _heading(html: str) -> str:
    (name,) = re.findall(r'<span class="break">([^<]*)</span> <span class="small muted">', html)
    return unescape(name)


def _days(html: str) -> dict[str, list[str]]:
    """A month: what is on those of its days that have something on them."""
    cells = re.findall(r"<td.*?</td>", html, re.S)
    named = re.compile(r'class="on-day"[^>]*>(?:<svg.*?</svg> )?([^<]*)<')
    found = {
        re.findall(r'datetime="([^"]+)"', cell)[0]: [unescape(x) for x in named.findall(cell)]
        for cell in cells
    }
    return {day: titles for day, titles in found.items() if titles}


def _data(html: str) -> list[Any]:
    """What the pictures of a page are drawn from."""
    found = re.findall(r'<script type="application/json"[^>]*>(.*?)</script>', html, re.S)
    return [json.loads(x) for x in found]


# ---- the views of a list ---------------------------------------------------------------------


def test_the_views_a_type_has(screens: Screens, curator: Person, sales: str, job: str) -> None:
    screens.sign_in(curator)
    page = screens.page(f"/{sales}/entries?type={job}")
    for name in ("Table", "Cards", "Board", "Calendar", "Timeline", "Glossary", "Links"):
        assert name in _text(page), name
    assert f'href="/kb/spaces/explore/links?space={sales}&amp;type=jobs"' in page
    # One it does not have, or that needs fields it has not got, is not there.
    bare = _define(curator, sales, name="Bare", plural="Bares", fields=[FIELDS[5]], starts="",
                   ends="")  # fmt: skip
    for view in ("board", "calendar", "timeline", "graph", "nonsense"):
        page = _shown(screens, sales, bare, view)
        assert "board-column" not in page and "<table class=\"month" not in page, view
    assert "Board" not in _text(page) and "Glossary" in _text(page)


def test_a_type_is_shown_first_as_it_says(
    screens: Screens, curator: Person, sales: str
) -> None:
    kind = _define(curator, sales, views=["board", "table"])
    curator.writes(sales, kind, "Bolt")
    screens.sign_in(curator)
    assert "board-column" in screens.page(f"/{sales}/entries?type={kind}")
    # One that only the pictures of Explore show starts with what else there is.
    kind = _define(curator, sales, name="Other", plural="Others", views=["graph", "cards"])
    assert "Others" in screens.page(f"/{sales}/entries?type={kind}")


def test_a_board(screens: Screens, curator: Person, sales: str, job: str) -> None:
    for title, status in (("Bolt", "Done"), ("Acorn", "Done"), ("Nut", "Idea"), ("Nail", "")):
        curator.writes(sales, job, title, status=status)
    screens.sign_in(curator)
    page = _shown(screens, sales, job, "board")
    assert _columns(page) == [
        ("Idea", ["Nut"]), ("Done", ["Acorn", "Bolt"]), ("None", ["Nail"]),
    ]  # fmt: skip
    # A filter, and words, keep to it.
    assert _columns(_shown(screens, sales, job, "board", "&q=acorn"))[1] == ("Done", ["Acorn"])
    # Columns can go by another choice.
    sized = _define(curator, sales, name="Sized", plural="Sized", board_by="size")
    curator.writes(sales, sized, "Oak", size="Large", status="Idea")
    assert _columns(_shown(screens, sales, sized, "board")) == [("Small", []), ("Large", ["Oak"])]


def test_a_card_is_moved(screens: Screens, curator: Person, sales: str, job: str) -> None:
    made = curator.writes(sales, job, "Bolt", status="Idea", line="stays", size="Small")
    screens.sign_in(curator)
    here = f"type={job}&view=board&q=bolt"
    page = _shown(screens, sales, job, "board", "&q=bolt")
    assert unescape(re.findall(r'action="([^"]+/move[^"]+)"', page)[0]) == (
        f"/kb/spaces/{sales}/entries/move?type={job}&q=bolt&view=board&sort=title"
    )
    r = screens.post(f"/{sales}/entries/move?{here}", entry=made["id"], to="Done")
    assert (r.status_code, r.headers["location"]) == (303, f"/kb/spaces/{sales}/entries?{here}")
    now = curator.entry(made["id"])
    assert now["values"] == {"status": "Done", "line": "stays", "size": "Small"}
    assert (now["version"], now["title"]) == (2, "Bolt")
    # Out of all columns, and with the version as it is by now.
    screens.done(f"/{sales}/entries/move?{here}", entry=made["id"], to="")
    assert curator.entry(made["id"])["values"] == {"line": "stays", "size": "Small"}
    r = screens.post(f"/{sales}/entries/move?{here}", entry=made["id"], to="Nowhere")
    assert r.status_code == 422 and "Status: " in _text(r.text)


def test_only_who_writes_moves_cards(
    screens: Screens, levels: Levels, curator: Person, viewer: Person, sales: str, acme: str,
    job: str,
) -> None:  # fmt: skip
    made = curator.writes(sales, job, "Bolt", status="Idea")
    hidden = curator.writes(levels.workspace(curator, acme, "Other"), job, "Nut", status="Idea")
    screens.sign_in(viewer)
    page = _shown(screens, sales, job, "board")
    assert _columns(page)[0] == ("Idea", ["Bolt"])
    assert "draggable=\"true\"" not in page and "/entries/move" not in page
    query = f"?type={job}&view=board"

    def _move(space: str, entry: str) -> httpx.Response:
        return screens.post(f"/{space}/entries/move{query}", entry=entry, to="Done")

    assert _move(sales, made["id"]).status_code == 403
    assert _move(sales, hidden["id"]).status_code == 404
    assert _move(sales, "../../x").status_code == 404
    for entry in (made, hidden):
        assert curator.entry(entry["id"])["version"] == 1
    # An entry of another space than the one named, and of a type that has no board.
    screens.sign_in(curator)
    assert _move(acme, made["id"]).status_code == 404
    bare = _define(curator, sales, name="Bare", plural="Bares", fields=[FIELDS[5]], starts="",
                   ends="", views=["table"])  # fmt: skip
    assert _move(sales, curator.writes(sales, bare, "Plain")["id"]).status_code == 404


def test_a_column_that_is_no_longer_offered(
    screens: Screens, curator: Person, sales: str
) -> None:
    kind = _define(curator, sales)
    made = curator.writes(sales, kind, "Bolt", status="Done")
    (of,) = curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
    fields = [{**FIELDS[0], "choices": ["Idea", "Won"], "required": True}, *FIELDS[1:]]
    changed = {"definition": {**JOB, "fields": fields}, "version": of["version"]}
    curator.ok("PUT", f"/v1/types/{kind}", json=changed)
    screens.sign_in(curator)
    page = _shown(screens, sales, kind, "board")
    assert _columns(page) == [("Idea", []), ("Won", []), ("Done", ["Bolt"])]
    # Nothing is put there any more, nor out of all columns.
    assert re.findall(r'data-choice="(\w+)" data-open', page) == ["Idea", "Won"]
    assert '<option value="">—' not in page.split("board-column")[-1]
    # What else has to be filled in by now is said.
    (of,) = curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
    fields[5] = {**fields[5], "required": True}
    changed = {"definition": {**JOB, "fields": fields}, "version": of["version"]}
    curator.ok("PUT", f"/v1/types/{kind}", json=changed)
    r = screens.post(f"/{sales}/entries/move?type={kind}", entry=made["id"], to="Won")
    assert r.status_code == 422 and "Line: " in _text(r.text)
    assert curator.entry(made["id"])["values"]["status"] == "Done"


def test_a_calendar(screens: Screens, curator: Person, sales: str, job: str) -> None:
    for title, first, last in (
        ("One", "2026-05-05", ""), ("Three", "2026-05-07", "2026-05-09"),
        ("Before", "2026-04-29", ""), ("Later", "2026-07-01", ""),
        ("Long", "2026-04-01", "2026-05-15"),
    ):  # fmt: skip
        curator.writes(sales, job, title, **{"from": first, "to": last})
    curator.writes(sales, job, "Never")
    screens.sign_in(curator)
    page = _shown(screens, sales, job, "calendar", "&month=2026-05")
    assert _days(page) == {
        "2026-04-29": ["Before"], "2026-05-05": ["One"], "2026-05-07": ["Three"],
        "2026-05-08": ["Three"], "2026-05-09": ["Three"], "2026-05-15": ["Long"],
    }  # fmt: skip
    text = _text(page)
    assert "May 2026" in text and "Going on: Long" in text and "Never" not in text
    assert "month=2026-04" in page and "month=2026-06" in page
    page = _shown(screens, sales, job, "calendar", "&month=2026-05&q=three")
    assert list(_days(page)) == ["2026-05-07", "2026-05-08", "2026-05-09"]
    assert "Nothing is in June 2030." in _shown(screens, sales, job, "calendar", "&month=2030-06")
    # Without a month, this one; and what makes no sense is none.
    for month in ("", "&month=9999-12", "&month=<script>"):
        page = _shown(screens, sales, job, "calendar", month)
        assert " today" in page.split('<table class="month"')[1].split("<time")[0] or (
            re.search(r'<td class="[^"]*today', page)
        )


def test_a_timeline(screens: Screens, curator: Person, sales: str, job: str) -> None:
    today = datetime.now(UTC).date()
    for title, first, last in (
        ("Second", today, today + timedelta(days=20)),
        ("First", today - timedelta(days=40), today - timedelta(days=10)),
    ):
        curator.writes(sales, job, title, **{"from": first.isoformat(), "to": last.isoformat()})
    curator.writes(sales, job, "Undated")
    screens.sign_in(curator)
    page = _shown(screens, sales, job, "timeline")
    assert re.findall(r'class="bars-name truncate"[^>]*>([^<]+)<', page) == ["First", "Second"]
    assert "Without a date Undated" in _text(page)
    assert "bars-line today" in page
    # Those that end nowhere are told month by month, the latest first.
    single = _define(curator, sales, name="Note", plural="Notes", ends="", starts="asked")
    for title, day in (("A", "2026-03-02"), ("B", "2026-03-30"), ("C", "2026-01-01")):
        curator.writes(sales, single, title, asked=day, status="Done")
    page = _shown(screens, sales, single, "timeline")
    assert _titles(page) == ["B", "A", "C"]
    assert re.findall(r"<h2>([^<]+)</h2>", page) == ["March 2026", "January 2026"]
    assert "30 Mar 2026" in _text(page)


def test_a_glossary(screens: Screens, curator: Person, sales: str, job: str) -> None:
    for title in ("zebra", "Ångström", "apple", "5QI", "Яблоко"):
        curator.writes(sales, job, title, text=f"What {title} is.", line="In short")
    screens.sign_in(curator)
    page = _shown(screens, sales, job, "glossary")
    assert re.findall(r"<h2>([^<]+)</h2>", page) == ["#", "A", "Z", "Я"]
    assert _titles(page) == ["5QI", "apple", "Ångström", "zebra", "Яблоко"] or (
        _titles(page) == ["5QI", "Ångström", "apple", "zebra", "Яблоко"]
    )
    assert "What zebra is." in page


# ---- what a type says about its views ----------------------------------------------------------


def test_the_views_are_chosen_on_screen(screens: Screens, curator: Person, sales: str) -> None:
    screens.sign_in(curator)
    form = {
        **_type(view="calendar", views=["table", "board", "calendar", "nonsense"]),
        "field.3.key": "", "field.3.label": "Begins", "field.3.kind": "date",
        "field.3.shown_to": "agents", "field.3.marks": "starts",
        "field.4.key": "", "field.4.label": "Asked", "field.4.kind": "date",
        "field.4.shown_to": "agents", "field.4.marks": "board_by",
        "field.1.marks": "board_by", "field.0.marks": "ends",
    }  # fmt: skip
    screens.done(f"/{sales}/types", **form)

    def _made() -> dict[str, Any]:
        found = curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
        return next(t for t in found if t["name"] == "Deal")

    made = _made()
    assert made["views"] == ["calendar", "table", "board"]
    # A field is only marked for what its kind is good for.
    assert (made["board_by"], made["starts"], made["ends"]) == ("terms", "begins", "")
    page = screens.page(f"/{sales}/types/{made['id']}")
    # In the type's order, which the next save keeps.
    assert re.findall(r'name="views" value="(\w+)" checked', page) == ["calendar", "table", "board"]
    assert re.findall(r'<option value="(\w+)" selected>Calendar', page) == ["calendar"]
    assert 'name="field.1.marks" value="board_by" checked' in page
    (chosen,) = re.findall(r'name="field.3.marks">(.*?)</select>', page, re.S)
    assert re.findall(r'value="(\w*)" selected', chosen) == ["starts"]
    # A field that is there by now is named by its key, wherever it is put.
    named = {f"field.{n}.key": f["key"] for n, f in enumerate(made["fields"])}
    changed = {**form, **named, "type_id": made["id"], "version": str(made["version"])}
    screens.done(f"/{sales}/types", **{**changed, "field.3.marks": "ends"})
    made = _made()
    assert (made["board_by"], made["starts"], made["ends"]) == ("terms", "", "begins")


# ---- Explore ---------------------------------------------------------------------------------


@pytest.fixture()
def told(levels: Levels, curator: Person, sales: str, acme: str, job: str) -> dict[str, str]:
    """Entries all over, all of which lead to one for everyone; by title."""
    spaces = {
        "Everyone": acme, "Sold": sales, "Elsewhere": levels.workspace(curator, acme, "Other"),
        "Mine": curator.private(),
    }  # fmt: skip
    made: dict[str, str] = {}
    for title, space in spaces.items():
        see = [made["Everyone"]] if made else []
        entry = curator.writes(space, job, title, see=see, **{"from": "2026-05-05"})
        made[title] = entry["id"]
    return made


def test_the_map(
    screens: Screens, levels: Levels, curator: Person, viewer: Person, sales: str,
    told: dict[str, str], job: str,
) -> None:  # fmt: skip
    curator.has(sales, "Some text of a document.")
    screens.sign_in(curator)
    (data,) = _data(screens.page("/explore"))
    assert data["name"] == "Acme"
    assert [
        (s["name"], s["kind"], [(p["name"], p["count"]) for p in s["parts"]])
        for s in data["spaces"]
    ] == [
        ("For everyone", "organisation", [("Jobs", 1)]),
        ("Your private space", "private", [("Jobs", 1)]),
        ("Other", "workspace", [("Jobs", 1)]),
        ("Sales", "workspace", [("Jobs", 1), ("Documents", 1)]),
    ]
    part = next(s for s in data["spaces"] if s["name"] == "Sales")["parts"][0]
    assert part["href"] == f"/kb/spaces/{sales}/entries?type={job}"
    screens.sign_in(viewer)
    page = screens.page("/explore")
    (data,) = _data(page)
    assert [s["name"] for s in data["spaces"]] == ["For everyone", "Your private space", "Sales"]
    assert "Other" not in page and "nothing yet" in page
    # Someone who may read nothing.
    screens.sign_in(levels.person("kbs", "kb.viewer"))
    page = screens.page("/explore")
    assert "There is nothing to see yet." in page and _data(page) == []


def test_the_links(
    screens: Screens, curator: Person, viewer: Person, sales: str, told: dict[str, str],
) -> None:  # fmt: skip
    def _graph(query: str = "") -> tuple[set[str], set[str]]:
        page = screens.page(f"/explore/links{query}")
        found = _data(page)
        if not found:
            return set(), set()
        (data,) = found
        titles = {n["id"]: n["title"] for n in data["nodes"]}
        for title in titles.values():  # in the list too
            assert f'<span class="break">{title}</span>' in page
        return set(titles.values()), {
            f"{titles[x['source']]} {titles[x['target']]}" for x in data["links"]
        }

    screens.sign_in(curator)
    assert _graph() == (
        {"Everyone", "Sold", "Elsewhere", "Mine"},
        {"Sold Everyone", "Elsewhere Everyone", "Mine Everyone"},
    )
    # What is around one: what it leads to, and what else leads there.
    assert _graph(f"?entry={told['Sold']}") == _graph()
    assert "Around" in screens.page(f"/explore/links?entry={told['Sold']}")
    assert _graph("?type=jobs")[0] == {"Everyone", "Sold", "Elsewhere", "Mine"}
    assert _graph("?type=nothing") == (set(), set())
    # What to choose from, whichever space it is in.
    curator.writes(sales, curator.makes_type(sales, name="Ant"), "Emmet")
    chosen = re.findall(r'<option value="\w+">(Ants|Jobs)<', screens.page("/explore/links"))
    assert chosen == ["Ants", "Jobs"]
    assert f'href="/kb/spaces/explore/links?entry={told["Sold"]}"' in screens.page(
        f"/entries/{told['Sold']}"
    )
    screens.sign_in(viewer)
    assert _graph() == ({"Everyone", "Sold"}, {"Sold Everyone"})
    page = screens.page("/explore/links")
    assert "Elsewhere" not in page and "Mine" not in page
    r = screens.get(f"/explore/links?entry={told['Elsewhere']}")
    assert r.status_code == 404 and "Elsewhere" not in r.text
    # A space that is not theirs to see is as good as none.
    assert _graph("?space=spc_nothing") == ({"Everyone", "Sold"}, {"Sold Everyone"})


def test_when_everything_is(
    screens: Screens, curator: Person, viewer: Person, sales: str, told: dict[str, str]
) -> None:
    screens.sign_in(curator)
    page = screens.page("/explore/calendar?month=2026-05")
    assert _days(page) == {"2026-05-05": ["Elsewhere", "Everyone", "Mine", "Sold"]}
    page = screens.page(f"/explore/calendar?month=2026-05&space={sales}")
    assert _days(page) == {"2026-05-05": ["Sold"]}
    assert f"month=2026-06&amp;space={sales}" in page
    screens.sign_in(viewer)
    page = screens.page("/explore/calendar?month=2026-05")
    assert _days(page) == {"2026-05-05": ["Everyone", "Sold"]}
    assert "Nothing is in May 2031." in screens.page("/explore/calendar?month=2031-05")


def test_what_people_type_is_only_ever_text(
    screens: Screens, levels: Levels, curator: Person, acme: str
) -> None:
    space = levels.workspace(curator, acme, EVIL)
    fields = [
        {**FIELDS[0], "label": EVIL[:60], "choices": [EVIL, "Done"]}, *FIELDS[1:],
    ]  # fmt: skip
    kind = _define(curator, space, name=EVIL[:60], plural=EVIL[:60], fields=fields)
    other = curator.writes(space, kind, "Other")
    curator.writes(
        space, kind, EVIL, status=EVIL, text=EVIL, line=EVIL, see=[other["id"]],
        **{"from": "2026-05-05", "to": "2026-08-05"},
    )  # fmt: skip
    screens.sign_in(curator)
    paths = [
        f"/{space}/entries?type={kind}&view={view}&month=2026-05"
        for view in ("table", "cards", "board", "calendar", "timeline", "glossary")
    ]
    paths += ["/explore", "/explore/links", "/explore/calendar?month=2026-05", f"/{space}"]
    for path in paths:
        page = screens.page(path)
        assert "<script>alert" not in page and "{{ 7*7 }}" in unescape(page), path
        assert "alert(1)" in unescape(page).replace("\\u003c", "<"), path
    (data,) = _data(screens.page("/explore/links"))
    assert EVIL in [n["title"] for n in data["nodes"]]
