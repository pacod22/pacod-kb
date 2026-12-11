"""What becomes of a private space when its owner leaves (kb_api/leavers.py)."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest

from kb_api.db import Audit, Deletion, Document, Space
from kb_api.db import Person as Known
from kb_api.worker import DELETED
from pipeline import api
from tests.levels_support import ORG, Levels, Person, levels_database, levels_running

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

LONG_AGO = "2000-01-01T00:00:00+00:00"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def member(levels: Levels, acme: str) -> Person:
    return levels.person("member", "kb.org_member", *levels.at())


def _leaves(levels: Levels, person: Person) -> None:
    levels.heard(levels.fake.unbind(person.sub))
    levels.settle()


def _space(levels: Levels, space_id: str) -> Space | None:
    return next((x for x in levels.rows() if x.id == space_id), None)


def _status(levels: Levels, space_id: str) -> str:
    space = _space(levels, space_id)
    return "gone" if space is None else space.status


def test_it_is_locked_for_thirty_days(levels: Levels, member: Person) -> None:
    own = member.private()
    doc = member.has(own, "The nightingale sings.")
    _leaves(levels, member)
    space = _space(levels, own)
    assert space is not None and space.status == "locked"
    until = datetime.fromisoformat(space.erase_after or "") - datetime.now(UTC)
    assert timedelta(days=29, hours=23) < until <= timedelta(days=30)
    assert member.get(f"/v1/documents/{doc}").status_code == 404
    assert member.found() == ""
    # Locking it again changes nothing: the thirty days run from the day they left.
    levels.settle()
    assert (again := _space(levels, own)) and again.erase_after == space.erase_after

    # Back within the thirty days: everything is there again.
    levels.give(member.sub, "kb.org_member", *levels.at())
    levels.settle()
    assert member.private() == own
    assert "nightingale" in member.found()
    space = _space(levels, own)
    assert space is not None and space.locked_at is None and space.erase_after is None
    log = [a.action for a in levels.rows(Audit) if a.space_id == own and a.actor == "system"]
    assert log == ["space.locked", "space.unlocked"]


def test_it_is_closed_before_it_is_even_locked(levels: Levels, member: Person) -> None:
    own = member.private()
    doc = member.has(own, "The nightingale sings.")
    levels.heard(levels.fake.unbind(member.sub))
    assert _status(levels, own) == "active"  # no round has run yet
    assert member.get(f"/v1/spaces/{own}").status_code == 404
    assert member.get(f"/v1/documents/{doc}").status_code == 404
    assert member.found() == ""


def test_after_thirty_days_it_is_erased(levels: Levels, member: Person) -> None:
    own = member.private()
    member.has(own, "The nightingale sings.")
    project = (_space(levels, own) or Space()).project
    _leaves(levels, member)
    levels.set(Space, own, erase_after=LONG_AGO)
    levels.settle()
    assert _status(levels, own) == "gone"
    assert levels.rows(Document) == []
    with levels.kb.as_kb_api():
        assert levels.kb.get("/documents", project=project).status_code == 404
    # Coming back later, they begin anew.
    levels.give(member.sub, "kb.org_member", *levels.at())
    assert member.private() != own and member.found() == ""


def test_coming_back_on_the_last_day(levels: Levels, member: Person) -> None:
    own = member.private()
    member.has(own, "The nightingale sings.")
    _leaves(levels, member)
    levels.set(Space, own, erase_after=LONG_AGO)
    levels.give(member.sub, "kb.org_member", *levels.at())
    levels.settle()
    assert _status(levels, own) == "active"


def test_an_empty_one_is_not_kept(levels: Levels, member: Person) -> None:
    own = member.private()
    _leaves(levels, member)
    assert _status(levels, own) == "gone"


def test_only_the_last_role_matters(levels: Levels, acme: str, member: Person) -> None:
    curator = levels.person("curator", "kb.org_curator", *levels.at())
    sales = levels.workspace(curator, acme)
    own = member.private()
    member.has(own, "The nightingale sings.")
    levels.fake.unbind(member.sub)
    levels.give(member.sub, "kb.ws_viewer", *levels.at(workspace=sales))
    levels.settle()
    assert _status(levels, own) == "active"
    # And each organisation is a matter of its own.
    levels.add_organisation("Bolt", "org_bolt")
    levels.give(member.sub, "kb.org_member", *levels.at("org_bolt"))
    there = member.private("org_bolt")
    member.has(there, "The lark sings.")
    levels.fake.unbind(member.sub)
    levels.give(member.sub, "kb.org_member", *levels.at("org_bolt"))
    levels.settle()
    assert (_status(levels, own), _status(levels, there)) == ("locked", "active")
    # kb's shared roles and pacod-id's are not the organisation's.
    levels.heard(levels.fake.bind(member.sub, "kb.admin", ("platform",)))
    levels.heard(levels.fake.bind(member.sub, "id.admin", ("platform",)))
    levels.settle()
    assert _status(levels, own) == "locked"


def test_nobody_is_locked_out_on_an_old_copy_of_the_roles(
    levels: Levels, member: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    own = member.private()
    member.has(own, "The nightingale sings.")
    cache = levels.service.identity.cache
    with monkeypatch.context() as m:
        m.setattr(type(cache), "feed_age", property(lambda _self: 61.0))
        levels.heard(levels.fake.unbind(member.sub))
        levels.settle()
        assert _status(levels, own) == "active"
    levels.settle()
    assert _status(levels, own) == "locked"


# ---- while kb-api was down -------------------------------------------------------------------


@pytest.fixture()
def database(kb: Any, tmp_path: Path) -> Iterator[dict[str, str]]:
    with levels_database(kb.storage, tmp_path) as settings:
        yield settings


def test_leaving_while_kb_api_is_down(
    kb: Any, database: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    with levels_running(kb, database, monkeypatch) as levels:
        levels.add_organisation()
        member = levels.person("member", "kb.org_member", *levels.at())
        gone = levels.person("gone", "kb.org_member", *levels.at())
        own, theirs = member.private(), gone.private()
        member.has(own, "The nightingale sings.")
    levels.fake.forget(member.sub)  # no announcement
    levels.fake.delete(gone.sub)
    with levels_running(kb, database, monkeypatch, levels.fake) as again:
        again.settle()
        assert (_status(again, own), _status(again, theirs)) == ("locked", "gone")
        again.settle()
        assert again.fake.deletions_done == [gone.sub]


# ---- a deleted account -----------------------------------------------------------------------


def test_a_deleted_account(levels: Levels, acme: str) -> None:
    curator = levels.person("curator", "kb.org_curator", *levels.at())
    doc = curator.has(acme, "Something of everyone's.")
    own = curator.private()
    curator.has(own, "The nightingale sings.")
    colleague = levels.person("colleague", "kb.org_member", *levels.at())
    levels.heard(levels.fake.delete(curator.sub))
    levels.settle()
    # Held as any leaver's: pacod-id keeps asking until it is told that everything is erased.
    assert _status(levels, own) == "locked"
    assert [d.sub for d in levels.rows(Deletion)] == [curator.sub]
    assert levels.fake.deletions_done == []

    levels.set(Space, own, erase_after=LONG_AGO)
    levels.settle()
    levels.round()
    assert _status(levels, own) == "gone"
    assert levels.fake.deletions_done == [curator.sub]
    assert levels.rows(Deletion) == []
    # What they gave everyone stays, without them.
    assert colleague.get(f"/v1/documents/{doc}").json()["added_by"] == {"sub": DELETED, "name": ""}
    for kind in (Space, Document, Known, Audit):
        for row in levels.rows(kind):
            assert curator.sub not in str(vars(row)), kind
    # The pipeline has forgotten them too.
    assert curator.sub not in str(api._jobs)


def test_a_deleted_account_with_nothing_of_its_own(levels: Levels, member: Person) -> None:
    member.private()
    levels.heard(levels.fake.delete(member.sub))
    levels.settle()
    levels.round()
    assert levels.fake.deletions_done == [member.sub]
    assert levels.rows(Deletion) == []


def test_an_account_kb_never_knew(levels: Levels) -> None:
    levels.heard(levels.fake.delete("usr_stranger"))
    levels.settle()
    levels.round()
    assert levels.fake.deletions_done == ["usr_stranger"]


def test_pacod_id_is_told_only_when_it_is_true(
    levels: Levels, member: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    member.private()
    pipeline = levels.service.pipeline
    with monkeypatch.context() as m:
        m.setattr(pipeline, "erase_person", _down)
        levels.heard(levels.fake.delete(member.sub))
        for _ in range(3):
            levels.round()
        assert levels.fake.deletions_done == []
    levels.fake.unreachable = True
    levels.round()
    assert [d.sub for d in levels.rows(Deletion)] == [member.sub]
    levels.fake.unreachable = False
    levels.round()
    assert levels.fake.deletions_done == [member.sub] and levels.rows(Deletion) == []


async def _down(*_: Any) -> Any:
    from kb_api.errors import unavailable

    raise unavailable("The document store")


def test_there_is_no_private_space_outside_an_organisation(levels: Levels, acme: str) -> None:
    for role, path in (("kb.admin", ()), ("id.admin", ()), ("kb.agent", levels.at())):
        person = levels.person("someone", role, *path)
        trees = person.tree()["organisations"]
        assert all(o["private"] is None for o in trees), role
    assert [x.organisation_id for x in levels.rows() if x.kind == "private"] == []
    assert ORG in [x.organisation_id for x in levels.rows()]


# ---- what is recovered from it ---------------------------------------------------------------

SECRET = "nightingale"
FIELDS = (
    {"key": "city", "label": "City", "kind": "text"},
    {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"},
    {"key": "see", "label": "See", "kind": "link"},
    {"key": "papers", "label": "Papers", "kind": "file"},
)


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _recovers(curator: Person, private: str, to: str, *ids: str) -> Any:
    return curator.post(f"/v1/leavers/{private}/recover", {"space": to, "ids": list(ids)})


def test_the_curators_recover_what_someone_left(
    levels: Levels, acme: str, member: Person, curator: Person, sales: str
) -> None:
    own = member.private()
    kind = member.makes_type(own, *FIELDS, name="Firm")
    nuts = member.writes(own, kind, "Nuts")
    bolt = member.writes(own, kind, "Bolt", city="Sofia", notes=f"The {SECRET}.",
                         see=[nuts["id"]])  # fmt: skip
    r = member.call(
        "POST", f"/v1/entries/{bolt['id']}/files", data={"field": "papers"},
        files={"file": ("offer.md", b"# Offer\n\nSteel.\n")},
    )  # fmt: skip
    file = r.json()["id"]
    doc = member.has(own, "Barley grows.", "barley.md")
    _leaves(levels, member)

    (left,) = curator.ok("GET", f"/v1/spaces/{acme}/leavers")["leavers"]
    assert (left["person"]["name"], left["entries"], left["documents"]) == ("Member", 2, 1)
    r = curator.get(f"/v1/leavers/{own}")
    assert SECRET not in r.text
    seen = r.json()
    assert [(e["title"], e["values"], e["taken"]) for e in seen["entries"]] == [
        ("Bolt", [{"label": "City", "text": "Sofia"}], []), ("Nuts", [], []),
    ]
    assert [(d["name"], d["taken"]) for d in seen["documents"]] == [("barley.md", [])]

    # A file comes with its entry, and by itself it is not there.
    assert _recovers(curator, own, sales, file).status_code == 404
    r = _recovers(curator, own, sales, nuts["id"], bolt["id"], doc, doc)
    assert r.json() == {"recovered": 3}
    levels.settle()
    found = {e["title"]: e for e in curator.get("/v1/entries", space=sales).json()["entries"]}
    made = curator.entry(found["Bolt"]["id"])
    assert made["values"] == {"city": "Sofia"} and made["space"] == sales
    assert [x["title"] for x in made["links"]["see"]] == ["Nuts"]
    assert [(f["name"], f["status"]) for f in made["files"]] == [("offer.md", "ok")]
    assert made["created_by"]["name"] == "Curator" and made["originals"] == []
    assert "Barley grows" in curator.found("barley") and SECRET not in curator.found(SECRET)
    seen = curator.ok("GET", f"/v1/leavers/{own}")
    assert [x["taken"] for x in (*seen["entries"], *seen["documents"])] == [[sales]] * 3
    # What is there already is not taken a second time; another space can have it too.
    assert _recovers(curator, own, sales, bolt["id"], doc).json() == {"recovered": 0}
    assert _recovers(curator, own, acme, bolt["id"]).json() == {"recovered": 1}
    log = [
        (a.actor, a.subject) for a in levels.rows(Audit)
        if a.action == "leaver.recovered" and a.space_id == own
    ]
    assert log == [(curator.sub, x) for x in (nuts["id"], bolt["id"], doc, bolt["id"])]
    assert "leaver.viewed" in {a.action for a in levels.rows(Audit)}

    # They come back, and find it as it was.
    levels.give(member.sub, "kb.org_member", *levels.at())
    levels.settle()
    assert member.entry(bolt["id"])["values"]["notes"] == f"The {SECRET}."
    assert _recovers(curator, own, sales, doc).status_code == 404
    assert curator.ok("GET", f"/v1/spaces/{acme}/leavers")["leavers"] == []
    # And when the thirty days are over, the copies stay.
    _leaves(levels, member)
    levels.set(Space, own, erase_after=LONG_AGO)
    levels.settle()
    assert _status(levels, own) == "gone"
    assert curator.entry(made["id"])["files"][0]["status"] == "ok"
    assert curator.get(f"/v1/leavers/{own}").status_code == 404


def test_what_cannot_be_recovered(
    levels: Levels, acme: str, member: Person, curator: Person, sales: str
) -> None:
    own = member.private()
    doc = member.has(own, "Hers.", "barley.md")
    levels.set(Document, doc, status="held")
    other = member.has(own, "Hers.", "oats.md")
    curator.has(sales, "Theirs.", "oats.md")
    elsewhere = curator.has(curator.private(), "His.", "his.md")
    kind = member.makes_type(own, *FIELDS)
    gone = member.writes(own, kind, "Gone")
    member.call("DELETE", f"/v1/entries/{gone['id']}")
    _leaves(levels, member)
    for source, status, code in (
        (doc, 409, "not_ready"),
        (other, 409, "name_taken"),
        (elsewhere, 404, "not_found"),
        (gone["id"], 404, "not_found"),
        ("ent_no", 404, "not_found"),
    ):
        r = _recovers(curator, own, sales, source)
        assert (r.status_code, r.json()["error"]["code"]) == (status, code), source
    # Where it cannot go: to someone's own space, or to another organisation.
    levels.add_organisation("Bolt", "org_bolt")
    abroad = levels.person("abroad", "kb.org_curator", *levels.at("org_bolt"))
    (bolt,) = [x.id for x in levels.rows(Space) if x.organisation_id == "org_bolt"]
    theirs = levels.workspace(abroad, bolt)
    levels.give(curator.sub, "kb.ws_editor", *levels.at("org_bolt", theirs))
    assert curator.get(f"/v1/spaces/{theirs}").status_code == 200
    for nowhere in (own, curator.private(), theirs):
        assert _recovers(curator, own, nowhere, other).status_code == 404


def test_what_was_recovered_outlives_the_account(
    levels: Levels, acme: str, member: Person, curator: Person, sales: str
) -> None:
    own = member.private()
    kind = member.makes_type(own, *FIELDS)
    bolt = member.writes(own, kind, "Bolt")
    levels.heard(levels.fake.delete(member.sub))
    levels.settle()
    (left,) = curator.ok("GET", f"/v1/spaces/{acme}/leavers")["leavers"]
    assert left["id"] == own
    assert _recovers(curator, own, sales, bolt["id"]).status_code == 200
    levels.set(Space, own, erase_after=LONG_AGO)
    levels.settle()
    (entry,) = curator.get("/v1/entries", space=sales).json()["entries"]
    assert entry["title"] == "Bolt" and member.sub in levels.fake.deletions_done
