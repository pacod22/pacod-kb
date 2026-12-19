"""A space as one file, and such a file taken into a space (kb_api/exporting.py)."""

from __future__ import annotations

import copy
from typing import Any

import pytest

from kb_api.db import Audit, Entry, EntryVersion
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
    {"key": "status", "label": "Status", "kind": "choice", "choices": ["Open", "Won"]},
    {"key": "vip", "label": "VIP", "kind": "yes_no"},
    {"key": "site", "label": "Site", "kind": "web"},
    {"key": "phone", "label": "Phone", "kind": "phone"},
    {"key": "fee", "label": "Fee", "kind": "money"},
    {"key": "skills", "label": "Skills", "kind": "tags"},
    {"key": "about", "label": "About", "kind": "text", "long": True},
    {"key": "see", "label": "See also", "kind": "link"},
    {"key": "papers", "label": "Papers", "kind": "file"},
]
VALUES: dict[str, Any] = {
    "email": "ada@example.test", "city": "Sofia", "staff": "12", "since": "2026-03-31",
    "status": "Won", "vip": True, "site": "https://www.example.test/a?b=1",
    "phone": "+359 88 12345", "fee": {"amount": "1250.5", "currency": "EUR"},
    "skills": ["red", "blue & green"], "about": "One line.\nAnother.",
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
def north(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme, "North")


@pytest.fixture()
def supplier(curator: Person, sales: str) -> str:
    return curator.makes_type(sales, *FIELDS, name="Supplier")


def _export(person: Person, space: str) -> dict[str, Any]:
    file: dict[str, Any] = person.ok("GET", f"/v1/spaces/{space}/export")
    return file


def _import(person: Person, space: str, file: dict[str, Any], **more: Any) -> Any:
    body = {"file": file, **more}
    return person.ok("POST", f"/v1/spaces/{space}/import/space", json=body)


def _what(told: dict[str, Any]) -> list[tuple[str, str]]:
    """What became of each entry, by title: those made at once are in no certain order."""
    return sorted((x["what"], x["title"]) for x in told["entries"])


def _of(file: dict[str, Any], title: str) -> dict[str, Any]:
    found: dict[str, Any] = next(e for e in file["entries"] if e["title"] == title)
    return found


def _there(person: Person, space: str) -> dict[str, dict[str, Any]]:
    """The entries in *space*, by title."""
    out = {}
    for kind in _types(person, space):
        found = person.ok("GET", f"/v1/spaces/{space}/entries", params={"type": kind["id"]})
        out |= {e["title"]: e for e in found["entries"]}
    return out


def _types(person: Person, space: str) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = person.ok("GET", f"/v1/spaces/{space}/types")["types"]
    return found


def _beta(levels: Levels, name: str = "Beta sales") -> tuple[Person, str]:
    """A curator of another organisation, Beta, and a workspace of it."""
    if not any(o.organisation_id == "org_beta" for o in levels.rows()):
        levels.add_organisation("Beta", "org_beta")
    other = levels.person("other", "kb.org_curator", *levels.at("org_beta"))
    (beta,) = [o["id"] for o in other.tree()["organisations"] if o["organisation_id"] == "org_beta"]
    return other, levels.workspace(other, beta, name)


def _links(entry: dict[str, Any]) -> dict[str, list[str]]:
    return {key: [x["title"] for x in to] for key, to in entry["links"].items()}


# ---- out and back in -------------------------------------------------------------------------


def test_a_space_goes_out_and_comes_back_in_elsewhere(
    levels: Levels, curator: Person, sales: str, north: str, supplier: str
) -> None:
    bolt = curator.writes(sales, supplier, "Bolt", **VALUES)
    nut = curator.writes(sales, supplier, "Nut", see=[bolt["id"]])
    curator.saves(curator.entry(bolt["id"]), see=[nut["id"]])  # they lead to each other
    stored = curator.entry(bolt["id"])["values"]
    assert set(stored) == set(VALUES)  # every kind of field but links and files
    file = _export(curator, sales)
    assert (file["format"], file["version"]) == ("pacod-kb space", 1)
    assert file["space"] == {"id": sales, "name": "Sales", "kind": "workspace"}
    assert [(t["id"], t["from"]) for t in file["types"]] == [(supplier, "space")]
    one = _of(file, "Bolt")
    assert set(one) == {
        "id", "family", "type", "title", "values", "links", "created_at", "changed_at",
    }  # fmt: skip
    assert one["values"] == stored and one["links"] == {"see": [nut["id"]]}

    told = _import(curator, north, file, dry=True)
    assert told["counts"] == {"add": 2} and _what(told) == [("add", "Bolt"), ("add", "Nut")]
    assert told["types"] == [{"name": "Suppliers", "key": "suppliers", "made": True}]
    assert _there(curator, north) == {}  # nothing was done

    told = _import(curator, north, file)
    assert told["counts"] == {"add": 2}
    assert all(not x["left_out"] for x in told["entries"])
    there = _there(curator, north)
    assert there["Bolt"]["values"] == stored
    assert _links(there["Bolt"]) == {"see": ["Nut"]} and _links(there["Nut"]) == {"see": ["Bolt"]}
    assert there["Bolt"]["id"] != bolt["id"] and there["Bolt"]["version"] == 1
    assert there["Bolt"]["created_by"]["sub"] == curator.sub
    (kind,) = [t for t in _types(curator, north) if t["space"] == north]
    assert kind["key"] == "suppliers" and kind["id"] != supplier
    assert [f["key"] for f in kind["fields"]] == [f["key"] for f in FIELDS]
    # Its first version says its links too.
    (first,) = [v for v in levels.rows(EntryVersion) if v.entry_id == there["Nut"]["id"]]
    assert there["Bolt"]["id"] in first.data
    levels.settle()
    assert _there(curator, north)["Nut"]["search"] == "ready"
    actions = [a.action for a in levels.rows(Audit)]
    # A dry run leaves nothing behind, in the audit log neither.
    assert actions.count("space.exported") == 1 and actions.count("space.imported") == 1


def test_what_is_there_already_stays_or_changes(
    curator: Person, sales: str, north: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    curator.writes(sales, supplier, "Nut")
    file = _export(curator, sales)
    # The same entries, in their own space.
    assert _what(_import(curator, sales, file)) == [("skip", "Bolt"), ("skip", "Nut")]
    changed = copy.deepcopy(file)
    _of(changed, "Bolt")["values"]["city"] = "Varna"
    _of(changed, "Bolt")["title"] = "Bolt Ltd"
    told = _import(curator, sales, changed, existing="update")
    assert _what(told) == [("change", "Bolt Ltd"), ("same", "Nut")]
    assert _there(curator, sales)["Bolt Ltd"]["values"] == {"city": "Varna"}
    # Elsewhere: what came from it before, renamed since, and what has the same title.
    _import(curator, north, file)
    curator.saves(_there(curator, north)["Nut"], "Nut M6")
    curator.writes(north, _there(curator, north)["Bolt"]["type"]["id"], "Washer")
    washer = {**_of(file, "Nut"), "id": "ent_washer", "family": "", "title": "Washer"}
    file["entries"].append(washer)
    assert _what(_import(curator, north, file)) == [
        ("skip", "Bolt"), ("skip", "Nut"), ("skip", "Washer"),
    ]  # fmt: skip
    assert len(_there(curator, north)) == 3


def test_two_entries_of_one_title_stay_two(
    curator: Person, sales: str, north: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Ada", email="ada@example.test")
    curator.writes(sales, supplier, "Ada", email="ada@other.test")
    curator.writes(sales, supplier, "Bob")
    curator.writes(sales, supplier, "Bob")
    told = _import(curator, north, _export(curator, sales))
    assert told["counts"] == {"add": 4}


def test_what_only_the_owner_sees_stays_in_private_spaces(
    levels: Levels, curator: Person, sales: str
) -> None:
    own = curator.private()
    notes = {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"}
    kind = curator.makes_type(own, {"key": "city", "label": "City", "kind": "text"}, notes)
    curator.writes(own, kind, "Bolt", city="Sofia", notes="Mine.")
    file = _export(curator, own)
    assert file["entries"][0]["values"] == {"city": "Sofia", "notes": "Mine."}
    told = _import(curator, sales, file)
    assert told["entries"][0]["left_out"] == {"notes": "There is no such field here."}
    assert _there(curator, sales)["Bolt"]["values"] == {"city": "Sofia"}
    (made,) = [t for t in _types(curator, sales) if t["space"] == sales]
    assert [f["key"] for f in made["fields"]] == ["city"]


def test_a_value_that_cannot_be_read_is_left_out_with_why(
    curator: Person, sales: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    file = _export(curator, sales)
    file["entries"][0]["values"]["city"] = ["not", "text"]
    told = _import(curator, curator.private(), file)
    assert [(x["title"], x["left_out"]) for x in told["entries"]] == [
        ("Bolt", {"city": "This is a text."})
    ]


def test_a_type_is_the_one_there_or_made(
    levels: Levels, curator: Person, acme: str, sales: str, north: str
) -> None:
    people = curator.makes_type(acme, {"key": "city", "label": "City", "kind": "text"},
                                name="Person")  # fmt: skip
    curator.writes(sales, people, "Ada", city="Sofia")
    file = _export(curator, sales)
    assert [(t["id"], t["from"]) for t in file["types"]] == [(people, "organisation")]
    # In the same organisation: its own.
    told = _import(curator, north, file)
    assert told["types"] == [{"name": "Persons", "key": "persons", "made": False}]
    assert _there(curator, north)["Ada"]["type"]["id"] == people
    # In another, whose type of that key has other fields: that one, with what fits.
    other, beta = _beta(levels)
    other.makes_type(beta, {"key": "city", "label": "City", "kind": "number"}, name="Person")
    told = _import(other, beta, file)
    assert told["types"] == [{"name": "Persons", "key": "persons", "made": False}]
    assert told["entries"][0]["left_out"] == {"city": "There is no such field here."}
    # One whose key is taken by a retired type gets another.
    _, gamma = _beta(levels, "Gamma")
    retired = other.makes_type(gamma, name="Person")
    other.writes(gamma, retired, "Old")
    other.ok("DELETE", f"/v1/types/{retired}")
    told = _import(other, gamma, file)
    assert told["types"] == [{"name": "Persons", "key": "persons_2", "made": True}]


def test_links_lead_where_the_importer_may_look(
    levels: Levels, curator: Person, acme: str, sales: str, north: str, supplier: str
) -> None:
    people = curator.makes_type(acme, name="Person")
    ada = curator.writes(acme, people, "Ada")
    curator.writes(sales, supplier, "Bolt", see=[ada["id"]])
    file = _export(curator, sales)
    assert file["elsewhere"] == {ada["id"]: "Ada"}
    _import(curator, north, file)
    assert _links(_there(curator, north)["Bolt"]) == {"see": ["Ada"]}
    # In another organisation, Ada is not there.
    other, beta = _beta(levels)
    told = _import(other, beta, file)
    assert told["entries"][0]["left_out"] == {"see": "“Ada”: It is not here."}
    assert _links(_there(other, beta)["Bolt"]) == {}


def test_a_family_stays_in_its_organisation(
    levels: Levels, curator: Person, sales: str, north: str, supplier: str
) -> None:
    bolt = curator.writes(sales, supplier, "Bolt")
    file = _export(curator, sales)
    _import(curator, north, file)
    other, beta = _beta(levels)
    _import(other, beta, file)
    forged = copy.deepcopy(file)
    forged["entries"][0] |= {"id": "ent_forged", "title": "Forged", "family": bolt["id"]}
    _import(other, beta, forged)
    # Erasing in Beta reaches nothing of Acme's, nor erasing in Acme anything of Beta's.
    for title in ("Bolt", "Forged"):
        erased = other.post(f"/v1/entries/{_there(other, beta)[title]['id']}/erase-everywhere")
        assert erased.status_code == 202
    assert set(_there(curator, sales)) == {"Bolt"}
    _import(other, beta, file)
    assert curator.post(f"/v1/entries/{bolt['id']}/erase-everywhere").status_code == 202
    assert set(_there(other, beta)) == {"Bolt"}
    assert _there(curator, north) == {}  # in Acme, what came from it goes with it


def test_two_types_of_one_key_stay_two(
    levels: Levels, curator: Person, acme: str, sales: str
) -> None:
    mine = curator.makes_type(sales, name="Thing")
    theirs = curator.makes_type(acme, name="Thing")  # the organisation's, made after
    curator.writes(sales, mine, "Mine")
    curator.writes(sales, theirs, "Theirs")
    file = _export(curator, sales)
    assert [t["key"] for t in file["types"]] == ["things", "things"]
    other, beta = _beta(levels)
    told = _import(other, beta, file)
    assert sorted(t["key"] for t in told["types"]) == ["things", "things_2"]
    assert told["counts"] == {"add": 2}


def test_an_entry_without_its_required_links_is_not_taken_in(
    curator: Person, sales: str, north: str
) -> None:
    kind = curator.makes_type(
        sales,
        {"key": "city", "label": "City", "kind": "text"},
        {"key": "boss", "label": "Boss", "kind": "link"},
    )
    boss = curator.writes(sales, kind, "Boss")
    middle = curator.writes(sales, kind, "Middle", boss=[boss["id"]])
    curator.writes(sales, kind, "Low", boss=[middle["id"]])
    file = _export(curator, sales)
    for one in file["types"]:
        one["definition"]["fields"][1]["required"] = True
    _of(file, "Boss")["title"] = ""  # the boss cannot be taken in, nor those below
    told = _import(curator, north, file)
    assert {x["title"]: (x["what"], x["left_out"]) for x in told["entries"]} == {
        "": ("wrong", {"title": "This has 1 to 200 characters."}),
        "Middle": ("wrong", {"boss": "This is needed."}),
        "Low": ("wrong", {"boss": "This is needed."}),
    }


# ---- who, and what is refused ----------------------------------------------------------------


def test_only_those_who_curate_a_space_move_it(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    file = _export(curator, sales)
    editor = levels.person("editor", "kb.ws_editor", *levels.at(workspace=sales))
    member = levels.person("member", "kb.org_member", *levels.at())
    stranger = levels.person("stranger")
    root = levels.person("root", "id.admin")
    for person, status in ((editor, 403), (member, 404), (stranger, 404), (root, 404)):
        assert person.call("GET", f"/v1/spaces/{sales}/export").status_code == status
        body = {"file": file, "dry": True}
        answer = person.call("POST", f"/v1/spaces/{sales}/import/space", json=body)
        assert answer.status_code == status
    # A private space's owner does.
    own = member.private()
    _import(member, own, file)
    assert set(_there(member, own)) == set()
    assert _export(member, own)["types"][0]["key"] == "suppliers"


def test_a_file_that_is_not_an_export_is_refused(
    curator: Person, sales: str, north: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt")
    file = _export(curator, sales)
    for wrong, code in (
        ({**file, "format": "something else"}, 422),
        ({**file, "version": 2}, 422),
        ({**file, "entries": file["entries"] * 2}, 422),
        ({**file, "types": [{**file["types"][0], "definition": {"name": "X"}}]}, 422),
    ):
        answer = curator.call("POST", f"/v1/spaces/{north}/import/space", json={"file": wrong})
        assert answer.status_code == code
    assert _there(curator, north) == {}


def test_entries_being_erased_stay_out(
    levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    bolt = curator.writes(sales, supplier, "Bolt")
    curator.writes(sales, supplier, "Nut")
    levels.set(Entry, bolt["id"], status="erasing")
    assert [e["title"] for e in _export(curator, sales)["entries"]] == ["Nut"]
