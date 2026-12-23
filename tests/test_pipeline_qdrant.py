"""The pipeline's Qdrant routes (pipeline/api_routes/qdrant.py), against a real, in-memory Qdrant.

They show and touch only kb's collections: KB_QDRANT_COLLECTION_PREFIX ("kb_") and those kb's
projects own (main, alpha and beta here); pacod-ap's pacod_* collections and anything else are a
404, and so is a level's to any key but kb-api's, which reads it (for kb's administrators,
kb_api/vector_collections.py) and changes it no more than the others. Ported from kb-ui's
tests/test_web_qdrant_allowlist.py.
"""

from __future__ import annotations

import dataclasses
import json
import re
import uuid
from typing import Any

import httpx
import pytest
from fastapi.routing import APIRoute
from qdrant_client.models import (
    CreateAlias,
    CreateAliasOperation,
    Distance,
    PointStruct,
    VectorParams,
)

from pipeline import api
from pipeline.api_routes.qdrant import router
from tests.pipeline_support import KEY, LEVELS_KEY, Kb

# Once, over files: the routes keep nothing of their own.
on_files = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FOREIGN = "pacod_starter_kb"
LEVEL = "kbl_w1"  # what a workspace keeps: never for kb's platform roles
EXTRA = "kb_extra"  # kb's by its name, no project's
QDRANT = "http://qdrant.test"


def _point(n: int, source: str, **payload: Any) -> PointStruct:
    """A point as kb indexes them: valid_until is always there, null while current."""
    payload.setdefault("valid_until", None)
    return PointStruct(
        id=str(uuid.UUID(int=n)),
        vector=[0.1 * n, 0.2, 0.3, 0.4],
        payload={"source_id": source, "title": f"Doc {source}", "chunk_id": f"c{n}", **payload},
    )


@pytest.fixture()
def shelf(kb: Kb) -> Kb:
    """Three more collections, each with three points: one of them superseded."""
    for name in (FOREIGN, LEVEL, EXTRA):
        vectors = VectorParams(size=4, distance=Distance.COSINE)
        kb.qdrant.create_collection(name, vectors_config=vectors)
        points = [_point(1, "a"), _point(2, "a", valid_until="2026-01-01"), _point(3, "b")]
        kb.qdrant.upsert(name, points=points)
    return kb


def _count(kb: Kb, name: str) -> int:
    return kb.qdrant.count(name).count


def _routes(name: str) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for route in router.routes:
        assert isinstance(route, APIRoute)
        if "{collection}" not in route.path:
            continue
        path = route.path.replace("{collection}", name)
        path = re.sub(r"\{[a-z_]+\}", str(uuid.UUID(int=1)), path)
        out.extend((method, path) for method in sorted(route.methods))
    return out


def _call(kb: Kb, method: str, path: str, key: dict[str, str] = KEY, **kw: Any) -> httpx.Response:
    return kb.client.request(method, path, headers=key, **kw)


def test_every_collection_route_is_walked() -> None:
    # Info, points, search, export, delete, rename and the snapshots: the walks see them all.
    assert len(_routes(FOREIGN)) == 14


@on_files
@pytest.mark.parametrize(("method", "path"), _routes(FOREIGN))
def test_a_foreign_collection_is_not_found(shelf: Kb, method: str, path: str) -> None:
    for key in (KEY, LEVELS_KEY):
        body = {"query": "x", "new_name": "kb_x", "mode": "superseded"}
        r = _call(shelf, method, path, key, json=body)
        assert r.status_code == 404, (method, path, r.status_code, r.text)
    assert shelf.qdrant.collection_exists(FOREIGN) and _count(shelf, FOREIGN) == 3


# What kb-api's key may do with a level's collection: read it. The rest stays a 404 to it too.
_LEVEL_READS = {
    ("GET", "/qdrant/collections/{collection}"),
    ("GET", "/qdrant/collections/{collection}/points"),
    ("GET", "/qdrant/collections/{collection}/points/{point_id}"),
    ("GET", "/qdrant/collections/{collection}/export"),
    ("POST", "/qdrant/collections/{collection}/search"),
}


def _template(method: str, path: str) -> tuple[str, str]:
    template = path.replace(LEVEL, "{collection}").replace(str(uuid.UUID(int=1)), "{point_id}")
    return method, template


@on_files
@pytest.mark.parametrize("prefix", ["kb_", "", "kbl_"])
@pytest.mark.parametrize(("method", "path"), _routes(LEVEL))
def test_a_level_is_not_found_but_by_kb_api_which_reads_it_alone(
    shelf: Kb, monkeypatch: pytest.MonkeyPatch, method: str, path: str, prefix: str
) -> None:
    monkeypatch.setenv("KB_QDRANT_COLLECTION_PREFIX", prefix)
    body = {"query": "x", "mode": "superseded", "new_name": "kb_x"}
    r = _call(shelf, method, path, KEY, json=body)
    assert r.status_code == 404, (method, path, r.status_code)
    assert LEVEL not in r.text or LEVEL in path
    if path.endswith("/search"):
        # The shelf's vectors are too short for a search: test_kb_api_vector_collections.py.
        return
    r = _call(shelf, method, path, LEVELS_KEY, json=body)
    if _template(method, path) in _LEVEL_READS:
        assert r.status_code == 200, (method, path, r.status_code, r.text)
    else:
        assert r.status_code == 404, (method, path, r.status_code)
    assert shelf.qdrant.collection_exists(LEVEL) and _count(shelf, LEVEL) == 3


@on_files
def test_kb_api_reads_a_level(shelf: Kb) -> None:
    base = f"/qdrant/collections/{LEVEL}"
    info = _call(shelf, "GET", base, LEVELS_KEY).json()
    assert info["points"] == 3
    points = _call(shelf, "GET", f"{base}/points", LEVELS_KEY).json()["points"]
    assert {p["source_id"] for p in points} == {"a", "b"}  # the current ones
    exported = _call(shelf, "GET", f"{base}/export", LEVELS_KEY)
    assert exported.status_code == 200 and json.loads(exported.text)["point_count"] == 3
    # A collection that is not there is none either.
    assert _call(shelf, "GET", "/qdrant/collections/kbl_none", LEVELS_KEY).status_code == 404


def _listed(kb: Kb, key: dict[str, str] = KEY) -> dict[str, Any]:
    r = _call(kb, "GET", "/qdrant/collections", key)
    assert r.status_code == 200, r.text
    listed: dict[str, Any] = r.json()
    return listed


@on_files
def test_the_list_shows_kbs_collections_alone(shelf: Kb, monkeypatch: pytest.MonkeyPatch) -> None:
    said = _listed(shelf)
    shown = {c["name"]: c for c in said["collections"]}
    assert set(shown) == {"main", "alpha", "beta", EXTRA}
    assert (shown["main"]["project"], shown[EXTRA]["project"]) == ("main", None)
    assert (shown[EXTRA]["points"], said["mode"], said["snapshots"]) == (3, "embedded", False)
    # kb-api sees the levels' too.
    assert {c["name"] for c in _listed(shelf, LEVELS_KEY)["collections"]} == {*shown, LEVEL}
    # An empty prefix shows every collection but the levels' (to all but kb-api).
    monkeypatch.setenv("KB_QDRANT_COLLECTION_PREFIX", "")
    assert {c["name"] for c in _listed(shelf)["collections"]} == {*shown, FOREIGN}
    assert {c["name"] for c in _listed(shelf, LEVELS_KEY)["collections"]} == {
        *shown, FOREIGN, LEVEL
    }


@on_files
def test_new_collections_need_the_prefix(shelf: Kb, monkeypatch: pytest.MonkeyPatch) -> None:
    def make(name: str) -> httpx.Response:
        return _call(shelf, "POST", "/qdrant/collections", json={"name": name, "vector_size": 4})

    r = make("pacod_other")
    assert r.status_code == 400 and "kb_" in r.json()["detail"]
    assert make("kb_new").status_code == 201
    assert shelf.qdrant.collection_exists("kb_new")
    assert make("kb_new").status_code == 409
    monkeypatch.setenv("KB_QDRANT_COLLECTION_PREFIX", "")
    for name in ("KBL_mine", LEVEL):
        assert make(name).status_code == 400
    assert not shelf.qdrant.collection_exists("KBL_mine")
    assert make("pacod_other").status_code == 201


@on_files
def test_a_collection(shelf: Kb) -> None:
    shelf.qdrant.update_collection_aliases(
        change_aliases_operations=[
            CreateAliasOperation(create_alias=CreateAlias(collection_name=EXTRA, alias_name="kx"))
        ]
    )
    said = _call(shelf, "GET", f"/qdrant/collections/{EXTRA}").json()
    assert said["name"] == EXTRA and said["points"] == 3
    assert (said["vector_size"], said["distance"], said["aliases"]) == (4, "Cosine", ["kx"])
    assert (said["project"], said["active"]) == (None, False)
    main = _call(shelf, "GET", "/qdrant/collections/main").json()
    assert (main["project"], main["active"]) == ("main", True)
    assert _call(shelf, "GET", "/qdrant/collections/kb_nothing").status_code == 404


@on_files
def test_browsing_points(shelf: Kb) -> None:
    base = f"/qdrant/collections/{EXTRA}/points"
    current = _call(shelf, "GET", base).json()
    assert [p["chunk_id"] for p in current["points"]] == ["c1", "c3"]
    assert current["next_offset"] == ""
    everything = _call(shelf, "GET", base, params={"active_only": "false"}).json()["points"]
    assert len(everything) == 3
    one = _call(shelf, "GET", base, params={"doc_title": "Doc a"}).json()["points"]
    assert [p["chunk_id"] for p in one] == ["c1"]
    page = _call(shelf, "GET", base, params={"active_only": "false", "page_size": "all"}).json()
    assert len(page["points"]) == 3
    assert _call(shelf, "GET", base, params={"page_size": "7"}).status_code == 422


@on_files
def test_paging_points(shelf: Kb) -> None:
    shelf.qdrant.upsert(EXTRA, points=[_point(n, "c") for n in range(10, 70)])
    base = f"/qdrant/collections/{EXTRA}/points"
    first = _call(shelf, "GET", base).json()
    assert len(first["points"]) == 50 and first["next_offset"]
    rest = _call(shelf, "GET", base, params={"offset": first["next_offset"]}).json()
    assert len(rest["points"]) == 12 and rest["next_offset"] == ""


@on_files
def test_a_point_and_its_deletion(shelf: Kb) -> None:
    one = f"/qdrant/collections/{EXTRA}/points/{uuid.UUID(int=1)}"
    said = _call(shelf, "GET", one).json()
    assert (said["id"], said["payload"]["chunk_id"]) == (str(uuid.UUID(int=1)), "c1")
    for missing in (uuid.UUID(int=99), "x", "1;2"):
        r = _call(shelf, "GET", f"/qdrant/collections/{EXTRA}/points/{missing}")
        assert r.status_code == 404, missing
    assert _call(shelf, "DELETE", one).status_code == 200
    assert _count(shelf, EXTRA) == 2


@on_files
def test_deleting_a_documents_points_or_the_superseded(shelf: Kb) -> None:
    path = f"/qdrant/collections/{EXTRA}/points/delete"
    assert _call(shelf, "POST", path, json={"mode": "doc_id"}).status_code == 422
    assert _call(shelf, "POST", path, json={"mode": "everything"}).status_code == 422
    assert _call(shelf, "POST", path, json={"mode": "superseded"}).status_code == 200
    assert _count(shelf, EXTRA) == 2
    assert _call(shelf, "POST", path, json={"mode": "doc_id", "doc_id": "a"}).status_code == 200
    left = shelf.qdrant.scroll(EXTRA, with_payload=True)[0]
    assert [p.payload["source_id"] for p in left if p.payload] == ["b"]


@on_files
def test_exporting_points(shelf: Kb) -> None:
    path = f"/qdrant/collections/{EXTRA}/export"
    everything = _call(shelf, "GET", path)
    assert everything.status_code == 200
    said = everything.json()
    assert (said["collection"], said["point_count"], said["doc_id"]) == (EXTRA, 3, None)
    assert "_all_" in everything.headers["content-disposition"]
    picked = _call(shelf, "GET", path, params={"point_ids": [str(uuid.UUID(int=3))]}).json()
    assert [p["chunk_id"] for p in picked["points"]] == ["c3"]
    by_doc = _call(shelf, "GET", path, params={"doc_id": "a"}).json()
    assert sorted(p["chunk_id"] for p in by_doc["points"]) == ["c1", "c2"]
    # A Cyrillic title: an ASCII name, and the real one as RFC 5987 says.
    shelf.qdrant.upsert(EXTRA, points=[_point(4, "c", title="Договор")])
    r = _call(shelf, "GET", path, params={"doc_title": "Договор"})
    assert r.json()["point_count"] == 1
    disposition = r.headers["content-disposition"]
    assert disposition.isascii() and "filename*=UTF-8''qdrant_kb_extra_%D0%B4" in disposition
    empty = _call(shelf, "GET", path, params={"doc_id": "nobody"}).json()
    assert (empty["points"], empty["point_count"]) == ([], 0)


@on_files
def test_searching_kbs_collections_alone(shelf: Kb) -> None:
    shelf.result(shelf.upload("# Birds\n\nThe nightingale sings at night.\n"))
    path = "/qdrant/collections/main/search"
    found = _call(shelf, "POST", path, json={"query": "nightingale", "top_k": 3}).json()
    assert found["results"] and "nightingale" in found["results"][0]["text"]
    assert "<untrusted" not in json.dumps(found)  # for a person to read
    r = _call(shelf, "POST", f"/qdrant/collections/{FOREIGN}/search", json={"query": "x"})
    assert r.status_code == 404


@on_files
def test_renaming_a_collection(shelf: Kb) -> None:
    shelf.qdrant.update_collection_aliases(
        change_aliases_operations=[
            CreateAliasOperation(create_alias=CreateAlias(collection_name=EXTRA, alias_name="kx"))
        ]
    )
    path = f"/qdrant/collections/{EXTRA}/rename"
    for name, status in (("pacod_x", 400), ("kbl_x", 400), ("main", 400), ("kb_extra", 409)):
        assert _call(shelf, "POST", path, json={"new_name": name}).status_code == status, name
    r = _call(shelf, "POST", path, json={"new_name": "kb_renamed"})
    assert r.json() == {"name": "kb_renamed", "was": EXTRA}
    assert not shelf.qdrant.collection_exists(EXTRA) and _count(shelf, "kb_renamed") == 3
    aliases = shelf.qdrant.get_collection_aliases("kb_renamed").aliases
    assert [a.alias_name for a in aliases] == ["kx"]


@on_files
def test_a_projects_collection_goes_with_its_project(shelf: Kb) -> None:
    r = _call(shelf, "DELETE", "/qdrant/collections/main")
    assert r.status_code == 409 and "project main" in r.json()["detail"]
    rename = {"new_name": "kb_alpha"}
    assert _call(shelf, "POST", "/qdrant/collections/alpha/rename", json=rename).status_code == 409
    assert shelf.qdrant.collection_exists("main") and shelf.qdrant.collection_exists("alpha")
    assert _call(shelf, "DELETE", f"/qdrant/collections/{EXTRA}").json() == {"deleted": EXTRA}
    assert not shelf.qdrant.collection_exists(EXTRA)


# ---- snapshots ---------------------------------------------------------------------------------


@on_files
def test_snapshots_need_a_server(shelf: Kb) -> None:
    for method, path in _routes(EXTRA):
        if "/snapshots" in path:
            r = _call(shelf, method, path, files={"file": ("s.snapshot", b"x")})
            assert r.status_code == 409, (method, path, r.status_code)


class FakeQdrant:
    """Qdrant's HTTP API, as far as snapshots go."""

    def __init__(self) -> None:
        self.asked: list[tuple[str, str]] = []
        self.keys: set[str] = set()
        self.uploaded = b""
        self.data = bytes(range(256)) * 1024  # 256 KiB
        self.down = False
        self.slow = False

    def handle(self, request: httpx.Request) -> httpx.Response:
        if self.down:
            raise httpx.ConnectError("down", request=request)
        if self.slow and request.url.path.endswith("/upload"):
            raise httpx.WriteTimeout("slow to take the file", request=request)
        if self.slow:
            raise httpx.ReadTimeout("slow", request=request)
        self.asked.append((request.method, request.url.path))
        self.keys.add(request.headers.get("api-key", ""))
        snapshots = f"/collections/{EXTRA}/snapshots"
        path, method = request.url.path, request.method
        if (method, path) == ("GET", snapshots):
            found = [{"name": "s1.snapshot", "size": 3, "creation_time": "2026-12-16T10:00:00"}]
            return httpx.Response(200, json={"result": found, "status": "ok"})
        if (method, path) == ("POST", snapshots):
            return httpx.Response(200, json={"result": {"name": "s2.snapshot", "size": 9}})
        if (method, path) == ("DELETE", f"{snapshots}/s1.snapshot"):
            return httpx.Response(200, json={"result": True})
        if (method, path) == ("GET", f"{snapshots}/s1.snapshot"):
            return httpx.Response(200, content=self.data)
        if (method, path) == ("POST", f"{snapshots}/upload"):
            self.uploaded = request.read()
            return httpx.Response(200, json={"result": True})
        if (method, path) == ("DELETE", f"{snapshots}/broken.snapshot"):
            return httpx.Response(500, json={"status": {"error": "disk full"}})
        return httpx.Response(404, json={"status": {"error": "Not found"}})


@pytest.fixture()
def server(shelf: Kb, monkeypatch: pytest.MonkeyPatch) -> FakeQdrant:
    config = dataclasses.replace(
        api.app.state.config, qdrant_mode="server", qdrant_url=QDRANT, qdrant_api_key="qk"
    )
    fake = FakeQdrant()
    monkeypatch.setattr(api.app.state, "config", config)
    monkeypatch.setattr(api.app.state, "qdrant_transport", httpx.MockTransport(fake.handle), False)
    return fake


@on_files
def test_snapshots_on_a_server(shelf: Kb, server: FakeQdrant) -> None:
    base = f"/qdrant/collections/{EXTRA}/snapshots"
    assert _listed(shelf)["snapshots"] is True
    (listed,) = _call(shelf, "GET", base).json()["snapshots"]
    assert listed == {"name": "s1.snapshot", "size": 3, "created_at": "2026-12-16T10:00:00"}
    made = _call(shelf, "POST", base)
    assert (made.status_code, made.json()["name"]) == (201, "s2.snapshot")
    assert _call(shelf, "DELETE", f"{base}/s1.snapshot").json() == {"deleted": "s1.snapshot"}
    got = _call(shelf, "GET", f"{base}/s1.snapshot")
    assert got.status_code == 200 and got.content == server.data
    assert 'filename="s1.snapshot"' in got.headers["content-disposition"]
    sent = bytes(range(256)) * 512
    r = _call(shelf, "POST", f"{base}/restore", files={"file": ("old.snapshot", sent)})
    assert r.json() == {"restored": EXTRA}
    assert sent in server.uploaded and b'name="snapshot"' in server.uploaded
    assert server.keys == {"qk"}


@on_files
def test_what_qdrant_refuses(shelf: Kb, server: FakeQdrant) -> None:
    base = f"/qdrant/collections/{EXTRA}/snapshots"
    assert _call(shelf, "GET", f"{base}/gone.snapshot").status_code == 404
    assert _call(shelf, "DELETE", f"{base}/gone.snapshot").status_code == 404
    r = _call(shelf, "DELETE", f"{base}/broken.snapshot")
    assert r.status_code == 502 and "disk full" in r.json()["detail"]
    asked = len(server.asked)
    for name in ("a..b", ".hidden", "x;y", "%2E%2E"):
        assert _call(shelf, "GET", f"{base}/{name}").status_code == 404, name
    assert len(server.asked) == asked  # never sent on
    server.down = True
    assert _call(shelf, "GET", base).status_code == 503
    assert _call(shelf, "GET", f"{base}/s1.snapshot").status_code == 503


@on_files
def test_qdrant_slower_than_its_wait(shelf: Kb, server: FakeQdrant) -> None:
    """Past the 300 s it is given, Qdrant may still be making, deleting or restoring: 504, never
    "cannot be reached"."""
    base = f"/qdrant/collections/{EXTRA}/snapshots"
    server.slow = True
    for method, path, kwargs in (
        ("GET", base, {}),
        ("POST", base, {}),
        ("DELETE", f"{base}/s1.snapshot", {}),
        ("POST", f"{base}/restore", {"files": {"file": ("old.snapshot", b"x")}}),
    ):
        r = _call(shelf, method, path, **kwargs)
        assert r.status_code == 504, (method, path)
        assert r.json()["detail"] == "Qdrant did not answer within 300 s."
