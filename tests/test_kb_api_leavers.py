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
