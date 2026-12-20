"""Organisations and workspaces in kb-api, and what pacod-id is told of them."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api.db import Audit, Document, Space
from tests.levels_support import ORG, Levels, Person

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

SCOPE = f"organisation:{ORG}"


@pytest.fixture()
def root(levels: Levels) -> Person:
    return levels.person("root", "id.admin")


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


def _code(r: Any) -> tuple[int, str]:
    return r.status_code, r.json()["error"]["code"]


# ---- organisations ---------------------------------------------------------------------------


def test_another_products_organisation_keeps_its_name(levels: Levels, root: Person) -> None:
    levels.fake.organisation(ORG, "Acme AG", slug="acme-ag", products=("gw",))
    assert root.get("/v1/organisations").json()["organisations"] == [
        {"id": ORG, "name": "Acme AG", "slug": "acme-ag"}
    ]
    # Whatever name is sent along with its id.
    body = {"id": ORG, "name": "Mine", "slug": "mine"}
    shown = root.ok("POST", "/v1/organisations", json=body)
    assert (shown["name"], shown["ready"]) == ("Acme AG", True)
    scope = levels.fake.scopes[SCOPE]
    assert (scope["display_name"], scope["slug"]) == ("Acme AG", "acme-ag")
    assert set(scope["products"]) == {"gw", "kb"}
    # It is no longer on offer, and cannot be added twice.
    assert root.get("/v1/organisations").json()["organisations"] == []
    assert _code(root.post("/v1/organisations", {"id": ORG})) == (409, "organisation_exists")


def test_a_new_organisation(levels: Levels, root: Person) -> None:
    body = {"name": "  Newly   Made ", "slug": "newly-made"}
    shown = root.ok("POST", "/v1/organisations", json=body)
    assert (shown["name"], shown["ready"]) == ("Newly Made", True)
    scope = levels.fake.scopes[f"organisation:{shown['organisation_id']}"]
    assert (scope["display_name"], scope["slug"]) == ("Newly Made", "newly-made")
    assert scope["products"] == ["kb"]


@pytest.mark.parametrize(
    ("body", "refusal"),
    [
        ({"name": "Other", "slug": "acme"}, (409, "slug_taken")),
        ({"name": "Other", "slug": "Not OK"}, (422, "bad_id")),
        ({"name": "Other", "slug": ""}, (422, "bad_id")),
        ({"name": "", "slug": "other"}, (422, "bad_name")),
        ({"name": "a\x00b", "slug": "other"}, (422, "bad_name")),
        ({"name": "x" * 81, "slug": "other"}, (422, "bad_name")),
        ({"id": "org_unheard"}, (404, "not_found")),
        ({"id": "org_system"}, (404, "not_found")),
        ({"id": "org_disabled"}, (404, "not_found")),
    ],
)
def test_a_refused_organisation_leaves_nothing_behind(
    levels: Levels, root: Person, body: dict[str, str], refusal: tuple[int, str]
) -> None:
    levels.fake.organisation("org_gw", "Acme", slug="acme", products=("gw",))
    levels.fake.organisation("org_system", "Platform", slug="platform", system=True)
    levels.fake.organisation("org_disabled", "Gone", slug="gone", status="disabled")
    before = dict(levels.fake.scopes)
    assert _code(root.post("/v1/organisations", body)) == refusal
    assert levels.rows() == [] and levels.fake.scopes == before
    offered = [o["id"] for o in root.get("/v1/organisations").json()["organisations"]]
    assert offered == ["org_gw"]


def test_pacod_id_is_told_once_it_answers_again(levels: Levels, root: Person) -> None:
    root.tree()  # pacod-id's keys are known from here on
    levels.fake.unreachable = True
    assert root.get("/v1/organisations").status_code == 503
    assert root.post("/v1/organisations", {"id": ORG}).status_code == 503
    shown = root.ok("POST", "/v1/organisations", json={"name": "New", "slug": "new"})
    assert not shown["ready"]
    assert levels.round() is True
    levels.fake.unreachable = False
    levels.settle()
    (mine,) = root.tree()["organisations"]
    assert mine["ready"] is True
    assert f"organisation:{shown['organisation_id']}" in levels.fake.scopes


def test_an_organisation_renamed_elsewhere(levels: Levels, acme: str, curator: Person) -> None:
    levels.fake.organisation(ORG, "Acme International", slug="acme", products=("gw", "kb"))
    levels.heard(levels.fake._event(kind="scope.upserted", **levels.fake.scopes[SCOPE]))
    levels.settle()
    assert curator.tree()["organisations"][0]["name"] == "Acme International"


def test_renaming_an_organisation(
    levels: Levels, acme: str, root: Person, curator: Person
) -> None:
    root.ok("PATCH", f"/v1/spaces/{acme}", json={"name": "Acme Ltd"})
    scope = levels.fake.scopes[SCOPE]
    assert (scope["display_name"], scope["slug"]) == ("Acme Ltd", "acme")
    # And its curator cannot: other products show the name too.
    assert _code(curator.call("PATCH", f"/v1/spaces/{acme}", json={"name": "No"})) == (
        403, "not_allowed",
    )


def test_a_new_name_is_not_lost_to_the_old_one(
    levels: Levels, acme: str, root: Person, curator: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    # pacod-id still has the old name when kb-api next reads the organisations' names.
    levels.fake.unreachable = True
    root.ok("PATCH", f"/v1/spaces/{acme}", json={"name": "Acme Ltd"})
    levels.fake.unreachable = False
    worker = levels.service.worker
    worker._names_at = None
    levels.settle()
    assert levels.fake.scopes[SCOPE]["display_name"] == "Acme Ltd"
    assert root.tree()["organisations"][0]["name"] == "Acme Ltd"

    # It is renamed again while pacod-id is being told.
    put = worker.registry.put

    async def _slowly(space: Space) -> None:
        await put(space)
        monkeypatch.undo()
        await levels.service.db.run(lambda s: setattr(s.get_one(Space, acme), "name", "Last"))

    monkeypatch.setattr(worker.registry, "put", _slowly)
    levels.set(Space, acme, name="Acme AG", in_step=False)
    levels.settle()
    assert levels.fake.scopes[SCOPE]["display_name"] == "Last"


def test_only_an_empty_organisation_is_removed(
    levels: Levels, acme: str, root: Person, curator: Person
) -> None:
    path = f"/v1/spaces/{acme}"
    sales = levels.workspace(curator, acme)
    assert _code(root.call("DELETE", path)) == (409, "not_empty")
    curator.ok("DELETE", f"/v1/spaces/{sales}")
    assert _code(root.call("DELETE", path)) == (409, "not_empty")  # until it is gone
    levels.settle()
    shared = curator.has(acme, "Something of everyone's.")
    assert _code(root.call("DELETE", path)) == (409, "not_empty")
    curator.ok("DELETE", f"/v1/documents/{shared}")
    levels.settle()
    own = curator.has(curator.private(), "Something of my own.")
    assert _code(root.call("DELETE", path)) == (409, "not_empty")
    curator.ok("DELETE", f"/v1/documents/{own}")
    levels.settle()

    root.ok("DELETE", path)
    assert root.tree()["organisations"] == []
    levels.settle()
    assert levels.level_spaces() == []
    # The gateway's organisation stays; kb no longer claims it, and kb's roles there are gone.
    assert levels.fake.scopes[SCOPE]["products"] == ["gw"]
    assert not [b for b in levels.fake.bindings if SCOPE in b["path"]]
    # It can come back.
    root.ok("POST", "/v1/organisations", json={"id": ORG})


# ---- workspaces ------------------------------------------------------------------------------


def test_a_workspace_is_a_scope_in_its_organisation(
    levels: Levels, acme: str, curator: Person
) -> None:
    sales = levels.workspace(curator, acme, " Sales ")
    scope = levels.fake.scopes[f"kb.workspace:{sales}"]
    assert (scope["parent"], scope["display_name"]) == (SCOPE, "Sales")
    assert curator.get(f"/v1/spaces/{sales}").json()["ready"] is True
    editor = levels.person("editor", "kb.ws_editor", *levels.at(workspace=sales))
    assert editor.has(sales, "Written by someone with a role here.")


def test_a_workspace_waits_for_kbs_rules_at_pacod_id(
    levels: Levels, acme: str, curator: Person
) -> None:
    levels.fake.catalog = None  # kb-ui has not pushed them yet
    sales = levels.workspace(curator, acme)
    assert curator.get(f"/v1/spaces/{sales}").json()["ready"] is False
    assert levels.round() is True
    levels.fake.catalog = {"product": "kb"}
    levels.settle()
    assert curator.get(f"/v1/spaces/{sales}").json()["ready"] is True


def test_organisations_are_registered_before_their_workspaces(
    levels: Levels, acme: str, curator: Person
) -> None:
    sales = levels.workspace(curator, acme)
    for name in (sales, acme):
        levels.set(Space, name, in_step=False)
    levels.fake.scopes.clear()
    levels.round()  # one is enough
    assert set(levels.fake.scopes) == {SCOPE, f"kb.workspace:{sales}"}


def test_a_workspaces_name(levels: Levels, acme: str, curator: Person) -> None:
    sales = levels.workspace(curator, acme)
    path = f"/v1/spaces/{acme}/workspaces"
    assert _code(curator.post(path, {"name": "sales "})) == (409, "name_taken")
    legal = levels.workspace(curator, acme, "Legal")
    rename = f"/v1/spaces/{legal}"
    assert _code(curator.call("PATCH", rename, json={"name": "SALES"})) == (409, "name_taken")
    assert _code(curator.call("PATCH", rename, json={"name": "  "})) == (422, "bad_name")
    curator.ok("PATCH", rename, json={"name": "legal"})  # its own name, differently written
    curator.ok("PATCH", rename, json={"name": "Law"})
    assert levels.fake.scopes[f"kb.workspace:{legal}"]["display_name"] == "Law"
    # The same name in another organisation is another matter.
    bolt = levels.add_organisation("Bolt", "org_bolt")
    other = levels.person("other", "kb.org_curator", *levels.at("org_bolt"))
    assert levels.workspace(other, bolt, "Sales") != sales


def test_a_rename_pacod_id_missed_is_told_later(
    levels: Levels, acme: str, curator: Person
) -> None:
    sales = levels.workspace(curator, acme)
    levels.fake.unreachable = True
    shown = curator.ok("PATCH", f"/v1/spaces/{sales}", json={"name": "Selling"})
    assert (shown["name"], shown["ready"]) == ("Selling", False)
    levels.fake.unreachable = False
    levels.settle()
    assert levels.fake.scopes[f"kb.workspace:{sales}"]["display_name"] == "Selling"


def test_removing_a_workspace_removes_everything_in_it(
    levels: Levels, acme: str, curator: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    sales = levels.workspace(curator, acme)
    viewer = levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))
    curator.has(sales, "The nightingale sings.")
    (space,) = [x for x in levels.rows() if x.id == sales]
    with levels.kb.as_kb_api():
        assert "nightingale" in levels.kb.found(space.project)

    curator.ok("DELETE", f"/v1/spaces/{sales}")
    # Gone at once for everyone, wherever the erasing has got to.
    assert curator.get(f"/v1/spaces/{sales}").status_code == 404
    assert "nightingale" not in curator.found() + viewer.found()
    # The pipeline is down, then pacod-id.
    pipeline = levels.service.pipeline
    with monkeypatch.context() as m:
        m.setattr(pipeline, "erase_project", _down)
        assert levels.round() is True
    levels.fake.unreachable = True
    assert levels.round() is True
    assert [x for x in levels.rows() if x.id == sales]
    levels.fake.unreachable = False
    levels.settle()

    assert not [x for x in levels.rows() if x.id == sales]
    assert levels.rows(Document) == []
    assert f"kb.workspace:{sales}" not in levels.fake.scopes
    with levels.kb.as_kb_api():
        assert levels.kb.get("/documents", project=space.project).status_code == 404
    levels.heard(levels.fake.seq)
    assert viewer.tree()["organisations"] == []  # it was their only role
    log = [(a.actor, a.action) for a in levels.rows(Audit) if a.space_id == sales]
    assert log == [
        (curator.sub, "workspace.added"),
        (curator.sub, "document.added"),
        (curator.sub, "workspace.removed"),
        ("system", "space.erased"),
    ]


async def _down(*_: Any, **__: Any) -> Any:
    from kb_api.errors import unavailable

    raise unavailable("The document store")
