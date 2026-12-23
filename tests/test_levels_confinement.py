"""Levels are kb-api's alone: to the ordinary key (the operator's scripts') they do not exist,
nor to kb-ui's (tests/test_pipeline_ui_key.py).

The walk calls every route of the pipeline with the ordinary key, naming a level wherever the
route takes a name. A new route fails test_every_route_is_classified until it is sorted into
one of the sets below.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import pytest
from fastapi import HTTPException
from fastapi.routing import iter_route_contexts

from pipeline import api, levels, tracing
from pipeline.doc_ids import external_doc_id
from pipeline.llm_management import log_ai_interaction
from pipeline.projects import ProjectRegistry, is_level, make_project_registry
from tests.pipeline_support import KEY, LEVELS_KEY, Kb

LEVEL = "kbl_w1"
SECRET = "nightingale"  # in the level's title, text, file name, AI record and runs
RUN = "ext_reading"  # a level's run in the log
NOTE = external_doc_id(LEVEL, "e-1")
FILE = external_doc_id(LEVEL, "f-1")

_TYPE = {"key": "notes", "name": "Note", "fields": []}

# Routes that take the name of something: named after the level's, they answer 404. A document
# write (levels.DOCUMENT_WRITES) is refused to this key before any name is read: only kb-api's
# writes documents.
NAMING = {
    "POST /reindex/{doc_id}",
    "POST /rebuild",
    "DELETE /documents/{doc_id}",
    "POST /documents/{doc_id}/erase",
    "POST /documents/{doc_id}/copy",
    "GET /documents",
    "GET /documents/{doc_id}",
    "GET /documents/{doc_id}/download/original",
    "GET /documents/{doc_id}/download/markdown",
    "PATCH /projects/{slug}",
    "DELETE /projects/{slug}",
    "POST /projects/{slug}/erase",
    # kb-api's alone, for a level's alone: to any other key no such project.
    "POST /projects/{slug}/collection",
    "POST /projects/{slug}/regenerate-from-vector-db",
    "POST /projects/{slug}/convert-without-index",
    "GET /jobs/{job_id}",
    "DELETE /jobs/{job_id}",
    "POST /jobs/{job_id}/restart",
    # The Qdrant pages' routes: a level's collection is none of kb's (test_pipeline_qdrant.py).
    "GET /qdrant/collections/{collection}",
    "DELETE /qdrant/collections/{collection}",
    "POST /qdrant/collections/{collection}/rename",
    "GET /qdrant/collections/{collection}/points",
    "GET /qdrant/collections/{collection}/points/{point_id}",
    "DELETE /qdrant/collections/{collection}/points/{point_id}",
    "POST /qdrant/collections/{collection}/points/delete",
    "GET /qdrant/collections/{collection}/export",
    "POST /qdrant/collections/{collection}/search",
    "GET /qdrant/collections/{collection}/snapshots",
    "POST /qdrant/collections/{collection}/snapshots",
    "GET /qdrant/collections/{collection}/snapshots/{name}",
    "DELETE /qdrant/collections/{collection}/snapshots/{name}",
    "POST /qdrant/collections/{collection}/snapshots/restore",
}
# Routes that take a name in their body: each such body, and the refusal (test_bodies).
BODIES: dict[str, list[tuple[dict[str, Any], int]]] = {
    "POST /query": [
        ({"query": SECRET, "collection": LEVEL}, 404),
        ({"query": SECRET, "targets": [{"project": LEVEL}]}, 404),
        ({"query": SECRET, "targets": [{"project": "main"}, {"project": LEVEL}]}, 404),
        ({"query": SECRET, "targets": [{"project": "main", "doc_ids": [NOTE]}]}, 200),
        ({"query": SECRET}, 200),
    ],
    "POST /ingest/url": [
        ({"url": "https://example.com/", "project": LEVEL}, 404),
        ({"url": "https://example.com/", "supersedes": NOTE}, 404),
        ({"url": "https://example.com/", "supersedes": NOTE[:12]}, 404),
    ],
    "POST /ingest/urls": [({"urls": ["https://example.com/"], "project": LEVEL}, 404)],
    "POST /ingest/text": [
        ({"text": "x", "title": "x", "project": LEVEL, "external_id": "e-1"}, 404)
    ],
    "POST /web/check": [({"url": "http://localhost/"}, 422)],
    # Advanced reading is kb-api's alone, whatever project it names.
    "POST /reading/turn": [
        ({"project": LEVEL, "doc_id": NOTE, "file_name": "a.md", "types": [_TYPE]}, 403),
        ({"project": "main", "doc_id": NOTE, "file_name": "a.md", "types": [_TYPE]}, 403),
    ],
    # The log: kb-api records its own steps, and erases what its entries left, alone.
    "POST /traces/steps": [
        ({"run": {"id": "run_1", "kind": "agent_tool", "project": LEVEL}, "steps": []}, 403),
    ],
    "POST /traces/erase": [({"project": LEVEL, "external_ids": ["e-1"]}, 403)],
    "POST /projects": [
        ({"name": LEVEL}, 400),
        ({"name": "KBL_new"}, 400),
        ({"name": "Innocent", "collection_name": LEVEL}, 400),
        ({"name": "Innocent", "collection_name": " KBL_new "}, 400),
    ],
    "POST /settings": [({"active_project": LEVEL}, 404), ({"active_collection": LEVEL}, 404)],
    "POST /qdrant/collections": [({"name": LEVEL}, 400), ({"name": "KBL_new"}, 400)],
}
FORMS: dict[str, list[tuple[dict[str, Any], int]]] = {
    "POST /ingest/file": [({"project": LEVEL}, 404), ({"supersedes": NOTE}, 404)],
}
# Routes that name nothing; what they answer must not mention the level.
NEUTRAL = {
    "GET /health",
    "POST /watch",
    "POST /dropzone/scan",
    "GET /export",
    "GET /export/sources",
    "GET /collections",
    "GET /qdrant/collections",
    "GET /projects",
    "GET /jobs",
    "GET /settings",
    "GET /llm-config",
    "PATCH /llm-config",
    "GET /llm-prompts",
    "PATCH /llm-prompts/{prompt_id}",
    "GET /ai/gateway",
    "POST /ai/gateway/ping",
    "GET /ai/gateway/config",
    "PUT /ai/gateway/config",
    "DELETE /ai/gateway/config",
    "GET /usage-events/turn/{turn_id}",
    "GET /usage-events/overview",
    "GET /usage-events/summary",
    "GET /ai-interactions",
    "GET /ai-interactions/turn/{turn_id}",
    "GET /ai-interactions/{interaction_id}",
    # A level's runs are not there for the ordinary key.
    "GET /traces",
    "GET /traces/settings",
    "PUT /traces/settings",
    "GET /traces/{run_id}",
    "GET /traces/{run_id}/steps/{step_id}",
    "POST /people/{sub}/erase",
    "GET /broker",
    "GET /broker/catalogue",
    "GET /broker/search",
    "GET /broker/config",
    "PUT /broker/config",
    "DELETE /broker/config",
    "POST /broker/config/test",
    # The reading agent's editor: one agent of the installation, no project in it.
    "GET /agents/registry",
    "GET /agents/reader",
    "PUT /agents/reader/draft",
    "POST /agents/reader/validate",
    "POST /agents/reader/assist",
    "GET /agents/reader/effective",
    "POST /agents/reader/deploy-dev",
    "POST /agents/reader/publish",
    "POST /agents/reader/rollback",
    "POST /agents/reader/draft/reset",
    "POST /agents/reader/adopt",
    "GET /agents/reader/versions",
    "GET /agents/reader/versions/{version_id}",
    "GET /agents/reader/deployments",
}


@pytest.fixture()
def level(kb: Kb) -> dict[str, Any]:
    """A level holding a note and a file, one document of main's, and a level's AI call."""
    with kb.as_kb_api():
        assert kb.post("/projects", {"name": LEVEL}).status_code == 200
        note = kb.text("e-1", f"The {SECRET} sings at night.", project=LEVEL, title=SECRET)
        kb.result(note)
        kb.result(
            kb.upload(f"# {SECRET}\n\nA file.\n", f"{SECRET}.md", project=LEVEL, external_id="f-1")
        )
    kb.result(kb.upload("# Public\n\nThe open shelf.\n", project="main"))
    with tracing.run_scope(RUN, "entry_reading", level=True, project=LEVEL, title=SECRET):
        log_ai_interaction(
            session_factory=api._ledger_factory,
            provider="p",
            model="m",
            purpose="document_conversion",
            turn_id=note.json()["job_id"],
            doc_id=NOTE,
            project=LEVEL,
            request_system=SECRET,
            request_user=SECRET,
            response_text=SECRET,
            error=SECRET,
        )
    tracing.take_from_kb_api(
        {
            "run": {"id": "tool_1", "kind": "agent_tool", "title": SECRET, "project": LEVEL},
            "steps": [{"kind": "tool", "name": "search", "request": SECRET, "response": SECRET}],
        },
        api._ledger_factory,
    )
    return {"job_id": note.json()["job_id"], "before": _holdings(kb)}


def _holdings(kb: Kb) -> dict[str, Any]:
    """What the level holds, as kb-api sees it."""
    with kb.as_kb_api():
        docs = kb.get("/documents", project=LEVEL).json()["documents"]
        jobs = [j for j in kb.get("/jobs").json()["jobs"] if j["params"].get("project") == LEVEL]
        return {
            "docs": sorted((d["doc_id"], d.get("valid_until"), d["status"]) for d in docs),
            "found": sorted(h["chunk_id"] for h in kb.search(targets=[{"project": LEVEL}])),
            "vectors": kb.qdrant.count(LEVEL).count,
            "jobs": sorted(j["job_id"] for j in jobs),
        }


# FastAPI's own pages (the API's description): no data.
_DOCS = {"/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"}


def _names() -> list[str]:
    return [
        f"{method} {r.path}"
        for r in iter_route_contexts(api.app.routes)
        if r.path not in _DOCS
        for method in sorted(r.methods or [])
    ]


def _path(name: str, level: dict[str, Any]) -> tuple[str, str]:
    method, path = name.split(" ", 1)
    values = {
        "slug": LEVEL,
        "doc_id": NOTE,
        "job_id": level["job_id"],
        "turn_id": level["job_id"],
        "interaction_id": "1",
        "run_id": RUN,
        "step_id": "1",
        "sub": "usr_somebody",
        "prompt_id": "converter_system",
        "version_id": "1",
        "collection": LEVEL,
        "point_id": "1",
        "name": "s1.snapshot",
    }
    return method, re.sub(r"\{(\w+)\}", lambda m: values[m[1]], path)


def test_every_route_is_classified() -> None:
    sorted_in = [*NAMING, *BODIES, *FORMS, *NEUTRAL]
    assert len(sorted_in) == len(set(sorted_in)), "a route is in two sets"
    assert set(_names()) == set(sorted_in)


def test_a_named_level_is_not_found(kb: Kb, level: dict[str, Any]) -> None:
    for name in sorted(NAMING):
        method, path = _path(name, level)
        wanted = 403 if name in levels.DOCUMENT_WRITES else 404
        # By its path where it has one, and by ?project= in any case.
        for params in ({"project": LEVEL}, *([{"project": "main"}, {}] if "{" in name else [])):
            body = {"project": "beta", "external_id": "stolen", "collection_name": "x"}
            r = kb.client.request(method, path, params=params, headers=KEY, json=body)
            assert r.status_code == wanted, (name, params, r.status_code, r.text)
            assert SECRET not in r.text, (name, params)
        if "{doc_id}" in name:
            short = path.replace(NOTE, NOTE[:10])
            r = kb.client.request(method, short, params={"project": "main"}, headers=KEY)
            assert r.status_code in (400, wanted), (name, r.status_code)  # no prefixes: 400
    assert _holdings(kb) == level["before"]


def test_bodies(kb: Kb, level: dict[str, Any]) -> None:
    for name, calls in BODIES.items():
        method, path = _path(name, level)
        for body, status in calls:
            r = kb.client.request(method, path, json=body, headers=KEY)
            wanted = 403 if name in levels.DOCUMENT_WRITES else status
            assert r.status_code == wanted, (name, body, r.status_code, r.text)
            assert SECRET not in r.text, (name, body)
            # A refusal repeats at most what the caller sent.
            assert NOTE not in r.text or NOTE in str(body), (name, body)
    for name, calls in FORMS.items():
        method, path = _path(name, level)
        for form, status in calls:
            files = {"file": ("a.md", b"# a\n")}
            r = kb.client.request(method, path, data=form, files=files, headers=KEY)
            wanted = 403 if name in levels.DOCUMENT_WRITES else status
            assert r.status_code == wanted, (name, form, r.status_code, r.text)
    # Nothing is copied into a level, nor anywhere, but by kb-api.
    (public,) = [d["doc_id"] for d in kb.get("/documents", project="main").json()["documents"]]
    body = {"project": LEVEL, "external_id": "planted"}
    copied = kb.client.post(f"/documents/{public}/copy", json=body, headers=KEY)
    assert copied.status_code == 403, copied.text
    assert kb.client.patch(
        "/projects/beta", json={"collection_name": "kbl_w1"}, headers=KEY
    ).status_code == 400
    assert api._runtime["active_project"] == "main"
    assert _holdings(kb) == level["before"]


def test_nothing_else_mentions_it(kb: Kb, level: dict[str, Any]) -> None:
    for name in sorted(NEUTRAL):
        method, path = _path(name, level)
        r = kb.client.request(method, path, headers=KEY, json=None if method == "GET" else {})
        assert r.status_code < 500 or name.startswith(("POST /ai", "POST /broker")), (name, r.text)
        for word in (SECRET, LEVEL, NOTE, FILE):
            assert word not in r.text, (name, word)
    r = kb.get("/export/sources", doc_ids=NOTE)
    assert NOTE not in r.text
    assert kb.get("/documents").status_code == 200
    assert SECRET not in kb.get("/documents").text
    # A rebuild of everything renews the level too, and does not say so.
    job = kb.job(kb.post("/rebuild", all_projects=True))
    assert job["status"] == "done", job
    assert LEVEL not in str(job) and SECRET not in str(job)
    assert _holdings(kb) == level["before"]


def test_kb_api_reaches_levels_and_all_else(kb: Kb, level: dict[str, Any]) -> None:
    assert len(level["before"]["docs"]) == 2 and level["before"]["found"]
    with kb.as_kb_api():
        assert {p["slug"] for p in kb.get("/projects").json()["projects"]} >= {"main", LEVEL}
        assert SECRET in kb.get(f"/documents/{NOTE}", project=LEVEL).text
        assert "open shelf" in kb.found("main", LEVEL) and SECRET in kb.found("main", LEVEL)
        assert kb.get(f"/jobs/{level['job_id']}").status_code == 200
        # Where uploads of kb-ui go is never a level, whoever asks.
        for body in ({"active_project": LEVEL}, {"active_collection": LEVEL}):
            assert kb.post("/settings", body).status_code == 404
        assert kb.result(kb.post(f"/projects/{LEVEL}/erase"))["documents"] == 2
        assert kb.get("/documents", project=LEVEL).status_code == 404


def test_a_levels_documents_stay_out_of_the_archives_git_history(
    kb: Kb, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A commit would outlive the erase."""
    if kb.store is not None:
        pytest.skip("only the filesystem archive is under git")
    committed: list[str] = []
    monkeypatch.setattr("pipeline.acquisition._git_commit", lambda *a: committed.append(a[2]))
    with kb.as_kb_api():
        kb.post("/projects", {"name": LEVEL})
        kb.result(kb.text("e-1", "Level text.", project=LEVEL, title=SECRET))
    kb.result(kb.upload("# Shared\n\nShared text.\n", project="main"))
    assert committed and SECRET not in committed


def test_hidden_jobs_leave_the_page_of_visible_ones_full(kb: Kb) -> None:
    mine = kb.job(kb.post("/rebuild"))["job_id"]  # what kb-api queues is hidden: kb.upload's
    with kb.as_kb_api():
        kb.post("/projects", {"name": LEVEL})
        for i in range(60):
            kb.text(f"e-{i}", f"text {i}", project=LEVEL)
    assert [j["job_id"] for j in kb.get("/jobs").json()["jobs"]] == [mine]


def test_the_record_of_a_levels_ai_calls_has_no_text(kb: Kb, level: dict[str, Any]) -> None:
    """For the ordinary key: kb-api's key is shown the texts, which kb-api shows kb's admins."""
    (row,) = kb.get("/ai-interactions").json()["interactions"]
    detail = kb.get(f"/ai-interactions/{row['id']}").json()
    assert detail["purpose"] == "document_conversion" and detail["level"] is True
    texts = ("request_system", "request_user", "response_text", "error")
    assert [detail[k] for k in texts] == [None] * 4
    assert detail["doc_id"] is None and detail["turn_id"] is None
    assert kb.get("/ai-interactions", doc_id=NOTE).json()["total"] == 0
    with kb.as_kb_api():
        detail = kb.get(f"/ai-interactions/{row['id']}").json()
        assert [detail[k] for k in texts] == [SECRET] * 4 and detail["doc_id"] == NOTE


def test_a_levels_runs_are_kb_apis(kb: Kb, level: dict[str, Any]) -> None:
    assert kb.get("/traces").json()["runs"] == []
    assert kb.get(f"/traces/{RUN}").status_code == 404
    with kb.as_kb_api():
        runs = {r["id"]: r for r in kb.get("/traces").json()["runs"]}
        assert {RUN, "tool_1"} <= set(runs) and runs[RUN]["title"] == SECRET  # and searches
        steps = kb.get(f"/traces/{RUN}").json()["steps_list"]
        assert [x["kind"] for x in steps] == ["llm"]
        step = kb.get(f"/traces/{RUN}/steps/{steps[0]['id']}").json()
        assert step["interaction"]["request_user"] == SECRET


# ---------------------------------------------------------------------------
# Whose key
# ---------------------------------------------------------------------------


def _set_keys(monkeypatch: pytest.MonkeyPatch, shared: str, levels_: str) -> None:
    monkeypatch.setattr(api, "_PIPELINE_API_SECRET", shared)
    monkeypatch.setattr(api, "_PIPELINE_LEVELS_SECRET", levels_)


def test_each_key_is_one_caller(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_keys(monkeypatch, KEY["X-API-Key"], LEVELS_KEY["X-API-Key"])
    assert api._caller_of(KEY["X-API-Key"]) == "shared"
    assert api._caller_of(LEVELS_KEY["X-API-Key"]) == "levels"
    for wrong in ("", None, "other"):
        with pytest.raises(HTTPException) as e:
            api._caller_of(wrong)
        assert e.value.status_code == 403


def test_a_blank_levels_key_opens_nothing(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_keys(monkeypatch, "s", "")
    for key in ("", None):
        with pytest.raises(HTTPException):
            api._caller_of(key)


def test_one_secret_for_both_opens_no_level(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_keys(monkeypatch, "same", "same")
    assert api._caller_of("same") == "shared"


def test_the_levels_key_alone_opens_nothing(monkeypatch: pytest.MonkeyPatch) -> None:
    """Fail closed: the pipeline is not set up until the ordinary secret is."""
    _set_keys(monkeypatch, "", "levels-secret")
    with pytest.raises(HTTPException) as e:
        api._caller_of("levels-secret")
    assert e.value.status_code == 503


def test_outside_a_request_everything_is_visible() -> None:
    assert levels.visible(LEVEL) and levels.job_visible({"project": LEVEL, "level": True})


# ---------------------------------------------------------------------------
# The registry
# ---------------------------------------------------------------------------


def test_what_is_a_level() -> None:
    assert is_level("kbl_x") and is_level("KBL_x")
    assert not is_level("kb_x") and not is_level("") and not is_level(None)


@pytest.mark.parametrize("backend", ["filesystem", "database"])
def test_a_level_is_never_the_default_project(backend: str, config: Any, tmp_path: Path) -> None:
    from sqlalchemy import create_engine

    from pipeline.document_store import DatabaseDocumentStore

    if backend == "filesystem":
        registry: Any = ProjectRegistry(config.kb_root)
    else:
        store = DatabaseDocumentStore(create_engine(f"sqlite:///{tmp_path}/kb.db"))
        registry = make_project_registry(_database(config), store.session_factory)
    registry.create("kbl_first")
    assert registry.ensure_default("kb_chunks").slug == "kb_chunks"
    registry.create("kbl_second")
    registry.create("later")
    assert [p.slug for p in registry.list()] == ["kb_chunks", "later", "kbl_first", "kbl_second"]
    registry.delete("kb_chunks")
    assert registry.ensure_default("kb_chunks").slug == "later"


def _database(config: Any) -> Any:
    import dataclasses

    return dataclasses.replace(config, storage_backend="database")
