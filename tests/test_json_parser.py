"""Tests for JSON ingestion: JsonParser rendering, dispatch, ingest + dropzone."""

from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest

from pipeline.acquisition import ingest_document
from pipeline.parsers import SUPPORTED_EXTENSIONS, get_parser
from pipeline.parsers.json_parser import JsonParser


class MockEmbedder:
    VECTOR_DIM = 1024

    def encode(
        self, texts: list[str], *, progress_cb: Callable[[int, int], None] | None = None
    ) -> list[list[float]]:
        import random

        vecs = [
            [random.Random(hash(t) ^ i).gauss(0, 1) for i in range(self.VECTOR_DIM)]
            for t in texts
        ]
        if progress_cb is not None:
            progress_cb(len(texts), len(texts))
        return vecs

    def count_tokens(self, text: str) -> int:
        return max(1, len(text) // 4)


def _write_json(path: Path, data: Any) -> Path:
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return path


# ─── dispatch ────────────────────────────────────────────────────────────────


def test_json_in_supported_extensions() -> None:
    assert "json" in SUPPORTED_EXTENSIONS


def test_get_parser_returns_json_parser() -> None:
    assert isinstance(get_parser("json"), JsonParser)
    assert isinstance(get_parser(".JSON"), JsonParser)


# ─── rendering ───────────────────────────────────────────────────────────────


def test_parse_renders_headings_and_scalars(tmp_path: Path) -> None:
    src = _write_json(
        tmp_path / "doc.json",
        {
            "title": "Tax Regulation",
            "year": 2024,
            "active": True,
            "section": {"name": "Scope", "text": "Applies to all residents."},
        },
    )
    result = JsonParser().parse(src)
    assert result.title == "Tax Regulation"
    assert "**year:** 2024" in result.body
    assert "**active:** true" in result.body
    assert "## section" in result.body
    assert "Applies to all residents." in result.body


def test_parse_array_of_objects_uses_item_name_as_heading(tmp_path: Path) -> None:
    src = _write_json(
        tmp_path / "list.json",
        {"articles": [{"name": "Article 1", "text": "First."}, {"id": "A2", "text": "Second."}]},
    )
    body = JsonParser().parse(src).body
    assert "Article 1" in body
    assert "A2" in body
    assert "Item 1" not in body  # named items, not positional fallback


def test_parse_array_of_scalars_renders_bullets(tmp_path: Path) -> None:
    src = _write_json(tmp_path / "tags.json", {"tags": ["alpha", "beta"]})
    body = JsonParser().parse(src).body
    assert "- alpha" in body
    assert "- beta" in body


def test_parse_title_falls_back_to_stem(tmp_path: Path) -> None:
    src = _write_json(tmp_path / "no-title.json", {"foo": "bar"})
    assert JsonParser().parse(src).title == "no-title"


def test_parse_invalid_json_raises_value_error(tmp_path: Path) -> None:
    bad = tmp_path / "bad.json"
    bad.write_text("{not valid json", encoding="utf-8")
    with pytest.raises(ValueError, match="Invalid JSON"):
        JsonParser().parse(bad)


# ─── ingestion path ──────────────────────────────────────────────────────────


def test_ingest_document_accepts_json(tmp_path: Path, config: Any) -> None:
    src = _write_json(
        tmp_path / "policy.json",
        {"title": "Privacy Policy", "body": "We process personal data lawfully and fairly."},
    )
    doc_id, folder = ingest_document(str(src), config)
    assert (folder / "document.md").exists()
    md = (folder / "document.md").read_text(encoding="utf-8")
    assert "Privacy Policy" in md
    assert (folder / "source.json").exists()


# ─── dropzone path ───────────────────────────────────────────────────────────


