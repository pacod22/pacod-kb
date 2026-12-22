"""A document indexed without vectors (``vectors=false``): its chunks are in the keyword index
alone, the vector store keeps none of them, and every later indexing of it follows its front
matter (pipeline/acquisition.py, pipeline/indexer.py)."""

from __future__ import annotations

from typing import Any

from qdrant_client.models import FieldCondition, Filter, MatchValue

from pipeline.doc_ids import external_doc_id, external_version_id
from tests.pipeline_support import Kb

NOTE = "# Note\n\nThe {} grazes by the river.\n"


def _save(kb: Kb, word: str, **form: Any) -> dict[str, Any]:
    sent = kb.upload(NOTE.format(word), project="alpha", external_id="e-1", **form)
    assert sent.status_code == 200, sent.text
    return kb.result(sent)


def _points(kb: Kb, doc_id: str) -> int:
    only = Filter(must=[FieldCondition(key="source_id", match=MatchValue(value=doc_id))])
    return int(kb.qdrant.count("alpha", count_filter=only).count)


def _manifest(kb: Kb, doc_id: str) -> dict[str, Any]:
    docs = kb.get("/documents", project="alpha").json()["documents"]
    return next(d for d in docs if d["doc_id"] == doc_id)


def test_without_vectors_it_is_found_by_its_words_alone(kb: Kb) -> None:
    done = _save(kb, "zebra", vectors="false")
    doc_id = done["doc_id"]
    assert done["chunks"] > 0
    assert _points(kb, doc_id) == 0
    assert _manifest(kb, doc_id).get("vectors") is False
    assert "zebra" in kb.found("alpha", query="zebra")
    # The default, and the switch on, have vectors as before.
    other = kb.result(kb.upload(NOTE.format("okapi"), project="alpha", external_id="e-2"))
    assert _points(kb, other["doc_id"]) == other["chunks"] > 0
    assert _manifest(kb, other["doc_id"]).get("vectors") is None


def test_a_reindex_and_a_rebuild_keep_it_without_vectors(kb: Kb) -> None:
    doc_id = _save(kb, "zebra", vectors="false")["doc_id"]
    kb.result(kb.post(f"/reindex/{doc_id}"))
    assert _points(kb, doc_id) == 0
    kb.result(kb.post("/rebuild", project="alpha"))
    assert _points(kb, doc_id) == 0
    assert "zebra" in kb.found("alpha", query="zebra")


def test_replaced_without_vectors_its_old_vectors_go(kb: Kb) -> None:
    doc_id = _save(kb, "zebra")["doc_id"]
    assert doc_id == external_doc_id("alpha", "e-1") and _points(kb, doc_id) > 0
    assert _save(kb, "okapi", vectors="false")["doc_id"] == doc_id
    assert _points(kb, doc_id) == 0
    found = kb.found("alpha", query="okapi")
    assert "okapi" in found and "zebra" not in found


def test_a_new_version_without_vectors_supersedes_the_one_before(kb: Kb) -> None:
    v0, v1 = (external_version_id("alpha", "e-1", k) for k in range(2))
    assert _save(kb, "zebra", keep_history="true")["doc_id"] == v0
    assert _save(kb, "okapi", keep_history="true", vectors="false")["doc_id"] == v1
    assert _points(kb, v1) == 0 and _points(kb, v0) > 0  # kept, as history
    assert _manifest(kb, v0)["valid_until"] and _manifest(kb, v1)["valid_until"] is None
    assert "okapi" in kb.found("alpha", query="okapi")
    assert "zebra" not in kb.found("alpha", query="zebra")


def test_the_same_file_with_the_switch_changed_is_indexed_again(kb: Kb) -> None:
    doc_id = _save(kb, "zebra", vectors="false")["doc_id"]
    assert _points(kb, doc_id) == 0
    assert _save(kb, "zebra")["doc_id"] == doc_id
    assert _points(kb, doc_id) > 0
    assert _manifest(kb, doc_id).get("vectors") is None
    # Unchanged, it is left as it is.
    assert _save(kb, "zebra")["doc_id"] == doc_id
    assert _points(kb, doc_id) > 0


def test_searched_by_meaning_alone_only_what_has_vectors_is_found(kb: Kb) -> None:
    kept = _save(kb, "zebra", vectors="false")["doc_id"]
    other = kb.result(kb.upload(NOTE.format("okapi"), project="alpha", external_id="e-2"))
    whole = [{"project": "alpha"}]
    r = kb.post("/query", {"query": "zebra", "top_k": 10, "keyword": False, "targets": whole})
    assert r.status_code == 200, r.text
    said = r.json()
    assert said["score_kind"] == "vector" and said["reranked"] is False
    (hit,) = said["results"]
    assert hit["source_id"] == other["doc_id"]
    assert hit["rrf_score"] == 0.0 and -1.0 <= hit["score"] <= 1.0
    # Within chosen documents too.
    only = [{"project": "alpha", "doc_ids": [kept, other["doc_id"]]}]
    hits = kb.search("zebra", targets=only, keyword=False)
    assert [h["source_id"] for h in hits] == [other["doc_id"]]
    # With the words, the one without vectors too.
    assert kept in {h["source_id"] for h in kb.search("zebra", targets=only)}


def test_a_version_without_vectors_is_superseded_and_reinstated(kb: Kb) -> None:
    """Its validity goes to the vector store as to the keyword index: there, to nothing."""
    from pipeline.api import make_fts_db  # as the fixture has it, for either storage
    from pipeline.vectorstore import QdrantVectorStore
    from pipeline.versioning import reinstate_document

    v0, v1 = (external_version_id("alpha", "e-1", k) for k in range(2))
    assert _save(kb, "zebra", keep_history="true", vectors="false")["doc_id"] == v0
    assert _save(kb, "okapi", keep_history="true")["doc_id"] == v1
    assert _manifest(kb, v0)["valid_until"]
    assert "zebra" not in kb.found("alpha", query="zebra")
    fts = make_fts_db(kb.config)
    try:
        vectors = QdrantVectorStore(kb.qdrant, "alpha", ensure=False)
        reinstate_document(v0, kb.config, vectors, fts, store=kb.store)
    finally:
        fts.close()
    assert _manifest(kb, v0)["valid_until"] is None and _points(kb, v0) == 0
    assert "zebra" in kb.found("alpha", query="zebra")
