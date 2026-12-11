"""kb-api in a test: the real service over the real pipeline API, with a fake pacod-id."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from kb_api import worker as worker_module
from kb_api.app import app
from kb_api.db import Space
from pipeline import api
from tests.fake_id import INTERNAL_URL, ISSUER, SERVICE_CLIENT, FakeId
from tests.pipeline_support import LEVELS_KEY, Kb
from tests.web_support import wait_until

ORG = "org_acme"


class Person:
    """Someone calling kb-api with their own access token."""

    def __init__(self, levels: Levels, sub: str) -> None:
        self.levels, self.sub, self.sid = levels, sub, f"sid_{sub}"

    def call(self, method: str, path: str, **kwargs: Any) -> httpx.Response:
        token = self.levels.fake.access_token(self.sub, self.sid)
        headers = {"Authorization": f"Bearer {token}"}
        return self.levels.client.request(method, path, headers=headers, **kwargs)

    def get(self, path: str, **params: Any) -> httpx.Response:
        return self.call("GET", path, params=params)

    def post(self, path: str, json: Any = None) -> httpx.Response:
        return self.call("POST", path, json=json)

    def ok(self, method: str, path: str, **kwargs: Any) -> Any:
        r = self.call(method, path, **kwargs)
        assert r.is_success, (r.status_code, r.text)
        return r.json()

    def add(self, space: str, text: str, name: str = "note.md", **form: Any) -> httpx.Response:
        return self.call(
            "POST",
            f"/v1/spaces/{space}/documents",
            files={"file": (name, f"# {name}\n\n{text}\n".encode())},
            data=form,
        )

    def has(self, space: str, text: str, name: str = "note.md") -> str:
        """Add a document and wait until it is read; its id."""
        r = self.add(space, text, name)
        assert r.status_code == 202, r.text
        self.levels.settle()
        doc = self.ok("GET", f"/v1/documents/{r.json()['id']}")
        assert doc["status"] == "ok", doc
        return str(doc["id"])

    def tree(self) -> dict[str, Any]:
        tree: dict[str, Any] = self.ok("GET", "/v1/spaces")
        return tree

    def private(self, org: str = ORG) -> str:
        """The id of their private space."""
        (mine,) = [
            o["private"]["id"]
            for o in self.tree()["organisations"]
            if o["organisation_id"] == org and o["private"]
        ]
        return str(mine)

    def found(self, query: str = "anything", **body: Any) -> str:
        """Every text a search returns, joined."""
        answer = self.ok("POST", "/v1/search", json={"query": query, "top_k": 50, **body})
        return "\n".join(r["text"] for r in answer["results"])


class Levels:
    def __init__(self, client: TestClient, fake: FakeId, kb: Kb) -> None:
        self.client, self.fake, self.kb = client, fake, kb

    @property
    def service(self) -> Any:
        return app.state.kb

    def person(self, sub: str, role: str | None = None, *path: str) -> Person:
        """An account, with *role* at the scope *path* below the platform."""
        # Real ids have one underscore, and the pipeline refuses anything else.
        name = sub if sub.startswith("usr_") else f"usr_{sub.replace('_', '')}"
        if name not in self.fake.accounts:
            self.fake.account(name, f"{sub}@example.test", sub.title())
        if role is not None:
            self.give(name, role, *path)
        return Person(self, name)

    def give(self, sub: str, role: str, *path: str) -> None:
        self.heard(self.fake.bind(sub, role, ("platform", *path)))

    def heard(self, seq: int) -> None:
        """Until kb-api's copy of pacod-id's decisions has change *seq*."""
        wait_until(lambda: self.service.identity.cache.seq >= seq)

    def at(self, org: str = ORG, workspace: str | None = None) -> tuple[str, ...]:
        path = (f"organisation:{org}",)
        return path if workspace is None else (*path, f"kb.workspace:{workspace}")

    def add_organisation(self, name: str = "Acme", oid: str = ORG) -> str:
        """An organisation in the knowledge base; its space's id."""
        self.fake.organisation(oid, name, slug=name.lower(), products=("gw",))
        admin = self.person("root", "id.admin")
        space: str = admin.ok("POST", "/v1/organisations", json={"id": oid})["id"]
        return space

    def rows(self, kind: type[Any] = Space) -> list[Any]:
        with self.service.db.session() as s:
            return list(s.query(kind))

    def settle(self) -> None:
        """Until kb-api's background work has nothing left to do."""
        wait_until(lambda: not self.client.portal.call(self.service.worker.round))  # type: ignore[union-attr]


@contextmanager
def levels_running(
    kb: Kb, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, catalog: bool = True
) -> Iterator[Levels]:
    """The fixture ``levels`` (conftest.py)."""
    fake = FakeId()
    if catalog:
        fake.catalog = {"product": "kb"}  # kb-ui has pushed kb's rules
    for name, value in (
        ("KB_API_DB_HOST", ""),
        ("KB_API_DB_PATH", str(tmp_path / "kb-api.db")),
        ("PIPELINE_API_URL", "http://pipeline.test"),
        ("PIPELINE_LEVELS_SECRET", LEVELS_KEY["X-API-Key"]),
        ("PACOD_ID_ISSUER", ISSUER),
        ("PACOD_ID_INTERNAL_URL", INTERNAL_URL),
        ("PACOD_ID_SERVICE_CLIENT_ID", SERVICE_CLIENT[0]),
        ("PACOD_ID_SERVICE_SECRET", SERVICE_CLIENT[1]),
    ):
        monkeypatch.setenv(name, value)
    # The background work runs when a test says so (Levels.settle), and tries again at once.
    monkeypatch.setattr(worker_module, "BUSY_SECS", 3600.0)
    monkeypatch.setattr(worker_module, "IDLE_SECS", 3600.0)
    monkeypatch.setattr(worker_module, "RETRY_FIRST_SECS", 0.0)
    monkeypatch.setattr(worker_module, "RETRY_MAX_SECS", 0.0)
    monkeypatch.setattr(worker_module.Worker, "wake", lambda _self: None)
    app.state.id_transport = httpx.MockTransport(fake.handle)
    app.state.pipeline_transport = httpx.ASGITransport(app=api.app)
    try:
        with TestClient(app) as client:
            wait_until(lambda: app.state.kb.identity.cache.ready)
            yield Levels(client, fake, kb)
    finally:
        del app.state.id_transport, app.state.pipeline_transport
