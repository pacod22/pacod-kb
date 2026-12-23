"""A document that failed, read again: from the copy of its file the pipeline kept, or by
adding it again without *replace*."""

from __future__ import annotations

from typing import Any

import pytest
from sqlalchemy import select

from kb_api import documents
from kb_api.db import Audit, Document
from kb_api.pipeline_client import PipelineRefused
from pipeline import api
from tests.levels_support import Levels, Person, wait_until

filesystem_only = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
database_only = pytest.mark.parametrize("kb", ["database"], indirect=True)


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _row(levels: Levels, doc: str) -> Document:
    with levels.service.db.session() as s:
        row = s.get_one(Document, doc)
        s.expunge(row)
        return row


def _cut_short(levels: Levels, person: Person, space: str, text: str, name: str) -> str:
    """A document whose reading a restart of the pipeline cut short: its job kept."""
    r = person.add(space, text, name)
    assert r.status_code == 202, r.text
    doc = str(r.json()["id"])
    job = _row(levels, doc).job_id

    def _ended() -> bool:
        found = api._get_job(job)
        return found is not None and found["status"] in ("done", "error")

    wait_until(_ended)
    api._update_job(job, status="error", error="interrupted by restart")
    levels.settle()
    return doc


def _kept(job_id: str) -> bool:
    return api._get_job(job_id) is not None or api._load_job_from_db(job_id) is not None


def test_one_a_restart_cut_short_is_read_again(levels: Levels, curator: Person, sales: str) -> None:
    doc = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"]) == ("failed", documents.INTERRUPTED)
    assert shown["may_read_again"] is True
    (row,) = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert row["may_read_again"] is True
    old = _row(levels, doc).job_id
    assert _kept(old)

    assert curator.ok("POST", f"/v1/documents/{doc}/again") == {"read_again": True}
    # The new job has its own copy of the file: the old one is forgotten.
    assert not _kept(old)
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"], shown["may_read_again"]) == ("ok", "", False)
    assert "nightingale" in shown["text"]
    assert shown["added_by"]["sub"] == curator.sub
    # Read, its job is forgotten as any other's.
    assert not [j for j in api._jobs.values() if j["type"] == "ingest_file"]
    with levels.service.db.session() as s:
        audit = s.scalars(select(Audit).where(Audit.action == "document.again")).all()
    assert [(a.actor, a.subject) for a in audit] == [(curator.sub, doc)]
    # Once is enough.
    assert curator.post(f"/v1/documents/{doc}/again", {}).status_code == 409


@database_only
def test_after_a_real_restart_of_the_pipeline(levels: Levels, curator: Person, sales: str) -> None:
    """What a restart leaves of a reading under way: no job in memory, its row marked failed by
    the next process. The job's row and its copy of the file are read again from the database."""
    doc = curator.add(sales, "The nightingale sings.", "birds.md").json()["id"]
    job = _row(levels, doc).job_id
    api._update_job(job, status="running")  # it was being read
    api._jobs.clear()
    assert api._fail_stale_jobs() == 1
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"]) == ("failed", documents.INTERRUPTED)
    assert shown["may_read_again"] is True and _kept(job)
    assert curator.ok("POST", f"/v1/spaces/{sales}/documents/again") == {
        "read_again": 1,
        "not_kept": 0,
        "left": 0,
    }
    assert not _kept(job)
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert shown["status"] == "ok" and "nightingale" in shown["text"]


def test_one_that_failed_otherwise_keeps_no_job(
    levels: Levels, curator: Person, sales: str
) -> None:
    page = b"<html><head><title>Blank</title></head><body></body></html>"
    r = curator.call("POST", f"/v1/spaces/{sales}/documents", files={"file": ("blank.html", page)})
    doc = r.json()["id"]
    job = _row(levels, doc).job_id
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert shown["status"] == "failed" and shown["may_read_again"] is False
    assert not _kept(job) and _row(levels, doc).job_id == ""
    r = curator.post(f"/v1/documents/{doc}/again", {})
    assert (r.status_code, r.json()["error"]["code"]) == (409, "not_failed")


@filesystem_only
def test_one_whose_job_the_pipeline_lost(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.add(sales, "The nightingale sings.").json()["id"]
    api._jobs.clear()
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"]) == ("failed", documents.INTERRUPTED)
    assert shown["may_read_again"] is False


def test_one_whose_file_is_no_longer_kept(levels: Levels, curator: Person, sales: str) -> None:
    """As those the pipeline forgot before jobs were kept: told to be added again."""
    doc = curator.has(sales, "The nightingale sings.")
    levels.set(Document, doc, status="failed", error=documents.INTERRUPTED, job_id="gone")
    assert curator.ok("GET", f"/v1/documents/{doc}")["may_read_again"] is True
    r = curator.post(f"/v1/documents/{doc}/again", {})
    assert (r.status_code, r.json()["error"]["code"]) == (410, "not_kept")
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"]) == ("failed", documents.NOT_KEPT)
    assert shown["may_read_again"] is False


def test_when_the_pipeline_is_busy(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    doc = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    second = _cut_short(levels, curator, sales, "The lark sings.", "larks.md")
    old = _row(levels, doc).job_id

    async def _busy(_job_id: str) -> str:
        raise PipelineRefused(409, "its collection is being moved")

    monkeypatch.setattr(levels.service.pipeline, "restart_job", _busy)
    r = curator.post(f"/v1/documents/{doc}/again", {})
    assert (r.status_code, r.json()["error"]["code"]) == (409, "busy")
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["error"]) == ("failed", documents.INTERRUPTED)
    assert _row(levels, doc).job_id == old and _kept(old)
    told = curator.ok("POST", f"/v1/spaces/{sales}/documents/again")
    assert told == {"read_again": 0, "not_kept": 0, "left": 2}
    assert {_row(levels, x).status for x in (doc, second)} == {"failed"}


def test_the_failed_ones_of_a_space(levels: Levels, curator: Person, sales: str) -> None:
    cut = [
        _cut_short(levels, curator, sales, f"The {bird} sings.", f"{bird}.md")
        for bird in ("nightingale", "lark")
    ]
    gone = curator.has(sales, "The thrush sings.", "thrush.md")
    levels.set(Document, gone, status="failed", error=documents.INTERRUPTED, job_id="gone")
    fine = curator.has(sales, "The robin sings.", "robin.md")
    told = curator.ok("POST", f"/v1/spaces/{sales}/documents/again")
    assert told == {"read_again": 2, "not_kept": 1, "left": 0}
    levels.settle()
    assert [_row(levels, x).status for x in (*cut, gone, fine)] == ["ok", "ok", "failed", "ok"]
    assert _row(levels, gone).error == documents.NOT_KEPT
    assert curator.ok("POST", f"/v1/spaces/{sales}/documents/again") == {
        "read_again": 0,
        "not_kept": 0,
        "left": 0,
    }


def test_who_may_read_one_again(levels: Levels, curator: Person, sales: str) -> None:
    doc = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    viewer = levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))
    assert viewer.ok("GET", f"/v1/documents/{doc}")["may_read_again"] is False
    assert viewer.post(f"/v1/documents/{doc}/again", {}).status_code == 403
    assert viewer.post(f"/v1/spaces/{sales}/documents/again", {}).status_code == 403
    assert _row(levels, doc).status == "failed"


# ---- added again -----------------------------------------------------------------------------


def test_a_failed_one_is_replaced_by_adding_it_again(
    levels: Levels, curator: Person, sales: str
) -> None:
    """As a folder picked again: the failed ones are read again, the others left as they are.
    One the pipeline never had (its id, its job unknown to it) is read as a new one."""
    never = curator.has(sales, "The thrush sings.", "thrush.md")
    levels.set(
        Document, never, status="failed", error=documents.INTERRUPTED, doc_id="d" * 32,
        job_id="gone",
    )  # fmt: skip
    cut = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    kept = _row(levels, cut).job_id
    fine = curator.has(sales, "The robin sings.", "robin.md")

    r = curator.add(sales, "The thrush sings anew.", "thrush.md")
    assert (r.status_code, r.json()["id"], r.json()["again"]) == (202, never, True), r.text
    r = curator.add(sales, "The nightingale sings anew.", "birds.md")
    assert (r.status_code, r.json()["again"]) == (202, True)
    assert not _kept(kept)
    r = curator.add(sales, "The robin sings anew.", "robin.md")
    assert (r.status_code, r.json()["error"]["code"]) == (409, "name_taken")
    # Asked for, a replacement is no "again".
    r = curator.add(sales, "The robin sings once more.", "robin.md", replace="true")
    assert (r.status_code, r.json()["again"]) == (202, False)
    levels.settle()
    for doc, text in ((never, "anew"), (cut, "anew"), (fine, "once more")):
        shown = curator.ok("GET", f"/v1/documents/{doc}")
        assert shown["status"] == "ok" and text in shown["text"], shown
    with levels.kb.as_kb_api():
        project = next(x.project for x in levels.rows() if x.id == sales)
        stored = levels.kb.get("/documents", project=project).json()["documents"]
    assert len(stored) == 3


def test_a_replacement_refused_keeps_the_kept_job(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    doc = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    kept = _row(levels, doc).job_id

    async def _refused(*_args: Any, **_kwargs: Any) -> Any:
        raise PipelineRefused(422, "not accepted")

    with monkeypatch.context() as m:
        m.setattr(levels.service.pipeline, "send_file", _refused)
        assert curator.add(sales, "Anew.", "birds.md").status_code == 422
    row = _row(levels, doc)
    assert (row.status, row.error, row.job_id) == ("failed", documents.INTERRUPTED, kept)
    assert _kept(kept)


def test_a_replacement_given_up_on_reads_no_old_version(
    levels: Levels, curator: Person, sales: str
) -> None:
    """kb-api stopped while it sent the new version: nothing reads the old one in its place."""
    doc = curator.has(sales, "The nightingale sings.", "birds.md")
    old = _row(levels, doc).job_id
    assert old
    levels.set(Document, doc, status="sending", job_id="")
    assert levels.client.portal is not None
    levels.client.portal.call(levels.service.worker.begin)
    shown = curator.ok("GET", f"/v1/documents/{doc}")
    assert (shown["status"], shown["may_read_again"]) == ("failed", False)


# ---- erased ----------------------------------------------------------------------------------


def test_erasing_a_failed_one_forgets_its_kept_job(
    levels: Levels, curator: Person, sales: str
) -> None:
    doc = _cut_short(levels, curator, sales, "The nightingale sings.", "birds.md")
    kept = _row(levels, doc).job_id
    curator.ok("DELETE", f"/v1/documents/{doc}")
    levels.settle()
    assert curator.get(f"/v1/documents/{doc}").status_code == 404
    assert not _kept(kept)
