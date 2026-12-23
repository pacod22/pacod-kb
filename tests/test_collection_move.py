"""A level's collection moved under another name (POST /projects/{slug}/collection, kb-api's):
every point copied, the project pointed at the new collection, the old one gone; nothing written
to the project meanwhile, and a job queued before the move writes to the new one
(pipeline/api.py _store_in_force)."""

from __future__ import annotations

from typing import Any

import pytest

import pipeline.api as api
from pipeline.api_routes import ingest
from pipeline.vectorstore import QdrantVectorStore
from tests.pipeline_support import KEY, LEVELS_KEY, Kb

LEVEL = "kbl_w1"
NEW = "kbl_ws_acme_sales_w1"


@pytest.fixture
def level(kb: Kb, monkeypatch: pytest.MonkeyPatch) -> Kb:
    """Project kbl_w1, collection kbl_w1, with two notes in it."""
    monkeypatch.setattr(api, "_moved", {})
    made = kb.client.post("/projects", json={"name": LEVEL}, headers=LEVELS_KEY)
    assert made.status_code == 200, made.text
    for n, word in enumerate(("zebra", "okapi")):
        kb.result(kb.text(f"e-{n}", f"The {word} grazes by the river.", project=LEVEL))
    return kb


def _move(kb: Kb, name: str = NEW, key: dict[str, str] = LEVELS_KEY) -> Any:
    return kb.client.post(
        f"/projects/{LEVEL}/collection", json={"collection_name": name}, headers=key
    )


def _collection(kb: Kb) -> str:
    projects = kb.client.get("/projects", headers=LEVELS_KEY).json()["projects"]
    return str(next(p["collection_name"] for p in projects if p["slug"] == LEVEL))


def _found(kb: Kb, word: str) -> str:
    with kb.as_kb_api():
        return kb.found(LEVEL, query=word)


def test_every_point_goes_to_the_new_collection(level: Kb) -> None:
    kb = level
    held = kb.qdrant.count(LEVEL, exact=True).count
    assert held > 0
    moved = _move(kb)
    assert moved.status_code == 200, moved.text
    assert moved.json()["points"] == held
    assert moved.json()["project"]["collection_name"] == NEW
    assert _collection(kb) == NEW
    assert kb.qdrant.count(NEW, exact=True).count == held
    assert not kb.qdrant.collection_exists(LEVEL)
    assert "zebra" in _found(kb, "zebra")
    # Done already: nothing happens.
    again = _move(kb)
    assert again.status_code == 200 and again.json()["points"] is None
    # Written to afterwards, it is the new collection that grows.
    kb.result(kb.text("e-9", "The ibex climbs.", project=LEVEL))
    assert kb.qdrant.count(NEW, exact=True).count > held
    assert not kb.qdrant.collection_exists(LEVEL)
    assert "ibex" in _found(kb, "ibex")


def test_a_job_queued_before_the_move_writes_to_the_new_collection(level: Kb) -> None:
    kb = level
    old = QdrantVectorStore(kb.qdrant, LEVEL, ensure=False)  # bound when it was queued
    assert _move(kb).status_code == 200
    assert api._store_in_force(old, LEVEL).collection_name == NEW
    assert api._store_in_force(old, "alpha") is old  # another project's: as it was
    req = ingest.IngestTextRequest(
        text="The gnu runs.", title="Note", project=LEVEL, external_id="e-late"
    )
    with kb.as_kb_api():
        job_id = api._create_job("ingest_text", {"project": LEVEL, "external_id": "e-late"})
    state = kb.client.app.state  # type: ignore[attr-defined]
    ingest._run_ingest_text(job_id, req, kb.config, state.embedder, old, state.document_store)
    assert api._get_job(job_id)["status"] == "done"  # type: ignore[index]
    assert not kb.qdrant.collection_exists(LEVEL)
    assert "gnu" in _found(kb, "gnu")


def test_nothing_is_written_to_it_while_it_moves(level: Kb) -> None:
    kb = level
    with api._collection_moving(LEVEL):
        refused = kb.text("e-5", "The eland waits.", project=LEVEL)
        assert refused.status_code == 409, refused.text
        assert _move(kb).status_code == 409  # one move at a time
        assert kb.text("e-5", "The eland waits.", project="alpha").status_code == 200
    # Not while a job is queued or running.
    api._jobs["busy"] = {"job_id": "busy", "status": "pending", "created_at": "", "params": {}}
    try:
        assert _move(kb).status_code == 409
    finally:
        del api._jobs["busy"]
    assert _collection(kb) == LEVEL
    assert _move(kb).status_code == 200


def test_names_and_callers(level: Kb) -> None:
    kb = level
    for bad in ("kb_other", "kbl_Big Name", "kbl_" + "x" * 60, "kbl_a/b"):
        assert _move(kb, bad).status_code in (400, 422), bad
    # Another project's collection is not taken over.
    other = kb.client.post(
        "/projects", json={"name": "kbl_w2", "collection_name": "kbl_w2_c"}, headers=LEVELS_KEY
    )
    assert other.status_code == 200, other.text
    assert _move(kb, "kbl_w2_c").status_code == 400
    # To any key but kb-api's there is no such project, nor for a project that is no level's.
    assert _move(kb, key=KEY).status_code == 404
    assert (
        kb.client.post(
            "/projects/alpha/collection", json={"collection_name": NEW}, headers=LEVELS_KEY
        ).status_code
        == 404
    )
    assert _collection(kb) == LEVEL and kb.qdrant.collection_exists(LEVEL)


def test_a_half_done_copy_is_made_again(level: Kb) -> None:
    kb = level
    QdrantVectorStore(kb.qdrant, NEW)  # left over, empty, from an attempt that stopped
    held = kb.qdrant.count(LEVEL, exact=True).count
    assert _move(kb).json()["points"] == held
    assert kb.qdrant.count(NEW, exact=True).count == held
