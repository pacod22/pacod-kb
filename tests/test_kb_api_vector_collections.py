"""kb's administrators read the spaces' Qdrant collections through kb-api (kb_api/
vector_collections.py): listed with their spaces, browsed, a point, searched, exported; read
only, a look into a private space's recorded; nobody else, and no other key at the pipeline."""

from __future__ import annotations

import json

import pytest

from kb_api.db import Audit, Space
from tests.levels_support import Levels, Person
from tests.pipeline_support import KEY

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


class Spaces:
    def __init__(self, levels: Levels) -> None:
        self.levels = levels
        self.acme = levels.add_organisation()
        self.curator = levels.person("curator", "kb.org_curator", *levels.at())
        self.sales = levels.workspace(self.curator, self.acme)
        self.member: Person = levels.person("member", "kb.org_member", *levels.at())
        self.mine = self.member.private()
        self.curator.has(self.sales, "The zebra grazes by the river.")
        self.member.has(self.mine, "The okapi hides in the forest.")
        self.admin = levels.person("admin", "kb.admin")
        rows = {x.id: x for x in levels.rows(Space)}
        self.collection = {"sales": rows[self.sales].collection, "mine": rows[self.mine].collection}


@pytest.fixture()
def spaces(levels: Levels) -> Spaces:
    return Spaces(levels)


def _looks(levels: Levels) -> list[Audit]:
    return [a for a in levels.rows(Audit) if a.action == "vectors.read"]


def test_an_admin_lists_the_spaces_collections(spaces: Spaces) -> None:
    listed = spaces.admin.ok("GET", "/v1/collections")["collections"]
    by_name = {c["name"]: c for c in listed}
    sales, mine = by_name[spaces.collection["sales"]], by_name[spaces.collection["mine"]]
    assert sales["points"] > 0 and sales["space"]["kind"] == "workspace"
    assert sales["space"]["name"] == "Sales" and sales["space"]["organisation"] == "Acme"
    assert mine["space"]["kind"] == "private" and mine["space"]["owner"] == "Member"
    assert all(c["name"].startswith("kbl_") for c in listed)  # kb's own are the pipeline's
    assert _looks(spaces.levels) == []  # a list is no look


def test_an_admin_reads_a_private_spaces_collection_and_it_is_recorded(spaces: Spaces) -> None:
    admin, name = spaces.admin, spaces.collection["mine"]
    base = f"/v1/collections/{name}"
    info = admin.ok("GET", base)
    assert info["points"] > 0 and info["space"]["id"] == spaces.mine
    points = admin.ok("GET", f"{base}/points", params={"page_size": "all"})["points"]
    assert points
    one = admin.ok("GET", f"{base}/points/{points[0]['id']}")
    assert "okapi" in json.dumps(one["payload"])
    found = admin.ok("POST", f"{base}/search", json={"query": "okapi", "top_k": 5})
    assert any("okapi" in r["text"] for r in found["results"])
    exported = admin.call("GET", f"{base}/export")
    assert exported.status_code == 200 and "okapi" in exported.text
    assert "attachment" in exported.headers["content-disposition"]
    looks = _looks(spaces.levels)
    assert len(looks) == 5
    assert {(a.actor, a.space_id, a.subject) for a in looks} == {(admin.sub, spaces.mine, name)}
    # A workspace's is read alike, and not recorded.
    admin.ok("GET", f"/v1/collections/{spaces.collection['sales']}/points")
    assert len(_looks(spaces.levels)) == 5


def test_nobody_else_and_nothing_else(spaces: Spaces) -> None:
    name = spaces.collection["mine"]
    for person in (spaces.member, spaces.curator):  # its owner too: Documents is theirs
        assert person.call("GET", "/v1/collections").status_code == 403
        assert person.call("GET", f"/v1/collections/{name}/points").status_code == 403
    # Only the spaces' collections: kb's own, or none at all, are no space's.
    for other in ("kb_chunks", "main", "kbl_none"):
        assert spaces.admin.call("GET", f"/v1/collections/{other}").status_code == 404
    # At the pipeline, the ordinary key still finds no level's collection.
    pipeline = spaces.levels.kb.client
    assert pipeline.get(f"/qdrant/collections/{name}", headers=KEY).status_code == 404
    listed = pipeline.get("/qdrant/collections", headers=KEY).json()["collections"]
    assert not [c for c in listed if c["name"].startswith("kbl_")]
    assert _looks(spaces.levels) == []


def test_nothing_is_changed_through_kb_api(spaces: Spaces) -> None:
    from fastapi.routing import iter_route_contexts

    from kb_api.app import app

    paths = {
        (m, r.path)
        for r in iter_route_contexts(app.routes)
        if r.path.startswith("/v1/collections")
        for m in (r.methods or [])
    }
    assert {m for m, _ in paths} == {"GET", "POST"}
    assert {p for m, p in paths if m == "POST"} == {"/v1/collections/{collection}/search"}
