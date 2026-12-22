"""The operator's tools through kb-api (kb_api/app.py, "the operator's tools"; kb_api/access.py,
Operator): by kb-api's operator key, the pipeline's CLI, dropzone and URL watches add, replace
and erase the shared spaces' documents, as a kb administrator may, and reach nothing else."""

from __future__ import annotations

import dataclasses
from typing import Any

import httpx
import pytest

from kb_api import worker as worker_module
from kb_api.app import app
from kb_api.db import Document, Space
from tests.levels_support import OPERATOR_KEY, Levels

ROUTES = [
    ("GET", "/v1/operator/spaces"),
    ("GET", "/v1/operator/spaces/{space}/documents"),
    ("POST", "/v1/operator/spaces/{space}/documents"),
    ("POST", "/v1/operator/spaces/{space}/pages"),
    ("GET", "/v1/operator/documents/{doc}"),
    ("DELETE", "/v1/operator/documents/{doc}"),
]


@pytest.fixture()
def shared(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> Levels:
    """Every round reads every shared project."""
    monkeypatch.setattr(worker_module, "SHARED_EVERY_SECS", 0.0)
    monkeypatch.setattr(worker_module, "SHARED_ALL_EVERY_SECS", 0.0)
    return levels


@pytest.fixture()
def pages(monkeypatch: pytest.MonkeyPatch) -> dict[str, bytes]:
    """The web as the pipeline reads it: the page's text, which a test may change."""
    web = {"page": b"<html><title>Page</title><body><p>The first text.</p></body></html>"}
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: web["page"])
    return web


def _space(levels: Levels, project: str = "alpha") -> Space:
    found = [x for x in levels.rows() if x.kind == "shared" and x.project == project]
    if not found:
        levels.settle()
        found = [x for x in levels.rows() if x.kind == "shared" and x.project == project]
    return found[0]


def tool(
    levels: Levels, method: str, path: str, name: str = "cli", key: str = OPERATOR_KEY, **kw: Any
) -> httpx.Response:
    headers = {"X-KB-Operator-Key": key, "X-KB-Tool": name}
    return levels.client.request(method, path, headers=headers, **kw)


def _file(text: str, name: str = "n.md") -> dict[str, Any]:
    return {"files": {"file": (name, f"# {name}\n\n{text}\n".encode())}}


def _row(levels: Levels, document_id: str) -> Document | None:
    found = [d for d in levels.rows(Document) if d.id == document_id]
    return found[0] if found else None


def _manifests(levels: Levels, project: str = "alpha") -> dict[str, dict[str, Any]]:
    answer = levels.kb.get("/documents", project=project).json()["documents"]
    return {str(m["doc_id"]): m for m in answer}


def test_only_the_operators_key_opens_them(shared: Levels) -> None:
    space = _space(shared)
    admin = shared.person("admin", "kb.admin")
    for method, route in ROUTES:
        path = route.format(space=space.id, doc="doc_none")
        refused = {
            "no key": tool(shared, method, path, key=""),
            "another key": tool(shared, method, path, key="not-it"),
            "a person's token": admin.call(method, path),
        }
        for what, r in refused.items():
            assert r.status_code == 403, (route, what, r.text)
            assert r.json()["error"]["code"] == "not_operator", (route, what)
        for name in ("", "kb-ui", "op_cli"):
            r = tool(shared, method, path, name=name)
            assert (r.status_code, r.json()["error"]["code"]) == (400, "bad_tool"), (route, name)

    # Without an operator key kb-api has none to compare with.
    kb = app.state.kb
    kept = kb.settings
    kb.settings = dataclasses.replace(kept, operator_secret="")
    try:
        r = tool(shared, "GET", "/v1/operator/spaces", key="")
        assert (r.status_code, r.json()["error"]["code"]) == (403, "no_operator")
    finally:
        kb.settings = kept


def test_the_tools_reach_the_shared_spaces_alone(shared: Levels) -> None:
    shared.add_organisation()
    curator = shared.person("curator", "kb.org_curator", *shared.at())
    org = next(x for x in shared.rows() if x.kind == "organisation")
    theirs = curator.has(org.id, "An organisation's words.")
    projects = {x["project"] for x in tool(shared, "GET", "/v1/operator/spaces").json()["spaces"]}
    assert projects == {x.project for x in shared.rows() if x.kind == "shared"}
    assert projects and org.project not in projects

    bodies = {
        "POST /v1/operator/spaces/{space}/documents": _file("Mine now."),
        "POST /v1/operator/spaces/{space}/pages": {"json": {"url": "https://example.com/"}},
    }
    for method, route in ROUTES[1:]:
        path = route.format(space=org.id, doc=theirs)
        r = tool(shared, method, path, **bodies.get(f"{method} {route}", {}))
        assert r.status_code == 404, (route, r.text)
    shared.settle()
    row = _row(shared, theirs)
    assert row is not None and row.status == "ok"


def test_a_tool_adds_replaces_and_erases_a_shared_document(shared: Levels) -> None:
    from pipeline.doc_ids import external_version_id

    space = _space(shared)
    r = tool(shared, "POST", f"/v1/operator/spaces/{space.id}/documents", **_file("First words."))
    assert r.status_code == 202, r.text
    shared.settle()
    row = _row(shared, r.json()["id"])
    assert row is not None
    v0, v1 = (external_version_id("alpha", row.id, k) for k in range(2))
    assert (row.status, row.doc_id, row.added_by, row.mode) == ("ok", v0, "op_cli", "basic")
    shown = tool(shared, "GET", f"/v1/operator/documents/{row.id}").json()
    cli = {"sub": "op_cli", "name": "The operator's CLI"}
    assert (shown["doc_id"], shown["added_by"]) == (v0, cli)
    viewer = shared.person("viewer", "kb.viewer")
    listed = viewer.ok("GET", f"/v1/spaces/{space.id}/documents")["documents"]
    assert [d["added_by"]["name"] for d in listed if d["id"] == row.id] == ["The operator's CLI"]

    # The same name again: refused, unless it is to replace it.
    path = f"/v1/operator/spaces/{space.id}/documents"
    r = tool(shared, "POST", path, name="dropzone", **_file("Second words."))
    assert (r.status_code, r.json()["error"]["code"]) == (409, "name_taken")
    replacing = {"data": {"replace": "true"}, **_file("Second words.")}
    r = tool(shared, "POST", path, name="dropzone", **replacing)
    assert r.status_code == 202, r.text
    shared.settle()
    again = _row(shared, row.id)
    assert again is not None and (again.doc_id, again.added_by) == (v1, "op_dropzone")
    assert _manifests(shared)[v0]["valid_until"] is not None  # the space keeps history

    r = tool(shared, "DELETE", f"/v1/operator/documents/{row.id}", name="dropzone")
    assert r.status_code == 202, r.text
    shared.settle()
    assert _row(shared, row.id) is None
    assert not {v0, v1} & set(_manifests(shared))


def test_a_watched_page_is_read_again(shared: Levels, pages: dict[str, bytes]) -> None:
    space = _space(shared)
    path, url = f"/v1/operator/spaces/{space.id}/pages", "https://example.com/policy"
    r = tool(shared, "POST", path, name="watch", json={"url": url})
    assert r.status_code == 202, r.text
    shared.settle()
    row = _row(shared, r.json()["id"])
    assert row is not None and (row.status, row.web, row.added_by) == ("ok", True, "op_watch")
    first = row.doc_id

    # Unchanged: the version it was.
    assert tool(shared, "POST", path, name="watch", json={"url": url, "replace": True}).is_success
    shared.settle()
    same = _row(shared, row.id)
    assert same is not None and (same.status, same.doc_id) == ("ok", first)

    # Changed: a new version, the one before kept as history.
    pages["page"] = b"<html><title>Page</title><body><p>The second text.</p></body></html>"
    assert tool(shared, "POST", path, name="watch", json={"url": url, "replace": True}).is_success
    shared.settle()
    changed = _row(shared, row.id)
    assert changed is not None and changed.status == "ok" and changed.doc_id != first
    assert _manifests(shared)[first]["valid_until"] is not None


def test_the_reading_options_and_the_spaces_policy_hold_for_the_tools(shared: Levels) -> None:
    space = _space(shared)
    path = f"/v1/operator/spaces/{space.id}/documents"
    r = tool(shared, "POST", path, data={"doc_type": "note"}, **_file("Typed."))
    assert r.status_code == 202, r.text
    # The scan may be skipped, as a kb administrator may.
    r = tool(shared, "POST", path, data={"trusted": "true"}, **_file("Trusted.", "t.md"))
    assert r.status_code == 202, r.text
    # Advanced mode is the space's policy, which a shared space starts without.
    pages = f"/v1/operator/spaces/{space.id}/pages"
    r = tool(shared, "POST", pages, json={"url": "https://example.com/", "mode": "advanced"})
    assert (r.status_code, r.json()["error"]["code"]) == (422, "not_here")
