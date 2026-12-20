"""Phase 5 acceptance tests: structured logging and enhanced status (watch mode: through
kb-api, test_operator_tools.py)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

FIXTURES = Path(__file__).parent / "fixtures"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _make_manifest(
    tmp_path: Path,
    doc_id: str,
    source_uri: str = "file.txt",
    valid_until: str | None = None,
    status: str = "ok",
    chunk_count: int = 0,
) -> Path:
    """Write a minimal manifest.json and return its path."""
    folder = tmp_path / doc_id[:8]
    folder.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, Any] = {
        "doc_id": doc_id,
        "title": "Test",
        "source_file": "file.txt",
        "source_uri": source_uri,
        "source_version": "",
        "source_sha256": doc_id,
        "retrieved_at": "2026-01-01T00:00:00+00:00",
        "converted_at": "2026-01-01T00:00:00+00:00",
        "converter": "passthrough/1.0",
        "extraction_method": "deterministic",
        "language": "en",
        "doc_type": "generic",
        "supersedes": None,
        "valid_until": valid_until,
        "status": status,
        "error": None,
        "chunk_count": chunk_count,
    }
    manifest_path = folder / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest_path


_DOC_A = "a" * 64
_DOC_B = "b" * 64


# ---------------------------------------------------------------------------
# TestEventLog
# ---------------------------------------------------------------------------


class TestEventLog:
    def test_append_event_adds_entry(self, tmp_path: Path) -> None:
        from pipeline.events import append_event

        mp = _make_manifest(tmp_path, _DOC_A)
        append_event(mp, "ingested", "source.txt")

        data = json.loads(mp.read_text())
        assert "events" in data
        assert len(data["events"]) == 1
        ev = data["events"][0]
        assert ev["event"] == "ingested"
        assert ev["detail"] == "source.txt"
        assert "at" in ev

    def test_append_event_accumulates(self, tmp_path: Path) -> None:
        from pipeline.events import append_event

        mp = _make_manifest(tmp_path, _DOC_A)
        append_event(mp, "ingested", "source.txt")
        append_event(mp, "superseded", "valid_until=2026-06-01")

        data = json.loads(mp.read_text())
        assert len(data["events"]) == 2
        assert data["events"][0]["event"] == "ingested"
        assert data["events"][1]["event"] == "superseded"

    def test_append_event_on_manifest_without_events_field(self, tmp_path: Path) -> None:
        from pipeline.events import append_event

        mp = _make_manifest(tmp_path, _DOC_A)
        # confirm no events field yet
        data = json.loads(mp.read_text())
        assert "events" not in data

        append_event(mp, "ingested", "")
        data = json.loads(mp.read_text())
        assert data["events"][0]["event"] == "ingested"

    def test_ingest_writes_ingested_event(self, config: Any) -> None:
        from pipeline.acquisition import ingest_document

        _, folder = ingest_document(str(FIXTURES / "sample.txt"), config)
        data = json.loads((folder / "manifest.json").read_text())
        events = data.get("events", [])
        assert any(e["event"] == "ingested" for e in events)

    def test_supersede_writes_superseded_event(self, config: Any) -> None:
        from pipeline.acquisition import ingest_document
        from pipeline.versioning import supersede_document

        # Ingest a document to act as the prior version
        prior_id, prior_folder = ingest_document(str(FIXTURES / "sample.txt"), config)

        # We need stores for supersede_document — use in-memory stubs
        from qdrant_client import QdrantClient

        from pipeline.indexer import FtsDb
        from pipeline.vectorstore import QdrantVectorStore

        fts = FtsDb(config.index_dir / "fts5.db")
        vstore = QdrantVectorStore(QdrantClient(":memory:"), config.qdrant_collection)

        try:
            supersede_document(prior_id, "2026-12-31", config, vstore, fts)
        finally:
            fts.close()

        data = json.loads((prior_folder / "manifest.json").read_text())
        events = data.get("events", [])
        assert any(e["event"] == "superseded" for e in events)

    def test_superseded_event_contains_valid_until(self, config: Any) -> None:
        from pipeline.acquisition import ingest_document
        from pipeline.versioning import supersede_document

        prior_id, prior_folder = ingest_document(str(FIXTURES / "sample.txt"), config)

        from qdrant_client import QdrantClient

        from pipeline.indexer import FtsDb
        from pipeline.vectorstore import QdrantVectorStore

        fts = FtsDb(config.index_dir / "fts5.db")
        vstore = QdrantVectorStore(QdrantClient(":memory:"), config.qdrant_collection)

        try:
            supersede_document(prior_id, "2026-12-31", config, vstore, fts)
        finally:
            fts.close()

        data = json.loads((prior_folder / "manifest.json").read_text())
        superseded_events = [e for e in data.get("events", []) if e["event"] == "superseded"]
        assert superseded_events
        assert "2026-12-31" in superseded_events[0]["detail"]


# ---------------------------------------------------------------------------
# TestStatus
# ---------------------------------------------------------------------------


class TestStatus:
    def test_status_counts_superseded(self, kb_root: Path, monkeypatch: Any) -> None:
        docs = kb_root / "documents"
        docs.mkdir(exist_ok=True)

        _make_manifest(docs, _DOC_A)  # active
        _make_manifest(docs, _DOC_B, valid_until="2026-01-01")  # superseded

        monkeypatch.setenv("KB_ROOT", str(kb_root))
        monkeypatch.setenv("QDRANT_MODE", "embedded")
        monkeypatch.delenv("QDRANT_URL", raising=False)
        from pipeline.config import load_config

        cfg = load_config()

        # Collect stats the same way the CLI does
        total = active = superseded_count = errors = chunk_total = 0
        for folder in sorted(cfg.documents_dir.iterdir()):
            mp = folder / "manifest.json"
            if not mp.exists():
                continue
            data = json.loads(mp.read_text())
            total += 1
            chunk_total += int(data.get("chunk_count", 0))
            if data.get("valid_until") is not None:
                superseded_count += 1
            elif data.get("status") == "ok":
                active += 1
            elif data.get("status") == "error":
                errors += 1

        assert total == 2
        assert active == 1
        assert superseded_count == 1
        assert errors == 0

    def test_status_sums_chunk_count(self, kb_root: Path, monkeypatch: Any) -> None:
        docs = kb_root / "documents"
        docs.mkdir(exist_ok=True)

        _make_manifest(docs, _DOC_A, chunk_count=5)
        _make_manifest(docs, _DOC_B, chunk_count=3)

        monkeypatch.setenv("KB_ROOT", str(kb_root))
        monkeypatch.setenv("QDRANT_MODE", "embedded")
        monkeypatch.delenv("QDRANT_URL", raising=False)
        from pipeline.config import load_config

        cfg = load_config()

        chunk_total = 0
        for folder in sorted(cfg.documents_dir.iterdir()):
            mp = folder / "manifest.json"
            if not mp.exists():
                continue
            data = json.loads(mp.read_text())
            chunk_total += int(data.get("chunk_count", 0))

        assert chunk_total == 8

    def test_status_review_queue_count(self, kb_root: Path, monkeypatch: Any) -> None:
        (kb_root / "review" / "item1.txt").write_text("x")
        (kb_root / "review" / "item2.txt").write_text("x")

        monkeypatch.setenv("KB_ROOT", str(kb_root))
        monkeypatch.setenv("QDRANT_MODE", "embedded")
        monkeypatch.delenv("QDRANT_URL", raising=False)
        from pipeline.config import load_config

        cfg = load_config()
        review_count = sum(1 for _ in cfg.review_dir.iterdir())
        assert review_count == 2


# ---------------------------------------------------------------------------
# TestWatch
# ---------------------------------------------------------------------------


_URL = "https://example.com/doc"
_PRIOR_ID = "1" * 64
_NEW_ID = "2" * 64


