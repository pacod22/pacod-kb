"""The UI's API types are made from ui/src/lib/api/*.openapi.json (scripts/openapi.py): they
must say what kb-api and the pipeline offer now."""

from __future__ import annotations

import json

from scripts.openapi import FOLDER, documents


def test_the_openapi_files_are_what_the_code_says() -> None:
    stale = [
        path.name
        for path, text in documents().items()
        if not path.exists() or path.read_text(encoding="utf-8") != text
    ]
    assert not stale, f"{stale}: write them again with `make openapi`, and commit them"


def test_there_is_one_for_each_service() -> None:
    names = sorted(p.name for p in FOLDER.glob("*.openapi.json"))
    assert names == ["kb-api.openapi.json", "pipeline.openapi.json"]
    for path in FOLDER.glob("*.openapi.json"):
        document = json.loads(path.read_text(encoding="utf-8"))
        assert document["openapi"].startswith("3.") and document["paths"], path.name
