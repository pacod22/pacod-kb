"""kb-ui's own key, ``PIPELINE_UI_SECRET`` (pipeline/levels.py): what the operator's scripts'
key reaches. Neither adds, replaces, copies or removes a document: kb-api alone does, for people
and for the operator's tools (pacod-main proposals/pacod-kb.md, sections 5 and 6); the
operator's maintenance stays kb-ui's."""

from __future__ import annotations

from typing import Any

import pytest

from pipeline import api, levels
from tests.pipeline_support import KEY, LEVELS_KEY, UI_KEY, Kb
from tests.test_levels_confinement import (
    BODIES,
    FORMS,
    LEVEL,
    NAMING,
    NEUTRAL,
    NOTE,
    SECRET,
    _holdings,
    _names,
    _path,
)
from tests.test_levels_confinement import level as level  # noqa: F401 - the fixture

REFUSED = levels.DOCUMENT_WRITES_REFUSED


def _main(kb: Kb) -> list[tuple[str, Any]]:
    """What the shared project main holds."""
    docs = kb.get("/documents", project="main").json()["documents"]
    return sorted((d["doc_id"], d.get("valid_until")) for d in docs)


def _ask(kb: Kb, name: str, key: dict[str, str], at: dict[str, Any], doc: str) -> Any:
    method, path = _path(name, at)
    path = path.replace(NOTE, doc)
    if name == "POST /ingest/file":
        files = {"file": ("a.md", b"# a\n\nNew.\n")}
        return kb.client.request(method, path, data={"project": "main"}, files=files, headers=key)
    body = {
        "url": "https://example.com/", "urls": ["https://example.com/"], "text": "New.",
        "title": "New", "project": "main", "external_id": "new-1",
    }  # fmt: skip
    return kb.client.request(method, path, json=body, headers=key)


def test_each_document_write_is_a_route() -> None:
    """And every way in is one: a new /ingest/ route is refused to kb-ui until it is listed."""
    assert levels.DOCUMENT_WRITES <= set(_names())
    ingests = {n for n in _names() if n.split(" ", 1)[1].startswith("/ingest/")}
    assert ingests and ingests <= levels.DOCUMENT_WRITES


def test_only_kb_apis_key_writes_documents(kb: Kb, level: dict[str, Any]) -> None:
    (doc,) = [d for d, _ in _main(kb)]
    before = _main(kb)
    for key in (UI_KEY, KEY):
        for name in sorted(levels.DOCUMENT_WRITES):
            r = _ask(kb, name, key, level, doc)
            assert r.status_code == 403 and REFUSED in r.text, (name, r.status_code, r.text)
    assert _main(kb) == before
    # kb-api's does: the first of them adds one.
    r = _ask(kb, "POST /ingest/text", LEVELS_KEY, level, doc)
    assert r.status_code == 200, r.text
    kb.result(r)
    assert len(_main(kb)) == 2
    assert _holdings(kb) == level["before"]


def test_kb_uis_key_knows_no_level(kb: Kb, level: dict[str, Any]) -> None:
    """The confinement walk (test_levels_confinement.py) with kb-ui's key: what the scripts'
    key is not shown, it is not shown either. Searching for SECRET puts it in the log: the
    routes that name nothing are asked first."""
    for name in sorted(NEUTRAL):
        method, path = _path(name, level)
        r = kb.client.request(method, path, headers=UI_KEY, json=None if method == "GET" else {})
        assert r.status_code < 500 or name.startswith(("POST /ai", "POST /broker")), (name, r.text)
        assert r.status_code != 403 or REFUSED not in r.text, name
        assert SECRET not in r.text and LEVEL not in r.text, name
    for name in sorted(NAMING - levels.DOCUMENT_WRITES):
        method, path = _path(name, level)
        body = {"project": "beta", "external_id": "stolen", "collection_name": "x"}
        r = kb.client.request(method, path, params={"project": LEVEL}, headers=UI_KEY, json=body)
        assert r.status_code == 404, (name, r.status_code, r.text)
    for name, calls in BODIES.items():
        method, path = _path(name, level)
        for body, status in calls:
            r = kb.client.request(method, path, json=body, headers=UI_KEY)
            wanted = 403 if name in levels.DOCUMENT_WRITES else status
            assert r.status_code == wanted, (name, body, r.status_code, r.text)
            assert SECRET not in r.text, (name, body)
    for name in FORMS:
        method, path = _path(name, level)
        r = kb.client.request(method, path, data={"project": LEVEL}, headers=UI_KEY)
        assert r.status_code == 403, name
    assert _holdings(kb) == level["before"]


def test_the_operators_maintenance_stays_kb_uis(kb: Kb) -> None:
    kb.result(kb.upload("# Public\n\nThe open shelf.\n", project="main"))
    ((doc, _),) = _main(kb)

    def ui(method: str, path: str, **sent: Any) -> int:
        return kb.client.request(method, path, headers=UI_KEY, **sent).status_code

    assert ui("GET", "/documents") == 200
    assert ui("POST", "/projects", json={"name": "Gamma"}) == 200
    assert ui("PATCH", "/projects/gamma", json={"collection_name": "kb_gamma_2"}) == 200
    assert ui("POST", "/settings", json={"active_project": "gamma"}) == 200
    assert ui("POST", "/settings", json={"active_project": "main"}) == 200
    reindexed = kb.client.post(f"/reindex/{doc}", headers=UI_KEY)
    assert reindexed.status_code == 200, reindexed.text
    restarted = kb.client.post(f"/jobs/{reindexed.json()['job_id']}/restart", headers=UI_KEY)
    assert restarted.status_code != 403, restarted.text
    assert ui("DELETE", "/projects/gamma") == 200


def _set_keys(monkeypatch: pytest.MonkeyPatch, shared: str, ui: str, levels_: str) -> None:
    monkeypatch.setattr(api, "_PIPELINE_API_SECRET", shared)
    monkeypatch.setattr(api, "_PIPELINE_UI_SECRET", ui)
    monkeypatch.setattr(api, "_PIPELINE_LEVELS_SECRET", levels_)


def test_each_key_is_one_caller(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_keys(monkeypatch, KEY["X-API-Key"], UI_KEY["X-API-Key"], LEVELS_KEY["X-API-Key"])
    assert api._caller_of(UI_KEY["X-API-Key"]) == "ui"
    assert api._caller_of(KEY["X-API-Key"]) == "shared"
    assert api._caller_of(LEVELS_KEY["X-API-Key"]) == "levels"


def test_a_blank_ui_key_opens_nothing(monkeypatch: pytest.MonkeyPatch) -> None:
    from fastapi import HTTPException

    _set_keys(monkeypatch, "s", "", "l")
    for key in ("", None):
        with pytest.raises(HTTPException):
            api._caller_of(key)


def test_a_ui_key_that_is_another_key_fails_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    """The same as the scripts': it is theirs. The same as kb-api's: kb-api reaches no level
    and writes nothing, rather than kb-ui reaching levels."""
    _set_keys(monkeypatch, "same", "same", "l")
    assert api._caller_of("same") == "shared"
    _set_keys(monkeypatch, "s", "same", "same")
    assert api._caller_of("same") == "ui"
