"""kb-api in a test: the real service over the real pipeline API, with a fake pacod-id."""

from __future__ import annotations

import base64
import hashlib
import json
import time
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url, text
from starlette.concurrency import run_in_threadpool

from kb_api import worker as worker_module
from kb_api.app import app
from kb_api.db import Space
from kb_api.repeating import Repeating
from pipeline import api
from tests.fake_id import INTERNAL_URL, ISSUER, SERVICE_CLIENT, UI_ORIGIN, FakeId
from tests.pipeline_support import LEVELS_KEY, PG_URL, Kb
from tests.web_support import login_as, wait_for_seq, wait_until, web_client

ORG = "org_acme"
GATEWAY_URL = "http://gateway.test"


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

    def publishes(self, space: str, title: str = "Open", **rule: Any) -> str:
        """Let AI agents read part of *space*: all of it, unless *rule* says which. Its id."""
        body = {"title": title, "rule": rule or {"whole": True}}
        made = self.ok("POST", f"/v1/spaces/{space}/publications", json=body)
        return str(made["id"])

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

    def makes_type(self, space: str, *fields: dict[str, Any], name: str = "Thing") -> str:
        """A type of entry in *space*; its id."""
        body = {"name": name, "plural": f"{name}s", "fields": list(fields)}
        return str(self.ok("POST", f"/v1/spaces/{space}/types", json=body)["id"])

    def writes(self, space: str, type_id: str, title: str, **values: Any) -> dict[str, Any]:
        """An entry in *space*, as kb-api shows it."""
        body = {"type": type_id, "title": title, "values": values}
        entry: dict[str, Any] = self.ok("POST", f"/v1/spaces/{space}/entries", json=body)
        return entry

    def entry(self, entry_id: str) -> dict[str, Any]:
        entry: dict[str, Any] = self.ok("GET", f"/v1/entries/{entry_id}")
        return entry

    def saves(self, entry: dict[str, Any], title: str = "", **values: Any) -> httpx.Response:
        """Change *entry*, as it was when it was read."""
        body = {
            "version": entry["version"], "title": title or entry["title"], "values": values,
        }
        return self.call("PUT", f"/v1/entries/{entry['id']}", json=body)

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


class Gateway:
    """pacod-gw, as far as it says whom an agent works for."""

    def __init__(self) -> None:
        self.key, self.kid, self.up, self.asked = Ed25519PrivateKey.generate(), "gw-1", True, 0

    def handle(self, request: httpx.Request) -> httpx.Response:
        assert str(request.url) == f"{GATEWAY_URL}/.well-known/jwks.json"
        self.asked += 1
        if not self.up:
            return httpx.Response(503)
        x = base64.urlsafe_b64encode(self.key.public_key().public_bytes_raw()).rstrip(b"=")
        key = {"kty": "OKP", "crv": "Ed25519", "x": x.decode(), "kid": self.kid}
        return httpx.Response(200, json={"keys": [{**key, "use": "sig", "alg": "EdDSA"}]})

    def claims(self, sub: str, token: str, **changed: Any) -> dict[str, Any]:
        digest = hashlib.sha256(token.encode()).digest()
        claims = {
            "iss": "pacod-gw", "aud": "http://kb-api:8000/mcp", "sub": sub,
            "iat": int(time.time()), "exp": int(time.time()) + 60, "jti": uuid.uuid4().hex,
            "ath": base64.urlsafe_b64encode(digest).rstrip(b"=").decode(),
            "organisation": "org_at_the_gateway", "workspace": "wsp_x",
        }  # fmt: skip
        return {k: v for k, v in {**claims, **changed}.items() if v is not None}

    def says(self, sub: str, token: str, **changed: Any) -> str:
        """The statement that the holder of *token* is asked by *sub*."""
        header = {"typ": "pacod-gw-user+jwt", "kid": self.kid}
        claims = self.claims(sub, token, **changed)
        return jwt.encode(claims, self.key, algorithm="EdDSA", headers=header)


class Agent:
    """An AI agent, asking with the token of its service account."""

    def __init__(self, levels: Levels, sub: str, person: str = "") -> None:
        self.levels, self.sub, self.person = levels, sub, person
        self.token = levels.fake.service_token(sub)

    def working_for(self, person: Person) -> Agent:
        """The same one, while *person* asks it something."""
        agent = Agent(self.levels, self.sub, person.sub)
        agent.token = self.token
        return agent

    def rpc(self, method: str, params: Any = None, **headers: str) -> httpx.Response:
        body = {"jsonrpc": "2.0", "id": 7, "method": method}
        if params is not None:
            body["params"] = params
        sent = {"Authorization": f"Bearer {self.token}", **headers}
        if self.person:
            sent.setdefault(
                "x-gw-user-statement", self.levels.gateway.says(self.person, self.token)
            )
        return self.levels.client.post("/mcp", json=body, headers=sent)

    def call(self, tool: str, **given: Any) -> dict[str, Any]:
        """A tool's whole answer."""
        r = self.rpc("tools/call", {"name": tool, "arguments": given})
        assert r.status_code == 200, (r.status_code, r.text)
        answer: dict[str, Any] = r.json()["result"]
        return answer

    def ask(self, tool: str, **given: Any) -> dict[str, Any]:
        """What a tool that works says."""
        answer = self.call(tool, **given)
        assert not answer["isError"], answer
        (text,) = answer["content"]
        said: dict[str, Any] = json.loads(text["text"])
        return said

    def told(self, tool: str, **given: Any) -> str:
        """What the agent is told when a tool does not work."""
        answer = self.call(tool, **given)
        assert answer["isError"], answer
        return str(answer["content"][0]["text"])

    def titles(self, **given: Any) -> list[str]:
        """What it finds when it lists everything."""
        return [e["title"] for e in self.ask("list", limit=100, **given)["entries"]]

    def finds(self, query: str, **given: Any) -> list[str]:
        return [x["title"] for x in self.ask("search", query=query, limit=20, **given)["found"]]

    def everything(self, query: str = "anything") -> str:
        """All that it can get to read."""
        catalogue = self.ask("catalogue")
        rows = self.ask("list", limit=100)["entries"]
        rows += [f for p in rows if "fields" in p for f in self.ask("get", id=p["id"])["files"]]
        said = [catalogue, rows, self.ask("search", query=query, limit=20)]
        said += [self.ask("get", id=x["id"]) for x in rows]
        said += [self.ask("related", id=x["id"]) for x in rows]
        said.append(self.ask("who_to_ask", topic=query))
        return json.dumps(said, ensure_ascii=False)


class Levels:
    def __init__(self, client: TestClient, fake: FakeId, kb: Kb) -> None:
        self.client, self.fake, self.kb = client, fake, kb
        self.gateway: Gateway = app.state.gateway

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

    def agent(self, *paths: tuple[str, ...], name: str = "agent") -> Agent:
        """A service account that is an agent at these scopes."""
        for path in paths:
            self.give(f"svc_{name}", "kb.agent", *path)
        return Agent(self, f"svc_{name}")

    def workspace(self, curator: Person, organisation: str, name: str = "Sales") -> str:
        """A workspace in the organisation whose space is *organisation*; its own space's id."""
        path = f"/v1/spaces/{organisation}/workspaces"
        return str(curator.ok("POST", path, json={"name": name})["id"])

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

    def round(self) -> bool:
        """One round of kb-api's background work; True when something is left to do."""
        assert self.client.portal is not None
        return bool(self.client.portal.call(self.service.worker.round))

    def settle(self) -> None:
        """Until kb-api's background work has nothing left to do."""
        wait_until(lambda: not self.round())

    def set(self, kind: type[Any], row_id: str, **values: Any) -> None:
        """Change a row behind kb-api's back."""
        with self.service.db.session() as s:
            row = s.get_one(kind, row_id)
            for name, value in values.items():
                setattr(row, name, value)


async def _begin_only(worker: worker_module.Worker) -> None:
    await worker.begin()


@contextmanager
def levels_database(storage: str, tmp_path: Path) -> Iterator[dict[str, str]]:
    """An empty database for kb-api, as its settings name it: PostgreSQL where *storage* (the
    parameter of the fixture ``kb``) is, else a SQLite file."""
    if storage != "postgres":
        yield {"KB_API_DB_HOST": "", "KB_API_DB_PATH": str(tmp_path / "kb-api.db")}
        return
    url, name = make_url(PG_URL), f"kb_api_test_{uuid.uuid4().hex}"
    server = create_engine(url, isolation_level="AUTOCOMMIT")
    with server.connect() as con:
        con.execute(text(f"CREATE DATABASE {name}"))
    try:
        yield {
            "KB_API_DB_HOST": url.host or "",
            "KB_API_DB_PORT": str(url.port or ""),
            "KB_API_DB_NAME": name,
            "KB_API_DB_USER": url.username or "",
            "KB_API_DB_PASSWORD": url.password or "",
        }
    finally:
        with server.connect() as con:
            con.execute(text(f"DROP DATABASE {name} WITH (FORCE)"))
        server.dispose()


class Through(httpx.AsyncBaseTransport):
    """The UI's calls to kb-api, which runs in its own test client and event loop."""

    def __init__(self, client: TestClient) -> None:
        self.client = client

    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        content = await request.aread()
        headers = [(k, v) for k, v in request.headers.items() if k != "host"]
        path = request.url.raw_path.decode()
        r = await run_in_threadpool(
            self.client.request, request.method, path, headers=dict(headers), content=content
        )
        return httpx.Response(r.status_code, headers=r.headers, content=r.content)


def _ui(path: str) -> str:
    """A page of the spaces' (``/kb/spaces`` + *path*), or one named in full (``/kb/…``)."""
    return path if path.startswith("/kb/") else f"/kb/spaces{path}"


class Screens:
    """The UI over kb-api, in one browser."""

    def __init__(self, levels: Levels, browser: TestClient) -> None:
        self.levels, self.browser = levels, browser

    def sign_in(self, person: Person) -> None:
        email = self.levels.fake.accounts[person.sub]["email"]
        wait_for_seq(self.browser, self.levels.fake.seq)
        login_as(self.browser, self.levels.fake, None, sub=person.sub, email=email)

    def get(self, path: str = "", **kwargs: Any) -> httpx.Response:
        return self.browser.get(_ui(path), **kwargs)

    def page(self, path: str = "") -> str:
        r = self.get(path)
        assert r.status_code == 200, (r.status_code, r.text)
        return r.text

    def post(self, path: str, **form: Any) -> httpx.Response:
        files = form.pop("files", None)
        return self.browser.post(_ui(path), data=form, files=files, follow_redirects=False)

    def done(self, path: str, **form: Any) -> str:
        """A form that works: the page it leads to."""
        r = self.post(path, **form)
        assert r.status_code == 303, (r.status_code, r.text)
        self.levels.heard(self.levels.fake.seq)  # a change of roles reaches it by itself
        shown = self.browser.get(r.headers["location"])
        assert shown.status_code == 200, shown.text
        return shown.text


@contextmanager
def screens_running(
    levels: Levels,
    monkeypatch: pytest.MonkeyPatch,
    transport: Any = None,
    pipeline: httpx.AsyncBaseTransport | None = None,
) -> Iterator[Screens]:
    """The fixture ``screens`` (conftest.py). *pipeline*: what kb-ui's own calls to the
    pipeline (the shared projects) reach; by default a pipeline that does not answer."""
    from web.app import app as web_app

    def _no_pipeline(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(503)

    monkeypatch.setenv("KB_API_URL", "http://kb-api.test")
    web_app.state.kb_api_transport = transport or Through(levels.client)
    try:
        with web_client(levels.fake, pipeline or httpx.MockTransport(_no_pipeline)) as browser:
            yield Screens(levels, browser)
    finally:
        del web_app.state.kb_api_transport


@contextmanager
def levels_running(
    kb: Kb,
    database: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
    fake: FakeId | None = None,
) -> Iterator[Levels]:
    """The fixture ``levels`` (conftest.py). *database*: kb-api's settings for it; with that
    of an earlier run and its *fake*, kb-api starts again where it stopped."""
    if fake is None:
        fake = FakeId()
        # kb's rules, until kb-api's own push lands: organisations are made at once.
        fake.catalog = {"product": "kb"}
    for name, value in (
        *database.items(),
        ("PIPELINE_API_URL", "http://pipeline.test"),
        ("PIPELINE_LEVELS_SECRET", LEVELS_KEY["X-API-Key"]),
        ("PACOD_ID_ISSUER", ISSUER),
        ("PACOD_ID_INTERNAL_URL", INTERNAL_URL),
        ("PACOD_ID_SERVICE_CLIENT_ID", SERVICE_CLIENT[0]),
        ("PACOD_ID_SERVICE_SECRET", SERVICE_CLIENT[1]),
        ("KB_UI_ORIGIN", UI_ORIGIN),
        ("KB_GATEWAY_URL", GATEWAY_URL),
    ):
        monkeypatch.setenv(name, value)
    # The background work runs when a test says so (Levels.settle), and tries again at once.
    monkeypatch.setattr(worker_module, "RETRY_FIRST_SECS", 0.0)
    monkeypatch.setattr(worker_module, "RETRY_MAX_SECS", 0.0)
    monkeypatch.setattr(worker_module.Worker, "wake", lambda _self: None)
    monkeypatch.setattr(worker_module.Worker, "_run", _begin_only)
    monkeypatch.setattr(Repeating, "start", lambda _self: None)
    app.state.id_transport = httpx.MockTransport(fake.handle)
    app.state.pipeline_transport = httpx.ASGITransport(app=api.app)
    app.state.gateway = Gateway()
    app.state.gateway_transport = httpx.MockTransport(app.state.gateway.handle)
    try:
        with TestClient(app) as client:
            wait_until(lambda: app.state.kb.identity.cache.ready)
            yield Levels(client, fake, kb)
    finally:
        del app.state.id_transport, app.state.pipeline_transport
        del app.state.gateway_transport, app.state.gateway
