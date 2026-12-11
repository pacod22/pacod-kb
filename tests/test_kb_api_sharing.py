"""Proposing entries and documents to a wider space, and deciding on it (kb_api/sharing.py)."""

from __future__ import annotations

import json
from typing import Any

import pytest

from kb_api import worker as worker_module
from kb_api.db import (
    Audit,
    Copy,
    Document,
    Entry,
    EntryLink,
    EntryType,
    Notice,
    Proposal,
    Space,
)
from pipeline import api
from tests.levels_support import Levels, Person
from tests.test_kb_api_entries import (
    CITY,
    DOUBTFUL,
    NOTES,
    PAPERS,
    PHONE,
    SEE,
    STATUS,
    _at_pipeline,
    _code,
    _retype,
    _titles,
)

SECRET = "nightingale"
TAGS = {"key": "topics", "label": "Topics", "kind": "tags"}
EMAIL = {"key": "email", "label": "Email", "kind": "email"}


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    """Curates the organisation and all its workspaces."""
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def ada(levels: Levels, sales: str) -> Person:
    """Reads the workspace Sales, and no more."""
    return levels.person("ada", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def lead(levels: Levels, sales: str) -> Person:
    """Curates the workspace Sales."""
    return levels.person("lead", "kb.ws_curator", *levels.at(workspace=sales))


@pytest.fixture()
def reader(levels: Levels, sales: str) -> Person:
    return levels.person("reader", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(
        acme, CITY, NOTES, PHONE, EMAIL, STATUS, TAGS, SEE, PAPERS, name="Supplier"
    )


def _propose(person: Person, source: str, space: str, **more: Any) -> str:
    made = person.ok("POST", "/v1/proposals", json={"source": source, "space": space, **more})
    return str(made["proposals"][0])


def _waits(person: Person) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = person.ok("GET", "/v1/proposals")["to_decide"]
    return found


def _mine(person: Person) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = person.ok("GET", "/v1/proposals")["mine"]
    return found


def _shown(person: Person, proposal: str, **params: Any) -> dict[str, Any]:
    shown: dict[str, Any] = person.ok("GET", f"/v1/proposals/{proposal}", params=params)
    return shown


def _approve(person: Person, proposal: str, **how: Any) -> Any:
    if "revision" not in how:
        how["revision"] = _shown(person, proposal)["revision"]
    return person.post(f"/v1/proposals/{proposal}/approve", how)


def _approved(person: Person, proposal: str, **how: Any) -> str:
    r = _approve(person, proposal, **how)
    assert r.status_code == 200, r.text
    person.levels.settle()
    return str(r.json()["id"])


def _shared(person: Person, curator: Person, source: str, space: str, **how: Any) -> str:
    """Proposed and approved: the copy."""
    return _approved(curator, _propose(person, source, space), **how)


def _into(curator: Person, proposal: str, into: str, picks: dict[str, str]) -> Any:
    shown = _shown(curator, proposal, into=into)
    how = {"into": into, "version": shown["into"]["version"], "picks": picks}
    return _approve(curator, proposal, **how)


def _compared(person: Person, proposal: str, **params: Any) -> dict[str, tuple[Any, Any, str]]:
    shown = _shown(person, proposal, **params)
    return {c["key"]: (c["now"], c["proposed"], c["pick"]) for c in shown["compare"]}


def _state(person: Person, entry: str, space: str) -> dict[str, Any]:
    (found,) = [x for x in person.entry(entry)["sharing"] if x["space"] == space]
    return dict(found)


def _file(person: Person, entry: str, text: str, name: str = "offer.md", **form: Any) -> str:
    r = person.call(
        "POST", f"/v1/entries/{entry}/files",
        files={"file": (name, f"# {name}\n\n{text}\n".encode())},
        data={"field": "papers", **form},
    )  # fmt: skip
    assert r.status_code == 202, r.text
    return str(r.json()["id"])


# ---- proposing and approving -----------------------------------------------------------------


def test_a_private_entry_becomes_a_shared_one(
    levels: Levels, ada: Person, lead: Person, reader: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    mine = ada.writes(own, supplier, "Bolt", city="Sofia", notes=f"The {SECRET}.")
    proposal = _propose(ada, mine["id"], sales, note="They deliver on time.")

    # Until someone approves, it is hers alone.
    assert _titles(reader, sales) == [] and _titles(lead, sales) == []
    for person in (ada, reader):
        assert person.get(f"/v1/proposals/{proposal}").status_code == 404
        assert _waits(person) == []
    (wait,) = _waits(lead)
    assert (wait["id"], wait["title"], wait["note"], wait["made_by"]["name"]) == (
        proposal, "Bolt", "They deliver on time.", "Ada",
    )
    shown = _shown(lead, proposal)
    assert shown["entry"]["values"] == {"city": "Sofia"} and shown["type_there"]
    assert (shown["into"], shown["alike"], shown["copied"]) == (None, [], False)
    assert lead.get(f"/v1/entries/{mine['id']}").status_code == 404  # only what was proposed
    (asked,) = _mine(ada)
    assert (asked["status"], asked["title"], asked["source"]) == ("open", "Bolt", mine["id"])
    assert _state(ada, mine["id"], sales)["proposal"]["id"] == proposal

    copy = _approved(lead, proposal)
    entry = reader.entry(copy)
    assert (entry["title"], entry["values"], entry["space"]) == (
        "Bolt", {"city": "Sofia"}, sales,
    )
    assert entry["created_by"]["name"] == "Ada"
    assert "Supplier: Bolt" in reader.found("who sells screws?")
    # Who may read both ends sees that they belong together, and nobody else does.
    assert [x["id"] for x in ada.entry(copy)["originals"]] == [mine["id"]]
    assert [x["id"] for x in ada.entry(mine["id"])["copies"]] == [copy]
    assert entry["originals"] == [] and lead.entry(copy)["originals"] == []
    (asked,) = _mine(ada)
    assert asked["status"] == "approved"
    state = _state(ada, mine["id"], sales)
    assert (state["copied"], state["copy"], state["behind"]) == (True, copy, False)
    assert _waits(lead) == [] and lead.get(f"/v1/proposals/{proposal}").status_code == 404

    # What only she sees is nowhere that others reach.
    for person in (lead, reader):
        history = person.call("GET", f"/v1/entries/{copy}/history").text
        search = person.post("/v1/search", {"query": SECRET}).text
        for text in (history, search, person.call("GET", f"/v1/entries/{copy}").text):
            assert SECRET not in text
    assert all(SECRET not in text for text in _at_pipeline(levels, sales).values())
    assert all(p.data == "" for p in levels.rows(Proposal))


def test_each_lives_by_itself(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    mine = ada.writes(own, supplier, "Bolt", city="Sofia")
    copy = _shared(ada, lead, mine["id"], sales)
    assert lead.saves(lead.entry(copy), city="Varna").status_code == 200
    assert ada.entry(mine["id"])["values"] == {"city": "Sofia"}
    assert ada.call("DELETE", f"/v1/entries/{mine['id']}").status_code == 202
    levels.settle()
    assert ada.entry(copy)["values"] == {"city": "Varna"}
    assert ada.entry(copy)["originals"] == []

    other = ada.writes(own, supplier, "Nuts")
    second = _shared(ada, lead, other["id"], sales)
    assert lead.call("DELETE", f"/v1/entries/{second}").status_code == 202
    levels.settle()
    state = _state(ada, other["id"], sales)
    assert (state["copied"], state["copy"]) == (False, None)
    assert [c.source_id for c in levels.rows(Copy)] == [mine["id"]]
    assert _shared(ada, lead, other["id"], sales) not in (copy, second)  # once more


def test_who_decides_sees_what_was_proposed_and_not_what_came_after(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt", city="Sofia")
    proposal = _propose(ada, mine["id"], sales)
    assert ada.saves(mine, "Bolt, dearest", city=f"The {SECRET}").status_code == 200
    assert SECRET not in lead.call("GET", f"/v1/proposals/{proposal}").text
    assert _waits(lead)[0]["title"] == "Bolt"
    copy = _approved(lead, proposal)
    assert (ada.entry(copy)["title"], ada.entry(copy)["values"]) == ("Bolt", {"city": "Sofia"})
    assert _state(ada, mine["id"], sales)["behind"] is True


def test_a_proposal_is_replaced_by_a_newer_one(
    ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt", city="Sofia")
    proposal = _propose(ada, mine["id"], sales)
    seen = _shown(lead, proposal)["revision"]
    ada.saves(mine, city="Varna")
    assert _propose(ada, mine["id"], sales, note="Moved.") == proposal
    assert len(_waits(lead)) == 1
    assert _code(_approve(lead, proposal, revision=seen)) == (409, "proposed_anew")
    copy = _approved(lead, proposal)
    assert ada.entry(copy)["values"] == {"city": "Varna"}


def test_declining_and_withdrawing(
    levels: Levels, ada: Person, lead: Person, reader: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt", city="Sofia")
    proposal = _propose(ada, mine["id"], sales)
    body = {"reason": "  We have them already. "}
    assert reader.post(f"/v1/proposals/{proposal}/decline", body).status_code == 404
    assert lead.post(f"/v1/proposals/{proposal}/decline", body).status_code == 200
    assert lead.post(f"/v1/proposals/{proposal}/decline", body).status_code == 404
    (asked,) = _mine(ada)
    assert (asked["status"], asked["reason"]) == ("declined", "We have them already.")
    assert _state(ada, mine["id"], sales)["declined"]["reason"] == "We have them already."
    assert _titles(lead, sales) == [] and [p.data for p in levels.rows(Proposal)] == [""]

    again = _propose(ada, mine["id"], sales)
    assert again != proposal and _state(ada, mine["id"], sales)["declined"] is None
    for person in (lead, reader):
        assert person.call("DELETE", f"/v1/proposals/{again}").status_code == 404
    assert ada.call("DELETE", f"/v1/proposals/{again}").status_code == 200
    assert _waits(lead) == [] and _approve(lead, again, revision=1).status_code == 404
    assert [p.id for p in levels.rows(Proposal)] == [proposal]
    assert ada.call("DELETE", f"/v1/proposals/{proposal}").status_code == 404  # it is decided


# ---- who may ----------------------------------------------------------------------------------


def test_where_something_can_be_proposed(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    closed = levels.workspace(curator, acme, "Closed")
    elsewhere = levels.add_organisation("Bolt", "org_bolt")
    mine = ada.writes(ada.private(), supplier, "Bolt")
    assert [x["space"] for x in mine["sharing"]] == [sales, acme]
    assert [x["decides"] for x in mine["sharing"]] == [False, False]
    for space in (closed, elsewhere, ada.private(), "spc_no"):
        body = {"source": mine["id"], "space": space}
        assert ada.post("/v1/proposals", body).status_code == 404, space
    # The organisation: those who curate it decide. She learns only what they decided.
    proposal = _propose(ada, mine["id"], acme)
    assert lead.get(f"/v1/proposals/{proposal}").status_code == 404 and _waits(lead) == []
    _approved(curator, proposal)
    assert _mine(ada)[0]["status"] == "approved" and ada.entry(mine["id"])["copies"] == []
    state = _state(ada, mine["id"], acme)
    assert (state["copied"], state["copy"], state["behind"]) == (True, None, False)

    # From a workspace, to the organisation; by those who may change it.
    shared = lead.writes(sales, supplier, "Nuts")
    assert [x["space"] for x in shared["sharing"]] == [acme]
    assert ada.entry(shared["id"])["sharing"] == []
    body = {"source": shared["id"], "space": acme}
    assert _code(ada.post("/v1/proposals", body)) == (403, "not_allowed")
    stranger = levels.person("stranger", "kb.org_member", *levels.at())
    assert stranger.post("/v1/proposals", body).status_code == 404
    copy = _approved(curator, _propose(lead, shared["id"], acme))
    assert stranger.entry(copy)["title"] == "Nuts"
    # Not downwards, and not sideways.
    assert curator.entry(copy)["sharing"] == []
    for source, space in ((copy, sales), (shared["id"], closed), (shared["id"], sales)):
        r = curator.post("/v1/proposals", {"source": source, "space": space})
        assert r.status_code == 404
    assert curator.post("/v1/proposals", {"source": "ent_no", "space": acme}).status_code == 404


def test_a_curator_decides_on_their_own(curator: Person, sales: str, supplier: str) -> None:
    mine = curator.writes(curator.private(), supplier, "Bolt")
    body = {"source": mine["id"], "space": sales}
    made = curator.ok("POST", "/v1/proposals", json=body)
    assert made["decides"] is True
    assert curator.entry(_approved(curator, made["proposals"][0]))["space"] == sales


def test_what_is_the_same_is_not_proposed(
    ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt", city="Sofia")
    _shared(ada, lead, mine["id"], sales)
    body = {"source": mine["id"], "space": sales}
    assert _code(ada.post("/v1/proposals", body)) == (409, "same")
    # A change of what only she sees is no change to anyone else.
    assert ada.saves(mine, notes="Hush.").status_code == 200
    assert _state(ada, mine["id"], sales)["behind"] is False
    assert _code(ada.post("/v1/proposals", body)) == (409, "same")
    assert ada.saves(ada.entry(mine["id"]), city="Varna").status_code == 200
    assert _state(ada, mine["id"], sales)["behind"] is True
    assert ada.post("/v1/proposals", body).status_code == 201


def test_proposals_of_those_who_left_wait_out_of_sight(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    proposal = _propose(ada, mine["id"], sales)
    levels.heard(levels.fake.unbind(ada.sub))
    levels.settle()
    assert _waits(lead) == [] and _approve(lead, proposal, revision=1).status_code == 404
    assert lead.get(f"/v1/proposals/{proposal}").status_code == 404
    (sees,) = lead.tree()["organisations"]
    assert [w["waiting"] for w in sees["workspaces"]] == [0]
    levels.give(ada.sub, "kb.ws_viewer", *levels.at(workspace=sales))
    levels.settle()
    (sees,) = lead.tree()["organisations"]
    assert [w["waiting"] for w in sees["workspaces"]] == [1]
    _approved(lead, proposal)


def test_what_is_erased_is_no_longer_proposed(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    proposal = _propose(ada, mine["id"], sales)
    assert ada.call("DELETE", f"/v1/entries/{mine['id']}").status_code == 202
    assert _waits(lead) == [] and levels.rows(Proposal) == []
    assert lead.get(f"/v1/proposals/{proposal}").status_code == 404
    levels.settle()
    doc = ada.has(ada.private(), "Barley.")
    _propose(ada, doc, sales)
    assert ada.call("DELETE", f"/v1/documents/{doc}").status_code == 202
    assert levels.rows(Proposal) == []


def test_the_log_says_who_proposed_and_who_decided(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    for title in ("Bolt", "Nuts", "Gone"):
        mine = ada.writes(ada.private(), supplier, title)
        proposal = _propose(ada, mine["id"], sales)
        if title == "Bolt":
            _approved(lead, proposal)
        elif title == "Nuts":
            lead.post(f"/v1/proposals/{proposal}/decline", {})
        else:
            ada.call("DELETE", f"/v1/proposals/{proposal}")
    log = [
        (a.actor, a.action) for a in levels.rows(Audit) if a.action.startswith("proposal.")
    ]
    made = (ada.sub, "proposal.made")
    assert log == [
        made, (lead.sub, "proposal.approved"), made, (lead.sub, "proposal.declined"),
        made, (ada.sub, "proposal.withdrawn"),
    ]


# ---- links ------------------------------------------------------------------------------------


def test_links_lead_to_what_the_others_see(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    own = ada.private()
    secret = ada.writes(own, supplier, f"The {SECRET}")
    there = lead.writes(sales, supplier, "There already")
    levels.give(ada.sub, "kb.org_member", *levels.at())
    wide = curator.writes(acme, supplier, "Wide")
    mine = ada.writes(own, supplier, "Bolt", see=[secret["id"], there["id"], wide["id"]])
    proposal = _propose(ada, mine["id"], sales)
    r = lead.call("GET", f"/v1/proposals/{proposal}")
    assert SECRET not in r.text and secret["id"] not in r.text
    # She does not read the organisation's: she is not told of it.
    assert [x["title"] for x in r.json()["entry"]["links"]["see"]] == ["There already"]
    copy = _approved(lead, proposal)
    titles = [x["title"] for x in ada.entry(copy)["links"]["see"]]
    assert titles == ["There already", "Wide"]
    assert [x["title"] for x in lead.entry(copy)["links"]["see"]] == ["There already"]


def test_a_link_comes_once_both_are_there(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    nuts = ada.writes(own, supplier, "Nuts")
    bolt = ada.writes(own, supplier, "Bolt", see=[nuts["id"]])
    first, second = ada.ok(
        "POST", "/v1/proposals", json={"source": bolt["id"], "space": sales, "also": [nuts["id"]]}
    )["proposals"]
    shown = _shown(lead, first)
    assert shown["entry"]["links"] == {}
    assert shown["also"] == [{"id": second, "title": "Nuts"}]
    bolts = _approved(lead, first)
    assert lead.entry(bolts)["links"] == {}
    nutss = _approved(lead, second)
    assert [x["id"] for x in lead.entry(bolts)["links"]["see"]] == [nutss]
    assert lead.entry(bolts)["version"] == 2
    assert _state(ada, bolt["id"], sales)["behind"] is False
    # Someone there took the link away again: it stays away.
    assert lead.saves(lead.entry(bolts), see=[]).status_code == 200
    ada.saves(nuts, "Nuts Ltd")
    proposal = _propose(ada, nuts["id"], sales)
    _approve(lead, proposal, into=nutss, version=lead.entry(nutss)["version"])
    assert lead.entry(nutss)["title"] == "Nuts Ltd" and lead.entry(bolts)["links"] == {}


def test_two_that_lead_to_each_other(
    ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    nuts = ada.writes(own, supplier, "Nuts")
    bolt = ada.writes(own, supplier, "Bolt", see=[nuts["id"]])
    assert ada.saves(nuts, see=[bolt["id"]]).status_code == 200
    bolts = _shared(ada, lead, bolt["id"], sales)
    nutss = _shared(ada, lead, nuts["id"], sales)
    assert [x["id"] for x in lead.entry(nutss)["links"]["see"]] == [bolts]
    assert [x["id"] for x in lead.entry(bolts)["links"]["see"]] == [nutss]


# ---- its type -----------------------------------------------------------------------------------


def test_an_entry_brings_its_type(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str
) -> None:
    own = ada.private()
    hidden = {"key": "old", "label": f"Old {SECRET}", "kind": "text", "hidden": True}
    recipe = ada.makes_type(own, CITY, NOTES, name="Recipe")
    soup = ada.writes(own, recipe, "Soup", city="Sofia", notes="Hush")
    _retype(ada, own, recipe, CITY, {**NOTES, "label": SECRET}, hidden)
    proposal = _propose(ada, soup["id"], sales)
    r = lead.call("GET", f"/v1/proposals/{proposal}")
    shown = r.json()
    assert (shown["type_there"], shown["type"]["name"], shown["type"]["id"]) == (
        False, "Recipe", "",
    )
    assert [f["key"] for f in shown["type"]["fields"]] == ["city"] and SECRET not in r.text
    copy = lead.entry(_approved(lead, proposal))
    made = copy["type"]
    assert (made["name"], made["key"], made["space"]) == ("Recipe", "recipes", sales)
    assert [f["key"] for f in made["fields"]] == ["city"] and made["id"] != recipe
    # The next one has the same.
    salad = ada.writes(own, recipe, "Salad")
    again = _propose(ada, salad["id"], sales)
    assert _shown(lead, again)["type_there"] is True
    assert lead.entry(_approved(lead, again))["type"]["id"] == made["id"]
    # And one level on.
    wide = curator.entry(_approved(curator, _propose(lead, copy["id"], acme)))
    assert wide["type"]["space"] == acme and wide["title"] == "Soup"
    assert ada.entry(soup["id"])["type"]["id"] == recipe  # hers stays


def test_an_entry_takes_a_type_that_is_there(
    ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    firm = ada.makes_type(
        own, CITY, {"key": "status", "label": "Status", "kind": "text"}, name="Firm"
    )
    mine = ada.writes(own, firm, "Bolt", city="Sofia", status="fine")
    proposal = _propose(ada, mine["id"], sales)
    shown = _shown(lead, proposal)
    assert [t["id"] for t in shown["types"]] == [supplier] and shown["chosen"] == ""
    shown = _shown(lead, proposal, type=supplier)
    assert (shown["chosen"], shown["type"]["id"]) == (supplier, supplier)
    # What it has a field for, of the same kind.
    assert shown["entry"]["values"] == {"city": "Sofia"}
    assert _code(_approve(lead, proposal, type=firm)) == (422, "bad_type")
    copy = lead.entry(_approved(lead, proposal, type=supplier))
    assert (copy["type"]["id"], copy["values"]) == (supplier, {"city": "Sofia"})
    # Its later changes go there too.
    assert ada.saves(mine, city="Varna").status_code == 200
    assert _compared(lead, _propose(ada, mine["id"], sales))["city"] == (
        "Sofia", "Varna", "proposed",
    )


def test_what_the_other_type_shows_to_the_owner_alone_is_left_out(
    levels: Levels, ada: Person, lead: Person, sales: str
) -> None:
    own = ada.private()
    mine = ada.writes(
        own, ada.makes_type(own, CITY, {**NOTES, "shown_to": "agents"}, name="Firm"), "Bolt",
        city="Sofia", notes=SECRET,
    )  # fmt: skip
    there = lead.makes_type(sales, CITY, NOTES, name="Company")
    proposal = _propose(ada, mine["id"], sales)
    assert _shown(lead, proposal, type=there)["entry"]["values"] == {"city": "Sofia"}
    copy = _approved(lead, proposal, type=there)
    assert lead.entry(copy)["values"] == {"city": "Sofia"}
    # Not even where nobody sees it.
    (kept,) = [x for x in levels.rows(Entry) if x.id == copy]
    assert SECRET not in kept.data


def test_a_short_field_takes_no_long_text(ada: Person, lead: Person, sales: str) -> None:
    own = ada.private()
    long = {"key": "about", "label": "About", "kind": "text", "long": True}
    short = {**long, "long": False}
    mine = ada.writes(
        own, ada.makes_type(own, long, name="Essay"), "Bolt", about="One.\n\nTwo."
    )
    there = lead.makes_type(sales, short, name="Line")
    copy = _approved(lead, _propose(ada, mine["id"], sales), type=there)
    assert lead.entry(copy)["values"] == {}
    line = ada.writes(own, ada.makes_type(own, short, name="Line"), "Nuts", about="One.")
    essays = lead.makes_type(sales, long, name="Essay")
    copy = _approved(lead, _propose(ada, line["id"], sales), type=essays)
    assert lead.entry(copy)["values"] == {"about": "One."}


def test_a_type_that_is_no_longer_offered(
    ada: Person, lead: Person, curator: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    proposal = _propose(ada, mine["id"], sales)
    assert curator.call("DELETE", f"/v1/types/{supplier}").status_code == 200
    assert _code(_approve(lead, proposal)) == (409, "type_retired")
    other = ada.entry(mine["id"])
    body = {"source": other["id"], "space": sales}
    assert _code(ada.post("/v1/proposals", body)) == (409, "type_retired")


# ---- what changes later, and what is there already ----------------------------------------------


def test_a_later_change_is_taken_over_field_by_field(
    ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(
        ada.private(), supplier, "Bolt", city="Sofia", status="Open", email="a@example.test"
    )
    copy = _shared(ada, lead, mine["id"], sales)
    # She changes the city and takes the address away; they change the status.
    assert ada.saves(mine, city="Varna", email=None).status_code == 200
    assert lead.saves(lead.entry(copy), status="Won").status_code == 200
    proposal = _propose(ada, mine["id"], sales)
    shown = _shown(lead, proposal)
    assert (shown["copied"], shown["into"]["id"], shown["alike"]) == (True, copy, [])
    assert _compared(lead, proposal) == {
        "city": ("Sofia", "Varna", "proposed"),
        "email": ("a@example.test", None, "proposed"),
        "status": ("Won", "Open", "now"),
    }
    version = shown["into"]["version"]
    r = _approve(lead, proposal, version=version - 1)
    assert _code(r) == (409, "changed")
    picks = {"city": "proposed", "email": "now", "status": "now"}
    assert _approved(lead, proposal, version=version, picks=picks) == copy
    entry = lead.entry(copy)
    assert entry["values"] == {"city": "Varna", "email": "a@example.test", "status": "Won"}
    assert entry["version"] == version + 1 and len(_titles(lead, sales)) == 1
    assert _state(ada, mine["id"], sales)["behind"] is False


def test_one_that_is_there_already(
    levels: Levels, ada: Person, lead: Person, reader: Person, curator: Person, acme: str,
    sales: str, supplier: str,
) -> None:
    levels.give(reader.sub, "kb.ws_editor", *levels.at(workspace=sales))
    private = reader.writes(reader.private(), supplier, f"The {SECRET}")
    bolt = reader.writes(
        sales, supplier, "Bolt Ltd", city="Sofia", topics=["Steel"], see=[private["id"]]
    )
    nuts = lead.writes(sales, supplier, "Nuts")
    mine = ada.writes(
        ada.private(), supplier, "BOLT ltd", city="Varna", status="Open",
        topics=["steel", "Copper"], see=[nuts["id"]],
    )  # fmt: skip
    proposal = _propose(ada, mine["id"], sales)
    assert [x["id"] for x in _shown(lead, proposal)["alike"]] == [bolt["id"]]
    r = lead.call("GET", f"/v1/proposals/{proposal}", params={"into": bolt["id"]})
    assert SECRET not in r.text
    found = _compared(lead, proposal, into=bolt["id"])
    assert found["title"] == ("Bolt Ltd", "BOLT ltd", "now")
    assert found["city"] == ("Sofia", "Varna", "now")
    assert found["status"] == (None, "Open", "proposed")
    assert found["topics"] == (["Steel"], ["steel", "Copper"], "both")
    assert ([x["title"] for x in found["see"][1]], found["see"][2]) == (["Nuts"], "proposed")
    picks = {k: pick for k, (_, _, pick) in found.items()}
    r = _into(lead, proposal, bolt["id"], picks)
    assert r.json() == {"kind": "entry", "id": bolt["id"]}
    entry = reader.entry(bolt["id"])
    assert entry["title"] == "Bolt Ltd"
    assert entry["values"] == {"city": "Sofia", "status": "Open", "topics": ["Copper", "Steel"]}
    # The link that she could not see is still there.
    assert {x["title"] for x in entry["links"]["see"]} == {"Nuts", f"The {SECRET}"}
    assert _titles(lead, sales) == ["Bolt Ltd", "Nuts"]
    assert [x["id"] for x in ada.entry(mine["id"])["copies"]] == [bolt["id"]]
    # From now on it is hers as much as theirs.
    assert _state(ada, mine["id"], sales)["copied"] is True


@pytest.mark.parametrize(
    ("there", "alike"),
    [
        ({"title": "lovelace  ADA"}, True),
        ({"title": "Ada Lovelase"}, True),
        ({"title": "Countess", "phone": "0088 123-456"}, True),
        ({"title": "Countess", "email": "ADA@example.test"}, True),
        ({"title": "Countess"}, False),
        ({"title": "Grace Hopper", "phone": "0088 123 457"}, False),
    ],
)
def test_what_may_be_the_same(
    ada: Person, lead: Person, sales: str, supplier: str, there: dict[str, str], alike: bool
) -> None:
    values = {k: v for k, v in there.items() if k != "title"}
    other = lead.writes(sales, supplier, there["title"], **values)
    mine = ada.writes(
        ada.private(), supplier, "Ada Lovelace", phone="0088/123456", email="ada@example.test"
    )
    found = _shown(lead, _propose(ada, mine["id"], sales))["alike"]
    assert [x["id"] for x in found] == ([other["id"]] if alike else [])


def test_it_goes_into_nothing_else(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    proposal = _propose(ada, mine["id"], sales)
    other = lead.makes_type(sales, CITY, name="Other")
    wrong = lead.writes(sales, other, "Bolt")
    wide = curator.writes(acme, supplier, "Bolt")
    gone = lead.writes(sales, supplier, "Bolt")
    assert lead.call("DELETE", f"/v1/entries/{gone['id']}").status_code == 202
    for into, expected in (
        (wrong["id"], (422, "bad_type")),
        (wide["id"], (409, "gone")),
        (gone["id"], (409, "gone")),
        (mine["id"], (409, "gone")),
        ("ent_no", (409, "gone")),
    ):
        assert _code(_approve(lead, proposal, into=into, version=1)) == expected, into
        assert _shown(lead, proposal, into=into)["into"] is None
    levels.settle()
    assert _titles(lead, sales) == ["Bolt"] and len(_waits(lead)) == 1


# ---- files ---------------------------------------------------------------------------------------


def test_files_go_along(
    levels: Levels, ada: Person, lead: Person, reader: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    offer = _file(ada, mine["id"], "Steel from Bolt.")
    secret = _file(ada, mine["id"], f"The {SECRET}.", "secret.md")
    levels.settle()
    proposal = _propose(ada, mine["id"], sales, leave_out=[secret])
    r = lead.call("GET", f"/v1/proposals/{proposal}")
    (shown,) = r.json()["entry"]["files"]
    assert (shown["id"], shown["name"], shown["stale"]) == (offer, "offer.md", False)
    assert "secret" not in r.text
    # Who decides can look at what was proposed, and at nothing else.
    looked = lead.get(f"/v1/proposals/{proposal}/files/{offer}")
    assert looked.status_code == 200 and b"Steel from Bolt." in looked.content
    for person, doc in ((lead, secret), (reader, offer), (ada, offer), (lead, "doc_no")):
        assert person.get(f"/v1/proposals/{proposal}/files/{doc}").status_code == 404
    assert lead.get(f"/v1/documents/{offer}").status_code == 404

    copy = _approved(lead, proposal)
    (file,) = reader.entry(copy)["files"]
    assert (file["name"], file["status"], file["field"]) == ("offer.md", "ok", "papers")
    assert file["id"] != offer and file["added_by"]["name"] == "Ada"
    original = reader.get(f"/v1/documents/{file['id']}/original")
    assert b"Steel from Bolt." in original.content
    assert "Steel from Bolt" in reader.found("steel") and SECRET not in reader.found(SECRET)
    assert lead.get(f"/v1/proposals/{proposal}/files/{offer}").status_code == 404
    # What she left out is no change.
    assert _state(ada, mine["id"], sales)["behind"] is False
    assert all(d.copy_of is None for d in levels.rows(Document))
    # Hers goes, theirs stays.
    ada.call("DELETE", f"/v1/entries/{mine['id']}")
    levels.settle()
    assert reader.get(f"/v1/documents/{file['id']}/original").status_code == 200


def test_who_decides_can_leave_files_out(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    one, _two = _file(ada, mine["id"], "One."), _file(ada, mine["id"], "Two.", "two.md")
    levels.settle()
    copy = _approved(lead, _propose(ada, mine["id"], sales), leave_out=[one])
    assert [f["name"] for f in lead.entry(copy)["files"]] == ["two.md"]


def test_a_file_nobody_looked_at_is_not_copied(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    offer = _file(ada, mine["id"], "Steel.")
    levels.settle()
    proposal = _propose(ada, mine["id"], sales)
    levels.set(Document, offer, added_at="2026-01-01T00:00:00+00:00")  # replaced since
    (shown,) = _shown(lead, proposal)["entry"]["files"]
    assert shown["stale"] is True
    assert lead.get(f"/v1/proposals/{proposal}/files/{offer}").status_code == 404
    copy = _approved(lead, proposal)
    assert lead.entry(copy)["files"] == []
    assert _state(ada, mine["id"], sales)["behind"] is True
    # Nor is one that is replaced between the decision and the copying.
    again = _propose(ada, mine["id"], sales)
    assert _approve(lead, again, version=lead.entry(copy)["version"]).status_code == 200
    levels.set(Document, offer, added_at="2026-01-02T00:00:00+00:00")
    levels.settle()
    (file,) = lead.entry(copy)["files"]
    assert file["status"] == "failed" and "changed or erased" in file["error"]
    assert "Steel" not in lead.found("steel")


def test_the_owners_own_links_and_files_stay(
    levels: Levels, curator: Person, ada: Person, lead: Person, acme: str, sales: str
) -> None:
    knows = {"key": "knows", "label": "Knows", "kind": "link", "shown_to": "owner"}
    own = {"key": "own", "label": "My papers", "kind": "file", "shown_to": "owner"}
    kind = curator.makes_type(acme, SEE, knows, PAPERS, own, name="Supplier")
    friend = lead.writes(sales, kind, "Friend")
    other = lead.writes(sales, kind, "Other")
    mine = ada.writes(
        ada.private(), kind, "Bolt", see=[other["id"]], knows=[friend["id"]]
    )  # fmt: skip
    _file(ada, mine["id"], "Steel.")
    hers = _file(ada, mine["id"], f"The {SECRET}.", "hers.md", field="own")
    levels.settle()
    proposal = _propose(ada, mine["id"], sales)
    # Although who decides reads the entry that the link leads to.
    r = lead.call("GET", f"/v1/proposals/{proposal}")
    shown = r.json()["entry"]
    assert {k: [x["title"] for x in v] for k, v in shown["links"].items()} == {"see": ["Other"]}
    assert [f["name"] for f in shown["files"]] == ["offer.md"]
    assert "hers.md" not in r.text and friend["id"] not in r.text
    assert lead.get(f"/v1/proposals/{proposal}/files/{hers}").status_code == 404
    (kept,) = levels.rows(Proposal)
    assert friend["id"] not in kept.data and hers not in kept.data

    copy = lead.entry(_approved(lead, proposal))
    assert list(copy["links"]) == ["see"]
    assert [f["name"] for f in copy["files"]] == ["offer.md"]
    assert SECRET not in lead.found(SECRET)
    links = [x for x in levels.rows(EntryLink) if x.entry_id == copy["id"]]
    assert [(x.field, x.target_id) for x in links] == [("see", other["id"])]
    # To her it is no change either.
    _file(ada, mine["id"], "More.", "more.md", field="own")
    levels.settle()
    assert ada.saves(ada.entry(mine["id"]), knows=[]).status_code == 200
    assert _state(ada, mine["id"], sales)["behind"] is False


def test_files_that_are_not_ready_stay(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    _file(ada, mine["id"], DOUBTFUL)
    levels.settle()
    (file,) = ada.entry(mine["id"])["files"]
    assert file["status"] == "held"
    proposal = _propose(ada, mine["id"], sales)
    assert _shown(lead, proposal)["entry"]["files"] == []
    assert lead.entry(_approved(lead, proposal))["files"] == []
    assert _state(ada, mine["id"], sales)["behind"] is False


def test_the_copy_is_scanned(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    """Her file came in while nothing was scanned."""
    mine = ada.writes(ada.private(), supplier, "Bolt")
    api._runtime["content_security_enabled"] = False
    _file(ada, mine["id"], DOUBTFUL)
    levels.settle()
    api._runtime["content_security_enabled"] = True
    assert [f["status"] for f in ada.entry(mine["id"])["files"]] == ["ok"]
    copy = _shared(ada, lead, mine["id"], sales)
    assert [f["status"] for f in lead.entry(copy)["files"]] == ["held"]
    assert "barley" not in lead.found("barley")


def test_the_original_goes_before_it_is_copied(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    offer = _file(ada, mine["id"], "Steel.")
    levels.settle()
    proposal = _propose(ada, mine["id"], sales)
    copy = _approve(lead, proposal).json()["id"]
    assert ada.call("DELETE", f"/v1/documents/{offer}").status_code == 202
    levels.settle()
    (file,) = lead.entry(copy)["files"]
    assert file["status"] == "failed" and file["error"]
    assert lead.call("DELETE", f"/v1/documents/{file['id']}").status_code == 202
    levels.settle()
    assert lead.entry(copy)["files"] == []


def test_the_copy_goes_before_it_is_copied(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    _file(ada, mine["id"], "Steel.")
    levels.settle()
    copy = _approve(lead, _propose(ada, mine["id"], sales)).json()["id"]
    assert lead.call("DELETE", f"/v1/entries/{copy}").status_code == 202
    levels.settle()
    assert [e.id for e in levels.rows(Entry)] == [mine["id"]]
    assert _at_pipeline(levels, sales) == {}
    assert len(levels.rows(Document)) == 1


def test_the_pipeline_forgets_the_copying(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """It was restarted: the copying begins again."""
    mine = ada.writes(ada.private(), supplier, "Bolt")
    _file(ada, mine["id"], "Steel.")
    levels.settle()
    copy = _approve(lead, _propose(ada, mine["id"], sales)).json()["id"]
    levels.round()  # begun
    (row,) = [d for d in levels.rows(Document) if d.entry_id == copy]
    assert (row.status, bool(row.job_id), bool(row.doc_id)) == ("reading", True, True)
    levels.set(Document, row.id, job_id="job_gone")
    levels.settle()
    (file,) = lead.entry(copy)["files"]
    assert (file["status"], file["error"]) == ("ok", "")


def test_the_pipeline_is_away(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    mine = ada.writes(ada.private(), supplier, "Bolt")
    _file(ada, mine["id"], "Steel.")
    levels.settle()
    pipeline = levels.service.pipeline

    async def _away(*_: Any) -> Any:
        raise worker_module.Refused(503, "unavailable", "away")

    with monkeypatch.context() as m:
        m.setattr(pipeline, "copy_document", _away)
        copy = _approve(lead, _propose(ada, mine["id"], sales)).json()["id"]
        assert levels.round() and levels.round()
        assert [f["status"] for f in lead.entry(copy)["files"]] == ["reading"]
    levels.settle()
    assert [f["status"] for f in lead.entry(copy)["files"]] == ["ok"]


# ---- documents -----------------------------------------------------------------------------------


def test_a_document_is_proposed(
    levels: Levels, ada: Person, lead: Person, reader: Person, sales: str
) -> None:
    own = ada.private()
    doc = ada.has(own, "Barley grows.", "barley.md")
    shown = ada.ok("GET", f"/v1/documents/{doc}")
    assert [x["space"] for x in shown["sharing"]][0] == sales
    proposal = _propose(ada, doc, sales)
    (wait,) = _waits(lead)
    assert (wait["kind"], wait["title"], wait["type"]) == ("document", "barley.md", None)
    found = _shown(lead, proposal)
    assert (found["document"]["name"], found["taken"], found["stale"]) == (
        "barley.md", False, False,
    )
    looked = lead.get(f"/v1/proposals/{proposal}/files/{doc}")
    assert b"Barley grows." in looked.content
    copy = _approved(lead, proposal)
    read = reader.ok("GET", f"/v1/documents/{copy}")
    assert (read["status"], read["name"], read["title"]) == ("ok", "barley.md", "barley.md")
    assert "Barley grows." in read["text"] and "Barley grows" in reader.found("barley")
    assert read["sharing"] == []

    # It is replaced: the copy is behind, until that is approved too.
    assert ada.add(own, "Oats grow.", "barley.md", replace="true").status_code == 202
    levels.set(Document, doc, added_at="2031-01-01T00:00:00+00:00")
    levels.settle()
    state = ada.ok("GET", f"/v1/documents/{doc}")["sharing"][0]
    assert (state["behind"], state["copy"]) == (True, copy)
    again = _propose(ada, doc, sales)
    assert _shown(lead, again)["copied"] is True
    assert _approved(lead, again) == copy
    assert "Oats grow." in reader.ok("GET", f"/v1/documents/{copy}")["text"]
    assert "Barley grows" not in reader.found("barley")
    assert [d["name"] for d in reader.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]] == [
        "barley.md"
    ]


def test_a_document_of_that_name_is_there(
    levels: Levels, ada: Person, lead: Person, sales: str
) -> None:
    theirs = lead.has(sales, "Theirs.", "barley.md")
    doc = ada.has(ada.private(), "Hers.", "barley.md")
    proposal = _propose(ada, doc, sales)
    assert _shown(lead, proposal)["taken"] is True
    assert _code(_approve(lead, proposal)) == (409, "name_taken")
    assert "Theirs." in lead.ok("GET", f"/v1/documents/{theirs}")["text"]
    assert _approved(lead, proposal, replace=True) == theirs
    assert "Hers." in lead.ok("GET", f"/v1/documents/{theirs}")["text"]


def test_a_document_that_cannot_be_proposed(
    levels: Levels, ada: Person, lead: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    r = ada.add(own, "Barley.", "barley.md")
    body = {"source": r.json()["id"], "space": sales}
    assert _code(ada.post("/v1/proposals", body)) == (409, "not_ready")
    levels.settle()
    proposal = _propose(ada, body["source"], sales)
    levels.set(Document, body["source"], added_at="2031-01-01T00:00:00+00:00")
    assert _shown(lead, proposal)["stale"] is True
    assert _code(_approve(lead, proposal)) == (409, "changed")
    # A file goes with its entry.
    entry = ada.writes(own, supplier, "Bolt")
    file = _file(ada, entry["id"], "Steel.")
    levels.settle()
    assert ada.ok("GET", f"/v1/documents/{file}")["sharing"] == []
    r = ada.post("/v1/proposals", {"source": file, "space": sales})
    assert r.status_code == 404
    viewed = lead.has(sales, "Oats.", "oats.md")
    assert _code(ada.post("/v1/proposals", {"source": viewed, "space": sales}))[0] == 403


# ---- erasing it everywhere -----------------------------------------------------------------


def test_somebody_wants_everything_about_them_erased(
    levels: Levels, ada: Person, lead: Person, reader: Person, curator: Person, acme: str,
    sales: str, supplier: str,
) -> None:
    own = ada.private()
    mine = ada.writes(own, supplier, "Ada Lovelace", notes="Hush.", city="London")
    _file(ada, mine["id"], "A letter.")
    other = ada.writes(own, supplier, "Bolt", see=[mine["id"]])
    levels.settle()
    copy = _shared(ada, lead, mine["id"], sales)
    wide = _approved(curator, _propose(lead, copy, acme))
    # Someone else's, put together with it.
    theirs = reader.writes(reader.private(), supplier, "Ada Lovelace", city="Paris")
    proposal = _propose(reader, theirs["id"], sales)
    _into(lead, proposal, copy, {"city": "now"})
    waiting = lead.writes(sales, supplier, "Charles", see=[copy])
    _propose(lead, waiting["id"], acme)

    for person, status in ((reader, 403), (ada, 403), (lead, 403)):
        r = person.post(f"/v1/entries/{copy}/erase-everywhere")
        assert r.status_code == status
    assert ada.post(f"/v1/entries/{wide}/erase-everywhere").status_code == 404
    r = curator.post(f"/v1/entries/{wide}/erase-everywhere")
    assert (r.status_code, r.json()) == (202, {"erased": wide})
    for person, entry in ((ada, mine["id"]), (lead, copy), (curator, wide),
                          (reader, theirs["id"])):
        assert person.get(f"/v1/entries/{entry}").status_code == 404
    levels.settle()
    assert {e.id for e in levels.rows(Entry)} == {other["id"], waiting["id"]}
    assert levels.rows(Document) == [] and levels.rows(Copy) == []
    for space in (own, sales, acme, reader.private()):
        assert "Ada Lovelace" not in _at_pipeline(levels, space)
    assert ada.entry(other["id"])["links"] == {}

    # Those who kept it for themselves are told, without a name.
    for person, told in ((ada, 1), (reader, 1), (lead, 0), (curator, 0)):
        found = person.ok("GET", "/v1/notices")["notices"]
        assert [n["code"] for n in found] == ["entry_erased"] * told
    (notice,) = ada.ok("GET", "/v1/notices")["notices"]
    assert set(notice) == {"id", "at", "code"}
    ada.ok("DELETE", "/v1/notices", params={"up_to": notice["id"]})
    assert ada.ok("GET", "/v1/notices")["notices"] == []
    assert len(reader.ok("GET", "/v1/notices")["notices"]) == 1
    log = [(a.actor, a.subject) for a in levels.rows(Audit) if a.action.endswith("everywhere")]
    assert log == [(curator.sub, wide)]


def test_the_answer_tells_nothing(
    levels: Levels, curator: Person, acme: str, supplier: str
) -> None:
    alone = curator.writes(acme, supplier, "Alone")
    r = curator.post(f"/v1/entries/{alone['id']}/erase-everywhere")
    assert (r.status_code, r.json()) == (202, {"erased": alone["id"]})
    # Nor is there a notice to those who asked for it, of what they kept for themselves.
    mine = curator.writes(curator.private(), supplier, "Mine")
    wide = _shared(curator, curator, mine["id"], acme)
    curator.ok("POST", f"/v1/entries/{wide}/erase-everywhere")
    assert curator.get(f"/v1/entries/{mine['id']}").status_code == 404
    assert levels.rows(Notice) == []


def test_the_trace_of_one_that_is_gone_is_followed(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    """Hers -> the workspace's -> the organisation's: the one between is erased first."""
    mine = ada.writes(ada.private(), supplier, "Ada Lovelace")
    copy = _shared(ada, lead, mine["id"], sales)
    wide = _approved(curator, _propose(lead, copy, acme))
    lead.call("DELETE", f"/v1/entries/{copy}")
    levels.settle()
    curator.ok("POST", f"/v1/entries/{wide}/erase-everywhere")
    levels.settle()
    assert levels.rows(Entry) == [] and len(levels.rows(Notice)) == 1


# ---- people --------------------------------------------------------------------------------


def test_a_deleted_account_leaves_no_trace(
    levels: Levels, ada: Person, lead: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    shared = lead.writes(sales, supplier, "Bolt")
    _approved(curator, _propose(lead, shared["id"], acme))
    declined = lead.writes(sales, supplier, "Nuts")
    r = curator.post(f"/v1/proposals/{_propose(lead, declined['id'], acme)}/decline", {})
    assert r.status_code == 200
    mine = ada.writes(ada.private(), supplier, "Screw")
    copy = _shared(ada, lead, mine["id"], sales)
    assert ada.entry(copy)["created_by"]["name"] == "Ada"
    curator.ok("POST", f"/v1/entries/{copy}/erase-everywhere")
    for person in (lead, ada, curator):
        levels.heard(levels.fake.delete(person.sub))
    levels.settle()
    for space in levels.rows(Space):
        if space.kind == "private":
            levels.set(Space, space.id, erase_after="2000-01-01T00:00:00+00:00")
    levels.settle()
    with levels.service.db.session() as s:
        for table in ("proposals", "copies", "notices", "entries", "entry_versions", "audit"):
            rows = s.connection().exec_driver_sql(f"SELECT * FROM {table}").all()
            text = json.dumps([list(map(str, row)) for row in rows])
            for person in (lead, ada, curator):
                assert person.sub not in text, table
    assert len(levels.rows(Proposal)) == 2 and levels.rows(Notice) == []


def test_types_come_along_in_their_place(levels: Levels, ada: Person, lead: Person, sales: str
) -> None:
    """Adopted under a key that is taken: it gets one of its own."""
    own = ada.private()
    theirs = lead.makes_type(sales, STATUS, name="Recipe")
    recipe = ada.makes_type(own, CITY, name="Recipe")
    soup = ada.writes(own, recipe, "Soup", city="Sofia")
    copy = _shared(ada, lead, soup["id"], sales)
    made = lead.entry(copy)["type"]
    assert made["id"] != theirs and made["key"] == "recipes_2"
    keys = {t.key for t in levels.rows(EntryType) if t.space_id == sales}
    assert keys == {"recipes", "recipes_2"}
