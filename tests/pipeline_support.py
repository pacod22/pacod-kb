"""The pipeline API in a test, with real stores: the fixture ``kb`` (conftest.py).

Storage is the filesystem, a database (SQLite) or, with KB_TEST_PG_URL (see test_pg_fts.py),
also PostgreSQL. With MockEmbedder a search returns whatever its scope holds, so a result is
an isolation check.
"""

from __future__ import annotations

import dataclasses
import os
import re
import uuid
from collections.abc import Iterator
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from qdrant_client import QdrantClient

from pipeline import api, levels
from pipeline.document_store import DatabaseDocumentStore, make_document_store
from pipeline.indexer import FtsDb, PostgresFtsDb
from pipeline.ledger import ledger_session_factory
from pipeline.projects import make_project_registry
from pipeline.vectorstore import QdrantVectorStore
from tests.test_phase3 import MockEmbedder

KEY = {"X-API-Key": "test-secret"}  # the operator's scripts' (and kb-ui's, without UI_KEY)
UI_KEY = {"X-API-Key": "ui-secret"}  # kb-ui's
LEVELS_KEY = {"X-API-Key": "levels-secret"}  # kb-api's: the only one that writes documents
_MISSING = object()


def _writes(method: str, path: str) -> bool:
    """Whether *path* is one of levels.DOCUMENT_WRITES."""
    for name in levels.DOCUMENT_WRITES:
        verb, template = name.split(" ", 1)
        if verb == method and re.fullmatch(re.sub(r"\{[a-z_]+\}", "[^/]+", template), path):
            return True
    return False


class Kb:
    """The pipeline API with projects main (active), alpha and beta.

    Its calls go with :attr:`key`, but a document write goes as kb-api, which alone adds,
    replaces, copies and removes documents (pipeline/levels.py): what a key may not write
    tests ask with that key themselves (test_pipeline_ui_key.py)."""

    def __init__(self, client: TestClient, config: Any, store: Any, qdrant: Any) -> None:
        self.client, self.config, self.store, self.qdrant = client, config, store, qdrant
        self.key = KEY
        self.storage = ""  # the fixture's parameter

    @contextmanager
    def as_kb_api(self) -> Iterator[None]:
        """The calls below with kb-api's key, which reaches levels."""
        self.key = LEVELS_KEY
        try:
            yield
        finally:
            self.key = KEY

    def _key(self, method: str, path: str) -> dict[str, str]:
        return LEVELS_KEY if _writes(method, path) else self.key

    def get(self, path: str, **params: Any) -> httpx.Response:
        return self.client.get(path, params=params, headers=self.key)

    def post(self, path: str, json: Any = None, **params: Any) -> httpx.Response:
        return self.client.post(path, json=json, params=params, headers=self._key("POST", path))

    def delete(self, path: str, **params: Any) -> httpx.Response:
        return self.client.delete(path, params=params, headers=self._key("DELETE", path))

    def upload(self, text: str, name: str = "note.md", **form: Any) -> httpx.Response:
        return self.client.post(
            "/ingest/file", files={"file": (name, text.encode())}, data=form, headers=LEVELS_KEY
        )

    def job(self, response: httpx.Response) -> dict[str, Any]:
        """The finished job a request queued (the test job queue runs inline), read as kb-api,
        which sees every job: what a key may see of them is test_levels_confinement.py's."""
        assert response.status_code == 200, response.text
        job: dict[str, Any] = self.client.get(
            f"/jobs/{response.json()['job_id']}", headers=LEVELS_KEY
        ).json()
        return job

    def result(self, response: httpx.Response) -> dict[str, Any]:
        job = self.job(response)
        assert job["status"] == "done", job
        result: dict[str, Any] = job["result"]
        return result

    def text(self, external_id: str, text: str, project: str = "alpha", **kw: Any) -> Any:
        body = {"title": "Note", "project": project, "external_id": external_id, "text": text}
        return self.post("/ingest/text", {**body, **kw})

    def search(self, query: str = "anything", **body: Any) -> list[dict[str, Any]]:
        body = {"query": query, "top_k": 50, "wrap_untrusted": False, **body}
        r = self.post("/query", body)
        assert r.status_code == 200, r.text
        results: list[dict[str, Any]] = r.json()["results"]
        return results

    def found(self, *projects: str, query: str = "anything") -> str:
        """Every text a search over *projects* returns, joined."""
        hits = self.search(query, targets=[{"project": p} for p in projects])
        return "\n".join(h["text"] for h in hits)


PG_URL = os.environ.get("KB_TEST_PG_URL", "")


def _own_schema(request: pytest.FixtureRequest) -> Any:
    """An engine on a PostgreSQL schema of its own: the database may hold someone's data."""
    from sqlalchemy import create_engine, text

    schema = f"kb_test_{uuid.uuid4().hex}"
    admin = create_engine(PG_URL)
    with admin.begin() as con:
        con.execute(text(f"CREATE SCHEMA {schema}"))
    engine = create_engine(PG_URL, connect_args={"options": f"-csearch_path={schema}"})

    def drop() -> None:
        engine.dispose()
        with admin.begin() as con:
            con.execute(text(f"DROP SCHEMA {schema} CASCADE"))
        admin.dispose()

    request.addfinalizer(drop)
    return engine



@contextmanager
def running(
    request: pytest.FixtureRequest, config: Any, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[Kb]:
    """The fixture ``kb`` (conftest.py) in the storage mode *request* names."""
    from sqlalchemy import create_engine

    from pipeline.api_routes import documents, ingest, maintenance, projects, query
    from pipeline.gateway import Gateway
    from pipeline.runtime_config import _CACHE

    @asynccontextmanager
    async def _noop(_: Any) -> Any:
        yield

    _CACHE.clear()
    monkeypatch.setattr(api, "_PIPELINE_API_SECRET", KEY["X-API-Key"])
    monkeypatch.setattr(api, "_PIPELINE_LEVELS_SECRET", LEVELS_KEY["X-API-Key"])
    monkeypatch.setattr(api, "_PIPELINE_UI_SECRET", UI_KEY["X-API-Key"])
    monkeypatch.setattr(api.app.router, "lifespan_context", _noop)
    if request.param != "filesystem":
        config = dataclasses.replace(config, storage_backend="database")
        if request.param == "postgres":
            engine = _own_schema(request)
        else:
            engine = create_engine(f"sqlite:///{tmp_path}/kb.db")

        def fts(_config: Any) -> Any:
            if request.param == "postgres":
                return PostgresFtsDb(engine, shared=True)
            return FtsDb(tmp_path / "fts.db")

        store: Any = DatabaseDocumentStore(engine)
        factory = store.session_factory
        for module in (api, documents, ingest, maintenance, projects, query):
            monkeypatch.setattr(module, "make_fts_db", fts)
    else:
        store, factory = make_document_store(config), None
    ledger = ledger_session_factory(config, store)
    monkeypatch.setattr(api, "_job_session_factory", factory)
    monkeypatch.setattr(api, "_ledger_factory", ledger)
    # As the lifespan (a noop here) does: readings run the adopted reader, version 1.
    from pipeline.agents.store import ensure_reader

    ensure_reader(ledger)

    registry = make_project_registry(config, factory)
    for name in ("main", "alpha", "beta"):
        registry.create(name)
    qdrant = QdrantClient(":memory:")
    for name in ("main", "alpha", "beta"):
        QdrantVectorStore(qdrant, name)
    state = {
        "config": config,
        "ledger_factory": ledger,
        "gateway": Gateway("", ""),
        "embedder": MockEmbedder(),
        "project_registry": levels.VisibleProjects(registry),
        "vector_store": QdrantVectorStore(qdrant, "main"),
        "document_store": levels.VisibleDocuments(store),
    }
    saved_state = {k: getattr(api.app.state, k, _MISSING) for k in state}
    saved_runtime, saved_jobs = dict(api._runtime), dict(api._jobs)
    for k, v in state.items():
        setattr(api.app.state, k, v)
    api._jobs.clear()
    api._runtime.clear()
    api._runtime.update(
        active_project="main",
        active_collection="main",
        language_validation_enabled=False,  # it misreads the tests' few words
    )
    try:
        with TestClient(api.app) as client:
            kb = Kb(client, config, store, qdrant)
            kb.storage = request.param
            yield kb
    finally:
        for target, saved in ((api._runtime, saved_runtime), (api._jobs, saved_jobs)):
            target.clear()  # type: ignore[attr-defined]
            target.update(saved)  # type: ignore[attr-defined]
        for k, v in saved_state.items():
            if v is _MISSING:
                delattr(api.app.state, k)
            else:
                setattr(api.app.state, k, v)
        _CACHE.clear()
