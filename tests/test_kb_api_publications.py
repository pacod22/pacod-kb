"""Publications: who makes them, and what is in them (kb_api/publications.py)."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api.db import Audit, Publication, Space
from tests.levels_support import Agent, Levels, Person
from tests.test_kb_api_entries import CITY, NOTES, PAPERS, PHONE, _code, _wrong

TAGS = {"key": "topics", "label": "Topics", "kind": "tags"}
MAIL = {"key": "mail", "label": "Mail topics", "kind": "tags", "shown_to": "owner"}


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def member(levels: Levels, acme: str) -> Person:
    return levels.person("member", "kb.org_member", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def editor(levels: Levels, sales: str) -> Person:
    return levels.person("editor", "kb.ws_editor", *levels.at(workspace=sales))


@pytest.fixture()
def keeper(levels: Levels, sales: str) -> Person:
    """The workspace's curator."""
    return levels.person("keeper", "kb.ws_curator", *levels.at(workspace=sales))


@pytest.fixture()
def reader(levels: Levels, sales: str) -> Person:
    return levels.person("reader", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def robot(levels: Levels, sales: str) -> Agent:
    return levels.agent(levels.at(workspace=sales))


def _list(person: Person, space: str) -> dict[str, Any]:
    answer: dict[str, Any] = person.ok("GET", f"/v1/spaces/{space}/publications")
    return answer


def _one(person: Person, publication: str) -> dict[str, Any]:
    answer: dict[str, Any] = person.ok("GET", f"/v1/publications/{publication}")
    return answer


def _preview(person: Person, space: str, **rule: Any) -> dict[str, Any]:
    path = f"/v1/spaces/{space}/publications/preview"
    answer: dict[str, Any] = person.ok("POST", path, json={"rule": rule})
    return answer


def _put(person: Person, publication: str, item: str, how: str) -> Any:
    return person.post(f"/v1/publications/{publication}/items", {"id": item, "how": how})


def _change(person: Person, publication: str, **changed: Any) -> Any:
    old = _one(person, publication)
    body = {k: old[k] for k in ("title", "summary", "rule", "version")} | changed
    return person.call("PUT", f"/v1/publications/{publication}", json=body)


# ---- who may ---------------------------------------------------------------------------------


def test_curators_publish_and_everyone_in_the_space_sees_it(
    levels: Levels, sales: str, editor: Person, keeper: Person, reader: Person, member: Person
) -> None:
    thing = keeper.makes_type(sales, CITY)
    keeper.writes(sales, thing, "One")
    levels.settle()
    for person in (editor, reader):
        r = person.post(
            f"/v1/spaces/{sales}/publications", {"title": "Mine", "rule": {"whole": True}}
        )
        assert _code(r) == (403, "not_allowed")
        r = person.post(f"/v1/spaces/{sales}/publications/preview", {"rule": {"whole": True}})
        assert _code(r) == (403, "not_allowed")
    made = keeper.publishes(sales, "All of it")
    assert made.startswith("pub_")
    for person, may in ((reader, False), (editor, False), (keeper, True)):
        listed = _list(person, sales)
        assert listed["may"] is may
        (one,) = listed["publications"]
        assert (one["title"], one["entries"], one["version"]) == ("All of it", 1, 1)
        assert _one(person, made)["may"] is may
    # An organisation's members do not see its workspaces, nor what those publish.
    assert member.get(f"/v1/spaces/{sales}/publications").status_code == 404
    assert member.get(f"/v1/publications/{made}").status_code == 404


def test_only_curators_change_and_end_one(
    levels: Levels, sales: str, editor: Person, keeper: Person, reader: Person, member: Person
) -> None:
    thing = keeper.makes_type(sales, CITY)
    entry = keeper.writes(sales, thing, "One")["id"]
    made = keeper.publishes(sales)
    for person, status in ((reader, 403), (editor, 403), (member, 404)):
        body = {"title": "Mine", "rule": {"whole": True}, "version": 1}
        assert person.call("PUT", f"/v1/publications/{made}", json=body).status_code == status
        assert person.call("DELETE", f"/v1/publications/{made}").status_code == status
        assert _put(person, made, entry, "out").status_code == status
    assert _change(keeper, made, title="Better").status_code == 200
    assert _one(keeper, made)["title"] == "Better"
    assert keeper.call("DELETE", f"/v1/publications/{made}").status_code == 200
    assert keeper.get(f"/v1/publications/{made}").status_code == 404
    assert _list(keeper, sales)["publications"] == []
    done = [(a.actor, a.action) for a in levels.rows(Audit) if "publication" in a.action]
    assert done == [
        ("usr_keeper", "publication.made"),
        ("usr_keeper", "publication.changed"),
        ("usr_keeper", "publication.ended"),
    ]


def test_nothing_private_is_published_not_even_by_its_owner(
    levels: Levels, acme: str, member: Person
) -> None:
    mine = member.private()
    body = {"title": "Mine", "rule": {"whole": True}}
    assert member.post(f"/v1/spaces/{mine}/publications", body).status_code == 403
    assert member.post(f"/v1/spaces/{mine}/publications/preview", body).status_code == 403
    told = _list(member, mine)
    assert (told["publications"], told["may"]) == ([], False)


# ---- what it is called ------------------------------------------------------------------------


def test_the_title_and_the_summary(keeper: Person, sales: str) -> None:
    path = f"/v1/spaces/{sales}/publications"
    whole = {"whole": True}
    assert "title" in _wrong(keeper.post(path, {"title": " \n", "rule": whole}))
    assert "title" in _wrong(keeper.post(path, {"title": "x" * 121, "rule": whole}))
    wrong = _wrong(keeper.post(path, {"title": "x", "summary": "y" * 201, "rule": whole}))
    assert "summary" in wrong
    r = keeper.post(
        path, {"title": "  What\n we know ", "summary": "One\nline.", "rule": whole}
    )
    one = _one(keeper, r.json()["id"])
    assert (one["title"], one["summary"]) == ("What we know", "One line.")


def test_a_title_stands_for_one_publication_of_a_space(
    keeper: Person, curator: Person, acme: str, sales: str
) -> None:
    first = keeper.publishes(sales, "Terms")
    again = {"title": "terms", "rule": {"whole": True}}
    r = keeper.post(f"/v1/spaces/{sales}/publications", again)
    assert _code(r) == (409, "name_taken")
    other = keeper.publishes(sales, "Others")
    assert _code(_change(keeper, other, title="TERMS")) == (409, "name_taken")
    assert _change(keeper, first, title="TERMS").status_code == 200  # its own
    curator.publishes(acme, "Terms")  # another space


def test_two_changes_at_once(keeper: Person, sales: str) -> None:
    made = keeper.publishes(sales)
    assert _change(keeper, made, summary="First.").status_code == 200
    assert _code(_change(keeper, made, summary="Second.", version=1)) == (409, "changed")
    assert _one(keeper, made)["summary"] == "First."


# ---- what is in it ----------------------------------------------------------------------------


@pytest.fixture()
def stock(levels: Levels, keeper: Person, sales: str) -> dict[str, str]:
    """Entries of two types, with tags, and documents: title -> id."""
    people = keeper.makes_type(sales, CITY, TAGS, PAPERS, MAIL, name="Contact")
    terms = keeper.makes_type(sales, TAGS, name="Term")
    out = {"Contact": people, "Term": terms}
    for kind, title, topics in (
        (people, "Ann", ["Radio"]),
        (people, "Bob", ["fibre", "Cost"]),
        (terms, "Antenna", ["radio"]),
        (terms, "Cable", []),
    ):
        out[title] = keeper.writes(sales, kind, title, topics=topics)["id"]
    for name in ("plan.md", "price.md"):
        out[name] = keeper.has(sales, f"The text of {name}.", name)
    file = {"file": ("cv.md", b"# A life in radio")}
    keeper.ok("POST", f"/v1/entries/{out['Ann']}/files", files=file, data={"field": "papers"})
    levels.settle()
    return out


EVERYTHING = ["Ann", "Antenna", "Bob", "Cable", "plan.md", "price.md"]


@pytest.mark.parametrize(
    ("rule", "inside"),
    [
        ({"whole": True}, EVERYTHING),
        ({"types": ["Contact"]}, ["Ann", "Bob"]),
        ({"types": ["Contact", "Term"]}, ["Ann", "Antenna", "Bob", "Cable"]),
        ({"tags": ["RADIO"]}, ["Ann", "Antenna"]),
        ({"types": ["Contact"], "tags": ["radio", "nothing"]}, ["Ann"]),
        ({"documents": True}, ["plan.md", "price.md"]),
        ({"types": ["Term"], "documents": True}, ["Antenna", "Cable", "plan.md", "price.md"]),
        ({"items": ["Bob", "plan.md"]}, ["Bob", "plan.md"]),
        ({"types": ["Term"], "items": ["Bob"]}, ["Antenna", "Bob", "Cable"]),
        ({"whole": True, "without": ["Bob", "price.md"]},
         ["Ann", "Antenna", "Cable", "plan.md"]),
        ({"items": ["Bob", "Ann"], "without": ["Bob"]}, ["Ann"]),
        # What is empty after all.
        ({"tags": ["elsewhere"]}, []),
    ],
)  # fmt: skip
def test_which_part_is_published(
    keeper: Person, robot: Agent, sales: str, stock: dict[str, str], rule: Any, inside: Any
) -> None:
    ids = {
        k: [stock.get(x, x) for x in v] if k in ("types", "items", "without") else v
        for k, v in rule.items()
    }
    seen = _preview(keeper, sales, **ids)
    names = {v: k for k, v in stock.items()}
    assert sorted(names[x["id"]] for x in seen["some"]) == inside
    assert seen["all"] == len(inside) == seen["entries"] + seen["documents"]
    assert seen["waiting"] == 0

    assert robot.titles() == []  # seeing it first publishes nothing
    made = keeper.publishes(sales, **ids)
    assert sorted(names[x["id"]] for x in _one(keeper, made)["some"]) == inside
    listed = robot.ask("list", limit=100)["entries"]
    assert sorted(names[x["id"]] for x in listed) == inside
    found = {x["id"] for x in robot.ask("search", query="text", limit=20)["found"]}
    assert bool(found) == bool(inside)
    ours = {stock[x] for x in inside}
    files = {
        f["id"]
        for x in inside if not x.endswith(".md")
        for f in robot.ask("get", id=stock[x])["files"]
    }  # fmt: skip
    assert found <= ours | files
    assert keeper.call("DELETE", f"/v1/publications/{made}").status_code == 200
    assert robot.titles() == []
    assert robot.finds("text") == []


def test_what_is_added_later_is_published_too(
    levels: Levels, keeper: Person, robot: Agent, sales: str, stock: dict[str, str]
) -> None:
    made = keeper.publishes(sales, types=[stock["Term"]], tags=["radio"])
    assert robot.titles() == ["Antenna"]
    keeper.writes(sales, stock["Term"], "Receiver", topics=["Radio"])
    cable = keeper.entry(stock["Cable"])
    assert keeper.saves(cable, topics=["radio"]).status_code == 200
    levels.settle()
    assert robot.titles() == ["Antenna", "Cable", "Receiver"]
    cable = keeper.entry(stock["Cable"])
    assert keeper.saves(cable, topics=[]).status_code == 200
    levels.settle()
    assert robot.titles() == ["Antenna", "Receiver"]
    assert _one(keeper, made)["version"] == 1


@pytest.mark.parametrize("rule", [{}, {"types": ["typ_gone"]}, {"items": ["ent_gone"]}])
def test_an_empty_one_is_not_made(keeper: Person, sales: str, rule: Any) -> None:
    r = keeper.post(f"/v1/spaces/{sales}/publications", {"title": "Nothing", "rule": rule})
    assert _code(r) == (422, "empty")


def test_nothing_of_another_space_gets_into_one(
    levels: Levels, curator: Person, keeper: Person, acme: str, sales: str, member: Person
) -> None:
    here = keeper.makes_type(sales, CITY)
    there = curator.makes_type(acme, CITY, name="Wide")
    wide = curator.writes(acme, there, "Acme's")["id"]
    paper = curator.has(acme, "Acme's paper.", "acme.md")
    own = member.writes(member.private(), there, "The member's")["id"]
    mine = keeper.writes(sales, here, "Sales's")["id"]
    items = [wide, paper, own, mine]
    made = keeper.publishes(sales, items=items)
    assert _one(keeper, made)["rule"]["items"] == [mine]
    for item in (wide, paper, own):
        assert _put(keeper, made, item, "in").status_code == 404
    # A type of the organisation's is used in its workspaces too.
    assert _change(keeper, made, rule={"types": [there]}).status_code == 200


def test_one_by_one(keeper: Person, robot: Agent, sales: str, stock: dict[str, str]) -> None:
    made = keeper.publishes(sales, types=[stock["Term"]])

    def _rule() -> tuple[list[str], list[str]]:
        rule = _one(keeper, made)["rule"]
        return rule["items"], rule["without"]

    assert _put(keeper, made, stock["Ann"], "in").status_code == 200
    assert _rule() == ([stock["Ann"]], [])
    assert _put(keeper, made, stock["Cable"], "out").status_code == 200
    assert _rule() == ([stock["Ann"]], [stock["Cable"]])
    assert robot.titles() == ["Ann", "Antenna"]
    # Once more changes nothing, and taking it back leaves nothing behind.
    assert _put(keeper, made, stock["Cable"], "out").status_code == 200
    assert _rule() == ([stock["Ann"]], [stock["Cable"]])
    assert _put(keeper, made, stock["Ann"], "out").status_code == 200
    assert _put(keeper, made, stock["Cable"], "in").status_code == 200
    assert _rule() == ([], [])
    assert _put(keeper, made, stock["plan.md"], "in").status_code == 200
    assert _rule() == ([stock["plan.md"]], [])
    assert _put(keeper, made, "ent_gone", "in").status_code == 404


def test_the_last_one_is_not_taken_out(
    keeper: Person, sales: str, stock: dict[str, str]
) -> None:
    made = keeper.publishes(sales, items=[stock["Ann"]])
    r = _put(keeper, made, stock["Ann"], "out")
    assert _code(r) == (422, "empty")
    assert "Unpublish" in r.json()["error"]["message"]


def test_an_entry_says_where_it_is_published(
    keeper: Person, editor: Person, sales: str, stock: dict[str, str]
) -> None:
    made = keeper.publishes(sales, "Terms", types=[stock["Term"]])
    cable, ann = keeper.entry(stock["Cable"]), editor.entry(stock["Ann"])
    assert cable["publications"] == [{"id": made, "title": "Terms", "in": True}]
    assert ann["publications"] == [{"id": made, "title": "Terms", "in": False}]
    assert (cable["may_publish"], ann["may_publish"]) == (True, False)
    plan = keeper.ok("GET", f"/v1/documents/{stock['plan.md']}")
    assert plan["publications"] == [{"id": made, "title": "Terms", "in": False}]
    (file,) = keeper.entry(stock["Ann"])["files"]
    assert keeper.ok("GET", f"/v1/documents/{file['id']}")["publications"] == []


def test_the_fields_agents_do_not_get_are_named_first(
    levels: Levels, keeper: Person, sales: str
) -> None:
    thing = keeper.makes_type(sales, CITY, PHONE, NOTES)
    keeper.writes(sales, thing, "One", phone="+43 1 234")
    (kind,) = _preview(keeper, sales, whole=True)["types"]
    # Owner-only fields are not in a workspace at all.
    assert (kind["name"], kind["entries"], kind["kept_back"]) == ("Things", 1, ["Phone"])


def test_the_overview_counts_what_is_published(
    keeper: Person, sales: str, stock: dict[str, str]
) -> None:
    keeper.publishes(sales, "A", types=[stock["Term"]], items=[stock["plan.md"]])
    keeper.publishes(sales, "B", items=[stock["Cable"], stock["Ann"]])
    (here,) = [x for x in keeper.ok("GET", "/v1/overview")["spaces"] if x["space"] == sales]
    assert {t["name"]: t["published"] for t in here["types"]} == {"Contacts": 1, "Terms": 2}
    assert here["documents_published"] == 1


def test_what_goes_takes_its_publications_along(
    levels: Levels, curator: Person, robot: Agent, sales: str, stock: dict[str, str]
) -> None:
    curator.publishes(sales)
    assert robot.titles() != []
    assert curator.call("DELETE", f"/v1/spaces/{sales}").status_code == 202
    assert robot.titles() == []  # at once, not when it is erased
    levels.settle()
    assert sales not in {x.id for x in levels.rows(Space)}
    assert levels.rows(Publication) == []


def test_an_erased_entry_is_gone_from_the_rule(
    levels: Levels, keeper: Person, robot: Agent, sales: str, stock: dict[str, str]
) -> None:
    made = keeper.publishes(sales, items=[stock["Ann"], stock["plan.md"]])
    assert len(robot.titles()) == 2
    assert keeper.call("DELETE", f"/v1/entries/{stock['Ann']}").status_code == 202
    assert len(robot.titles()) == 1
    levels.settle()
    one = _one(keeper, made)
    assert [x["id"] for x in one["named"]] == [stock["plan.md"]]
