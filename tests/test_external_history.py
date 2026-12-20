"""A named document (``external_id``) kept with its history (``keep_history``): each change a
new version, the one before superseded and still there for ``as_of`` and ``include_historical``;
erased, every version goes (pipeline/doc_ids.py, pipeline/acquisition.py external_versions)."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest

from kb_api.pipeline_client import Pipeline
from pipeline.doc_ids import external_doc_id, external_version_id
from tests.pipeline_support import Kb


def _save(kb: Kb, word: str, external_id: str = "e-1", **form: Any) -> dict[str, Any]:
    """Save the note *external_id* of alpha as holding *word*: the queued answer and the
    finished job's result."""
    sent = kb.upload(f"# Note\n\nThe {word} note.\n", project="alpha", external_id=external_id,
                     keep_history="true", **form)  # fmt: skip
    assert sent.status_code == 200, sent.text
    return {"queued": sent.json(), **kb.result(sent)}


def _docs(kb: Kb) -> dict[str, dict[str, Any]]:
    return {d["doc_id"]: d for d in kb.get("/documents", project="alpha").json()["documents"]}


def _texts(kb: Kb, **body: Any) -> str:
    hits = kb.search("note", targets=[{"project": "alpha"}], **body)
    return "\n".join(h["text"] for h in hits)


def _day(days: int = 0) -> str:
    return (datetime.now(UTC).date() + timedelta(days=days)).isoformat()


def test_each_change_is_a_version_and_the_one_before_is_history(kb: Kb) -> None:
    v0, v1, v2 = (external_version_id("alpha", "e-1", k) for k in range(3))
    assert v0 == external_doc_id("alpha", "e-1")  # the first is where it always was
    first = _save(kb, "alpaca")
    assert first["doc_id"] == first["queued"]["doc_id"] == v0
    second = _save(kb, "badger")
    assert second["doc_id"] == second["queued"]["doc_id"] == v1

    docs = _docs(kb)
    assert set(docs) == {v0, v1}
    assert docs[v0]["valid_until"] == _day() and docs[v1]["valid_until"] is None
    assert docs[v1]["supersedes"] == v0
    assert docs[v0]["external_id"] == docs[v1]["external_id"] == "e-1"

    # Searches see the current version; history and an earlier day see the one before too.
    now = _texts(kb)
    assert "badger" in now and "alpaca" not in now
    everything = _texts(kb, include_historical=True)
    assert "badger" in everything and "alpaca" in everything
    assert "alpaca" in _texts(kb, as_of=_day(-1))
    assert "alpaca" not in _texts(kb, as_of=_day())

    assert _save(kb, "camel")["doc_id"] == v2
    docs = _docs(kb)
    assert [docs[v]["valid_until"] for v in (v0, v1, v2)] == [_day(), _day(), None]
    assert docs[v2]["supersedes"] == v1


def test_the_same_content_again_is_no_new_version(kb: Kb) -> None:
    _save(kb, "alpaca")
    again = _save(kb, "alpaca")
    # Queued, it was to be the next version; it turned out the same, which the result says.
    assert again["queued"]["doc_id"] == external_version_id("alpha", "e-1", 1)
    assert again["doc_id"] == external_doc_id("alpha", "e-1")
    assert set(_docs(kb)) == {external_doc_id("alpha", "e-1")}
    assert "alpaca" in _texts(kb)


def test_saved_without_history_the_current_version_is_replaced(kb: Kb) -> None:
    v0, v1 = (external_version_id("alpha", "e-1", k) for k in range(2))
    _save(kb, "alpaca")
    _save(kb, "badger")
    sent = kb.upload("# Note\n\nThe camel note.\n", project="alpha", external_id="e-1")
    assert sent.json()["doc_id"] == v1 and kb.result(sent)["doc_id"] == v1
    docs = _docs(kb)
    assert set(docs) == {v0, v1} and docs[v1]["valid_until"] is None
    everything = _texts(kb, include_historical=True)
    assert "camel" in everything and "alpaca" in everything and "badger" not in everything


@pytest.mark.parametrize("which", [0, 1])
def test_erasing_any_version_erases_them_all(kb: Kb, which: int) -> None:
    _save(kb, "alpaca")
    _save(kb, "badger")
    _save(kb, "alpaca", external_id="e-2")  # another document, which stays
    one = external_version_id("alpha", "e-1", which)
    done = kb.result(kb.post(f"/documents/{one}/erase", project="alpha"))
    assert set(done["versions"]) == {external_version_id("alpha", "e-1", k) for k in range(2)}
    assert set(_docs(kb)) == {external_doc_id("alpha", "e-2")}
    everything = _texts(kb, include_historical=True)
    assert "badger" not in everything and everything.count("alpaca") == 1
    # Saved again, it begins anew.
    assert _save(kb, "camel")["doc_id"] == external_doc_id("alpha", "e-1")


def test_history_needs_a_name(kb: Kb) -> None:
    assert kb.upload("# Note", project="alpha", keep_history="true").status_code == 422
    body = {"url": "https://example.com/", "project": "alpha", "keep_history": True}
    assert kb.post("/ingest/url", body).status_code == 422


def test_texts_and_copies_go_to_the_current_version(kb: Kb) -> None:
    _save(kb, "alpaca")
    _save(kb, "badger")
    current = external_version_id("alpha", "e-1", 1)
    assert kb.result(kb.text("e-1", "The camel note."))["doc_id"] == current
    assert set(_docs(kb)) == {external_doc_id("alpha", "e-1"), current}


def test_kb_api_finds_the_current_version() -> None:
    documents = [
        {"doc_id": "v0", "external_id": "e-1", "valid_until": "2026-12-20"},
        {"doc_id": "other", "external_id": "e-2", "valid_until": None},
        {"doc_id": "v1", "external_id": "e-1", "valid_until": None},
    ]
    answer = httpx.Response(200, json={"documents": documents})
    transport = httpx.MockTransport(lambda _: answer)
    pipeline = Pipeline("http://pipeline.test", "k", transport=transport)

    async def _find() -> str | None:
        try:
            return await pipeline.find("alpha", "e-1")
        finally:
            await pipeline.aclose()

    assert asyncio.run(_find()) == "v1"


def test_deleting_one_version_deletes_them_all(kb: Kb) -> None:
    """The plain DELETE too (kb-ui's Documents): a version never goes alone, or the next save
    would begin anew beside versions still there."""
    v0, v1 = (external_version_id("alpha", "e-1", k) for k in range(2))
    _save(kb, "alpaca")
    _save(kb, "badger")
    r = kb.client.delete(f"/documents/{v0}", params={"project": "alpha"}, headers=kb.key)
    assert r.status_code == 200, r.text
    assert set(r.json()["versions"]) == {v0, v1}
    assert _docs(kb) == {}
    assert _save(kb, "camel")["doc_id"] == v0
    assert [d["valid_until"] for d in _docs(kb).values()] == [None]


def test_a_version_held_back_is_made_up_for_by_the_next(
    kb: Kb, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A version the security scan holds back supersedes nothing; the next one that is indexed
    supersedes every version before it still current."""
    from pipeline import api, content_security

    v0, v1, v2 = (external_version_id("alpha", "e-1", k) for k in range(3))
    _save(kb, "alpaca")
    monkeypatch.setitem(api._runtime, "content_security_enabled", True)
    finding = content_security.Finding("llm", "llm", "medium", "")
    held = content_security.ScanResult("quarantine", 1.0, [finding])
    with monkeypatch.context() as m:
        m.setattr(content_security, "scan_content", lambda *_, **__: held)
        assert _save(kb, "badger")["doc_id"] == v1
    docs = _docs(kb)
    assert (docs[v1]["status"], docs[v0]["valid_until"]) == ("review", None)
    assert "alpaca" in _texts(kb)  # still the one searched
    monkeypatch.setitem(api._runtime, "content_security_enabled", False)
    assert _save(kb, "camel")["doc_id"] == v2
    docs = _docs(kb)
    assert [docs[v]["valid_until"] for v in (v0, v1, v2)] == [_day(), _day(), None]
    now, everything = _texts(kb), _texts(kb, include_historical=True)
    assert "camel" in now and "alpaca" not in now
    assert "camel" in everything and "alpaca" in everything


def test_erasing_takes_every_save_of_it_with_it(kb: Kb) -> None:
    """Jobs keep the uploads they were given, and are queued with the id of the next version:
    one that failed, or saved the same content again, never made that version."""
    _save(kb, "alpaca")
    _save(kb, "alpaca")  # queued as the next version, the same content
    failed = kb.job(kb.upload("not a pdf", name="broken.pdf", project="alpha",
                              external_id="e-1", keep_history="true"))  # fmt: skip
    assert failed["status"] == "error"
    assert failed["params"]["doc_id"] == external_version_id("alpha", "e-1", 1)
    kb.result(kb.post(f"/documents/{external_doc_id('alpha', 'e-1')}/erase", project="alpha"))
    job = kb.get(f"/jobs/{failed['job_id']}").json()
    assert job["params"].get("erased") is True and "replay_relpath" not in job["params"]
    assert job["error"] == "erased"


def test_a_first_version_takes_the_place_of_a_document_of_no_name(kb: Kb) -> None:
    """A document taken into a shared space and then replaced through kb-api: the first named
    version supersedes it, and it goes with the named document when that is erased."""
    plain = kb.result(kb.upload("# Note\n\nThe alpaca note.\n", project="alpha"))["doc_id"]
    first = _save(kb, "badger", supersedes=plain)
    v0 = external_doc_id("alpha", "e-1")
    assert first["doc_id"] == v0
    docs = _docs(kb)
    assert docs[v0]["supersedes"] == plain and docs[plain]["valid_until"] == _day()
    now = _texts(kb)
    assert "badger" in now and "alpaca" not in now
    # Once there is a version, it names what it supersedes itself.
    assert _save(kb, "camel", supersedes=plain)["doc_id"] == external_version_id("alpha", "e-1", 1)
    done = kb.result(kb.post(f"/documents/{v0}/erase", project="alpha"))
    assert plain in done["versions"]
    assert _docs(kb) == {}


def test_only_a_document_of_no_name_of_the_project_is_superseded_so(kb: Kb) -> None:
    _save(kb, "alpaca", external_id="other")
    named = external_doc_id("alpha", "other")
    beta = kb.result(kb.upload("# Beta\n\nIn beta.\n", project="beta"))["doc_id"]
    for prior in (named, beta):
        sent = kb.upload("# Note\n\nThe badger note.\n", project="alpha", external_id="e-1",
                         keep_history="true", supersedes=prior)  # fmt: skip
        if sent.status_code == 200:
            assert kb.job(sent)["status"] == "error", prior
        else:
            assert sent.status_code in (404, 422), sent.text
    # Without keep_history a named document names no other.
    r = kb.upload("# Note", project="alpha", external_id="e-1", supersedes=named)
    assert r.status_code == 422
