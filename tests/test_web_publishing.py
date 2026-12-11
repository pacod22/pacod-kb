"""The pages of what AI agents may read, and of news on web pages."""

from __future__ import annotations

import re
from typing import Any

import pytest

from kb_api.db import Entry, Space, WatchedPage
from tests.levels_support import Levels, Person, Screens
from tests.test_web_entries import EVIL, _text

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "city", "label": "City", "kind": "text"},
    {"key": "phone", "label": "Phone", "kind": "phone", "shown_to": "colleagues"},
    {"key": "topics", "label": "Topics", "kind": "tags"},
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
def ada(levels: Levels, sales: str) -> Person:
    return levels.person("ada", "kb.ws_editor", *levels.at(workspace=sales))


@pytest.fixture()
def stock(levels: Levels, curator: Person, sales: str) -> dict[str, str]:
    supplier = curator.makes_type(sales, *FIELDS, name="Supplier")
    term = curator.makes_type(sales, *FIELDS, name="Term")
    out = {"Supplier": supplier, "Term": term}
    out["Ann"] = curator.writes(sales, supplier, "Ann", topics=["Radio"])["id"]
    out["Antenna"] = curator.writes(sales, term, "Antenna", topics=["Radio"])["id"]
    out["Cable"] = curator.writes(sales, term, "Cable")["id"]
    out["plan"] = curator.has(sales, "The plan.", "plan.md")
    levels.settle()
    return out


def _publish(screens: Screens, sales: str, **form: Any) -> str:
    """Fill in the form; the page of what was published."""
    return screens.done(f"/{sales}/published", **{"title": "Open", "part": "some", **form})


def _id(levels: Levels, curator: Person, space: str) -> str:
    (one,) = curator.ok("GET", f"/v1/spaces/{space}/publications")["publications"]
    return str(one["id"])


def test_publishing(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    robot = levels.agent(levels.at(workspace=sales))
    screens.sign_in(curator)
    empty = screens.page(f"/{sales}/published")
    assert "Nothing is published" in empty
    assert f'href="/kb/spaces/{sales}/published/new"' in empty
    assert f"the role kb.agent at kb.workspace:{sales} in pacod-id" in _text(empty)
    form = screens.page(f"/{sales}/published/new")
    assert 'value="some" checked' in form
    assert "Suppliers" in form
    assert "Everyone in Acme may come to see the title" in _text(form)

    shown = _publish(
        screens, sales, title="Our terms", summary="Words we use.", types=[stock["Term"]]
    )
    assert "Published. Agents can read it" in shown
    assert "Our terms" in shown
    assert "Words we use." in shown
    assert "Agents get 2 entries, 0 documents." in _text(shown)
    assert "Terms, also what is added later" in _text(shown)
    assert "Not given to agents: Phone" in _text(shown)
    assert robot.titles() == ["Antenna", "Cable"]
    listed = _text(screens.page(f"/{sales}/published"))
    assert "Our terms 2 entries, 0 documents Words we use. Terms." in listed


def test_changing_and_unpublishing(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    robot = levels.agent(levels.at(workspace=sales))
    made = curator.publishes(sales, types=[stock["Term"]], tags=["radio"], without=[stock["Ann"]])
    screens.sign_in(curator)
    form = screens.page(f"/publications/{made}/edit")
    assert re.search(rf'value="{stock["Term"]}" checked', form)
    assert not re.search(rf'value="{stock["Supplier"]}" checked', form)
    assert 'name="tags" value="radio"' in form
    assert re.search(rf'name="without" value="{stock["Ann"]}" checked> <span[^>]*>Ann<', form)
    version = re.search(r'name="version" value="(\d+)"', form)
    assert version
    shown = _publish(
        screens, sales, id=made, version=version[1], title="All", part="whole",
        without=[stock["Ann"]],
    )  # fmt: skip
    assert "Saved." in shown
    assert "Everything, but for 1, also what is added later" in _text(shown)
    assert len(robot.titles()) == 3
    # Someone else changed it in between.
    r = screens.post(f"/{sales}/published", id=made, version="1", title="Old", part="whole")
    assert r.status_code == 409
    assert "Someone changed this meanwhile." in r.text
    assert 'value="Old"' in r.text
    gone = screens.done(f"/publications/{made}/end")
    assert "Unpublished." in gone
    assert "Nothing is published" in gone
    assert robot.titles() == []


def test_what_is_wrong_in_the_form(
    screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    curator.publishes(sales, "Open", types=[stock["Term"]])
    screens.sign_in(curator)
    for form, status, says in (
        ({"title": "Nothing", "part": "some"}, 422, "Choose what it is to hold."),
        ({"title": "  ", "part": "whole"}, 422, "Title: This has 1 to 120 characters."),
        ({"title": "open", "part": "whole"}, 409, "Another publication here has this name."),
        ({"title": "x", "part": "whole", "summary": "y" * 300}, 422, "Summary: This has at most"),
    ):
        r = screens.post(f"/{sales}/published", **form)
        assert (r.status_code, says in r.text) == (status, True), (form, r.text)
        assert f'value="{form["title"]}"' in r.text


def test_the_preview(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    curator.writes(sales, stock["Term"], "New one")
    screens.sign_in(curator)
    path = f"/{sales}/published/preview"
    seen = _text(screens.post(path, part="some", types=[stock["Term"]]).text)
    assert "Agents get 2 entries, 0 documents. 1 more is not given to them" in seen
    assert "Terms Not given to agents: Phone" in seen
    assert "Antenna Cable New one not yet" in seen
    seen = _text(screens.post(path, part="some", tags="radio, other", documents="1").text)
    assert "Agents get 2 entries, 1 document." in seen
    assert "Nothing is in it yet." in screens.post(path, part="some").text
    r = screens.post(path, part="some", tags="x" * 200)
    assert (r.status_code, "not a choice" in r.text) == (200, True)
    assert curator.ok("GET", f"/v1/spaces/{sales}/publications")["publications"] == []


def test_who_does_not_look_after_the_space_only_sees_it(
    screens: Screens, curator: Person, ada: Person, sales: str, stock: dict[str, str]
) -> None:
    made = curator.publishes(sales, "Terms", types=[stock["Term"]])
    screens.sign_in(ada)
    for path in (f"/{sales}/published", f"/publications/{made}"):
        shown = screens.page(path)
        assert "Terms" in shown
        assert "/edit" not in shown
        assert "/end" not in shown
        assert "/published/new" not in shown
        assert "kb.agent" not in shown
    for path in (f"/{sales}/published/new", f"/publications/{made}/edit"):
        assert screens.get(path).status_code == 403
    for path, form in (
        (f"/{sales}/published", {"title": "x", "part": "whole"}),
        (f"/{sales}/published/preview", {"part": "whole"}),
        (f"/publications/{made}/end", {}),
        (f"/publications/{made}/items", {"item": stock["Ann"], "how": "in"}),
    ):
        assert screens.post(path, **form).status_code == 403, path
    # On an entry: that it is published, nothing to press.
    cable = screens.page(f"/entries/{stock['Cable']}")
    ann = screens.page(f"/entries/{stock['Ann']}")
    assert "For AI agents" in cable
    assert "Hold it back" not in cable
    assert "For AI agents" not in ann


def test_a_private_space_has_no_such_page(
    levels: Levels, screens: Screens, ada: Person, sales: str
) -> None:
    levels.give(ada.sub, "kb.org_member", *levels.at())
    mine = ada.private()
    screens.sign_in(ada)
    assert "Published</a>" not in screens.page(f"/{mine}")
    assert screens.get(f"/{mine}/published").status_code == 404
    assert screens.get(f"/{mine}/published/new").status_code == 404
    assert screens.get(f"/{sales}/published").status_code == 200
    assert screens.get("/publications/pub_none").status_code == 404


def test_one_by_one(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    robot = levels.agent(levels.at(workspace=sales))
    made = curator.publishes(sales, "Terms", types=[stock["Term"]])
    screens.sign_in(curator)
    assert "Publish it" in screens.page(f"/entries/{stock['Ann']}")
    shown = screens.done(f"/publications/{made}/items", item=stock["Ann"], how="in")
    assert "Hold it back" in shown
    screens.done(f"/publications/{made}/items", item=stock["Cable"], how="out")
    shown = screens.done(f"/publications/{made}/items", item=stock["plan"], how="in")
    assert "Hold it back" in shown
    assert robot.titles(category="terms") == ["Antenna"]
    assert len(robot.titles()) == 3
    one = _text(screens.page(f"/publications/{made}"))
    assert re.search(r"One by one .*Ann", one)
    assert re.search(r"Not in it .*Cable", one)
    for item, how in (("typ_x", "in"), (stock["Ann"], "sideways"), ("ent_gone", "in")):
        r = screens.post(f"/publications/{made}/items", item=item, how=how)
        assert r.status_code == 404


def test_the_last_one_leads_to_where_it_is_unpublished(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    made = curator.publishes(sales, items=[stock["Ann"]])
    screens.sign_in(curator)
    shown = screens.done(f"/publications/{made}/items", item=stock["Ann"], how="out")
    assert "It holds nothing else" in shown
    assert f"/publications/{made}/end" in shown


def test_names_are_text(
    levels: Levels, screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    thing = curator.makes_type(sales, {"key": "see", "label": EVIL, "kind": "link"}, name=EVIL[:50])
    one = curator.writes(sales, thing, EVIL)["id"]
    levels.settle()
    made = curator.publishes(sales, EVIL, types=[thing], tags=[EVIL[:50]], items=[one])
    screens.sign_in(curator)
    for path in (
        f"/{sales}/published", f"/publications/{made}", f"/publications/{made}/edit",
        f"/entries/{one}", "/explore",
    ):  # fmt: skip
        assert EVIL not in screens.page(path), path
    form = {"part": "some", "types": [thing], "items": [one]}
    assert EVIL not in screens.post(f"/{sales}/published/preview", **form).text


def test_explore_marks_what_agents_may_read(
    screens: Screens, curator: Person, sales: str, stock: dict[str, str]
) -> None:
    screens.sign_in(curator)
    assert "How many AI agents may read" not in screens.page("/explore")
    curator.publishes(sales, types=[stock["Term"]], items=[stock["plan"]])
    shown = screens.page("/explore")
    assert "How many AI agents may read" in shown
    assert "Terms 2 2" in _text(shown)
    assert "Suppliers 1 none" in _text(shown)
    assert '"published": 2' in shown


# ---- news on web pages ------------------------------------------------------------------------


@pytest.fixture()
def trend(levels: Levels, curator: Person, sales: str) -> str:
    """An entry with news on its page."""
    link = {"key": "link", "label": "Source", "kind": "web", "watched": True}
    thing = curator.makes_type(sales, link, name="Trend")
    one = str(curator.writes(sales, thing, "Radio", link="https://n.example.com/")["id"])
    with levels.service.db.session() as s:
        s.add(WatchedPage(
            entry_id=one, field="link", url="https://n.example.com/",
            looked_at="2026-03-02T00:00:00+00:00", error="", known="[]",
            news=f'["{EVIL.replace(chr(34), "")}", "Something new."]',
            news_at="2026-03-01T00:00:00+00:00",
        ))  # fmt: skip
    return one


def test_news_until_they_are_seen(
    levels: Levels, screens: Screens, curator: Person, ada: Person, trend: str
) -> None:
    screens.sign_in(ada)
    assert "something new on a web page" in screens.page()
    review = screens.page("/review")
    assert "New on web pages" in review
    assert "Radio" in review
    shown = screens.page(f"/entries/{trend}")
    assert "New on “Source”" in shown
    assert "Something new." in shown
    assert "since 2026-03-01" in shown
    assert EVIL not in shown
    form = {"field": "link", "looked_at": "2026-03-02T00:00:00+00:00"}
    more = screens.done(f"/entries/{trend}/seen", **{**form, "looked_at": "2026-03-01"})
    assert "There is more news" in more
    shown = screens.done(f"/entries/{trend}/seen", **form)
    assert "New on" not in shown
    assert "“Source” looked at for news on 2026-03-02" in _text(shown)
    assert "something new" not in screens.page()
    assert "New on web pages" not in screens.page("/review")


def test_who_may_only_read_is_not_asked_to_mark_them(
    levels: Levels, screens: Screens, sales: str, trend: str
) -> None:
    reader = levels.person("reader", "kb.ws_viewer", *levels.at(workspace=sales))
    screens.sign_in(reader)
    shown = screens.page(f"/entries/{trend}")
    assert "Something new." in shown
    assert "/seen" not in shown
    assert "something new on" not in screens.page()


def test_a_page_that_cannot_be_read(
    levels: Levels, screens: Screens, curator: Person, trend: str
) -> None:
    with levels.service.db.session() as s:
        page = s.get_one(WatchedPage, (trend, "link"))
        page.news, page.news_at, page.error = "[]", "", "It is gone."
    screens.sign_in(curator)
    assert "looked at for news every day, but: It is gone." in _text(
        screens.page(f"/entries/{trend}")
    )


# ---- in the form of a type ---------------------------------------------------------------------


def test_a_type_says_that_it_is_of_people_and_which_pages_are_watched(
    levels: Levels, screens: Screens, curator: Person, sales: str
) -> None:
    screens.sign_in(curator)
    form = {
        "do": "save", "name": "Expert", "plural": "Experts", "people": "1", "view": "cards",
        "field.0.key": "", "field.0.label": "Page", "field.0.kind": "web", "field.0.watched": "1",
        "field.1.key": "", "field.1.label": "Other", "field.1.kind": "text",
        "field.1.watched": "1",
    }  # fmt: skip
    screens.done(f"/{sales}/types", **form)
    (made,) = [
        t for t in curator.ok("GET", f"/v1/spaces/{sales}/types")["types"] if t["name"] == "Expert"
    ]
    assert made["people"] is True
    assert [f["watched"] for f in made["fields"]] == [True, False]
    shown = screens.page(f"/{sales}/types/{made['id']}")
    assert re.search(r'name="people" value="1" checked', shown)
    assert re.search(r'name="field.0.watched" value="1" checked', shown)
    assert "field.1.watched" not in shown
    # Every button of the form brings both back.
    again = screens.post(f"/{sales}/types", **{**form, "do": "add"})
    assert 'name="people" value="1" checked' in again.text
    assert 'name="field.0.watched" value="1" checked' in again.text
    assert {e.title for e in levels.rows(Entry)} == set()


# ---- one's private space ----------------------------------------------------------------------


def test_letting_ones_agents_read_ones_private_space(
    levels: Levels, screens: Screens, acme: str, curator: Person, sales: str, ada: Person
) -> None:
    mine = ada.private()
    ada.writes(mine, curator.makes_type(acme, *FIELDS, name="Firm"), "Bolt")
    levels.settle()
    agent = levels.agent(levels.at(workspace=sales)).working_for(ada)
    screens.sign_in(ada)

    front = screens.page(f"/{mine}")
    assert f'href="/kb/spaces/{mine}/agents"' in front
    assert "Only you see what is here, and it goes to no AI provider. If you leave" in _text(front)
    assert "/agents" not in screens.page(f"/{sales}")

    off = screens.page(f"/{mine}/agents")
    assert "may not read this space" in off
    assert "the AI provider the agent uses gets it" in off
    assert "which the administrators of that application may be able to read" in off
    assert "What they would get Agents get 1 entry, 0 documents." in _text(off)
    assert "Not given to agents: Phone" in _text(off)
    assert agent.titles() == []

    on = screens.done(f"/{mine}/agents", on="yes")
    assert "Switched on. Agents that work for you can read this space from now on." in on
    assert "may read this space" in on
    assert "What they get Agents get 1 entry" in _text(on)
    assert (
        "Only you see what is here, and the AI agents that work for you, as you allowed them."
        " If you leave"
    ) in _text(on)
    assert "no AI provider" not in on
    assert agent.titles() == ["Bolt"]

    again = screens.done(f"/{mine}/agents", on="")
    assert "Switched off." in again
    assert "may not read this space" in again
    assert agent.titles() == []


def test_where_nothing_says_whom_an_agent_works_for(
    levels: Levels, screens: Screens, sales: str, ada: Person
) -> None:
    levels.service.identity.statements = None
    mine = ada.private()
    screens.sign_in(ada)
    assert "is not told whom an agent works for" in screens.page(f"/{mine}/agents")


def test_other_spaces_have_no_such_switch(
    levels: Levels, screens: Screens, curator: Person, acme: str, sales: str, ada: Person
) -> None:
    mine = ada.private()
    screens.sign_in(curator)
    for space in (acme, sales, mine, "spc_none"):
        assert screens.get(f"/{space}/agents").status_code == 404
        assert screens.post(f"/{space}/agents", on="yes").status_code == 404
    assert not any(x.for_agents for x in levels.rows(Space))
