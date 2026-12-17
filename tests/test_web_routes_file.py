"""The new UI's gates (ui/src/lib/gates.ts) are tested against ui/src/lib/web-routes.json
(scripts/web_routes.py): it must say what the Python kb-ui allows now."""

from __future__ import annotations

import json

from scripts.web_routes import FILE, routes, text


def test_the_file_is_what_web_says() -> None:
    assert FILE.exists() and FILE.read_text(encoding="utf-8") == text(), (
        "write it again with `make web-routes`, and commit it"
    )


def test_every_route_has_a_gate() -> None:
    rows = routes()
    assert len(rows) > 150
    assert {row["gate"] for row in rows} == {"open", "person", "write", "write-admin", "admin"}
    assert json.loads(FILE.read_text(encoding="utf-8")) == rows


def test_the_gates_are_where_web_put_them() -> None:
    """A few that a prefix alone would get wrong."""
    gate = {(row["method"], row["path"]): row["gate"] for row in routes()}
    # Ingest is mounted on the pipeline's prefix, and open to anyone with access to kb.
    assert gate["GET", "/kb/pipeline/ingest"] == "person"
    assert gate["POST", "/kb/pipeline/ingest"] == "write"
    assert gate["GET", "/kb/pipeline/documents"] == "person"
    # require_write lets a viewer post a search, which changes nothing (web/auth.py).
    assert gate["POST", "/kb/pipeline/query"] == "write"
    assert gate["DELETE", "/kb/qdrant/{collection}"] == "write-admin"
    assert gate["GET", "/kb/users"] == "admin"
    assert gate["GET", "/kb/spaces/{space_id}"] == "person"
    assert gate["GET", "/kb/login"] == "open"


def test_what_the_new_ui_asks_first() -> None:
    needs = {(row["method"], row["path"]): row["needs"] for row in routes()}
    assert needs["GET", "/kb/pipeline/projects"] == "viewer"
    assert needs["POST", "/kb/pipeline/projects"] == "editor"
    assert needs["POST", "/kb/pipeline/query"] == "viewer"
    assert needs["POST", "/kb/qdrant/{collection}/search"] == "viewer"
    # The route asks for admin itself.
    assert needs["DELETE", "/kb/qdrant/{collection}"] == "editor"
    assert needs["POST", "/kb/broker/config"] == "admin"
    assert needs["POST", "/kb/spaces/{space_id}/rename"] == "person"
