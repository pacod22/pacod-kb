"""Each space's Qdrant collection is named after it (kb_api/spaces.py collection_name): kind,
organisation, workspace or person, and the start of its project's id. A new space's project is
made with it; a space made before has its collection moved to it by kb-api's worker, once after
it starts."""

from __future__ import annotations

import pytest

from kb_api.db import Space
from kb_api.spaces import COLLECTION_MAX, collection_name
from pipeline.projects import _slug
from tests.levels_support import Levels, Person
from tests.pipeline_support import LEVELS_KEY

filesystem_only = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


@pytest.mark.parametrize(
    ("kind", "parts", "named"),
    [
        ("organisation", ["acme"], "kbl_org_acme_440c03"),
        ("workspace", ["acme", "Sales"], "kbl_ws_acme_sales_440c03"),
        ("private", ["acme", "jane.doe"], "kbl_private_acme_jane-doe_440c03"),
        ("private", ["acme", ""], "kbl_private_acme_440c03"),
        ("workspace", ["acme", "Équipe R&D — Nord"], "kbl_ws_acme_equipe-r-d-nord_440c03"),
        ("workspace", ["", "!!!"], "kbl_ws_440c03"),
    ],
)
def test_the_name(kind: str, parts: list[str], named: str) -> None:
    assert collection_name(kind, "kbl_440c0353e1080eb766d4", parts) == named
    assert _slug(named) == named  # what the pipeline keeps of a name is the name


def test_a_long_name_is_cut_to_fit() -> None:
    named = collection_name("workspace", "kbl_0891a7ec22", ["x" * 40, "Research " * 10])
    assert len(named) == COLLECTION_MAX and _slug(named) == named
    assert named.startswith("kbl_ws_xxx") and named.endswith("_0891a7")
    assert "-_" not in named and "__" not in named


def _collections(levels: Levels) -> dict[str, str]:
    projects = levels.kb.client.get("/projects", headers=LEVELS_KEY).json()["projects"]
    return {str(p["slug"]): str(p["collection_name"]) for p in projects}


def _space(levels: Levels, space_id: str) -> Space:
    (space,) = [x for x in levels.rows() if x.id == space_id]
    return space


@filesystem_only
def test_a_new_space_has_its_collection_named_after_it(levels: Levels) -> None:
    acme = levels.add_organisation()
    curator = levels.person("curator", "kb.org_curator", *levels.at())
    sales = levels.workspace(curator, acme)
    mine = curator.private()
    for space in (acme, sales, mine):
        curator.has(space, "The zebra grazes.")
    held = _collections(levels)
    for space_id, named in (
        (acme, "kbl_org_acme_"),
        (sales, "kbl_ws_acme_sales_"),
        (mine, "kbl_private_acme_curator_"),
    ):
        space = _space(levels, space_id)
        assert space.collection.startswith(named), space.collection
        assert space.collection.endswith(space.project.removeprefix("kbl_")[:6])
        assert held[space.project] == space.collection
        assert levels.kb.qdrant.count(space.collection, exact=True).count > 0
        assert not levels.kb.qdrant.collection_exists(space.project)
    assert "zebra" in curator.found("zebra")


@filesystem_only
def test_a_space_made_before_has_its_collection_moved(levels: Levels) -> None:
    acme = levels.add_organisation()
    curator: Person = levels.person("curator", "kb.org_curator", *levels.at())
    sales = levels.workspace(curator, acme)
    curator.has(sales, "The okapi hides.")
    space = _space(levels, sales)
    named, project = space.collection, space.project
    # As it was before collections were named: the project's own name, none kept here.
    back = levels.kb.client.post(
        f"/projects/{project}/collection", json={"collection_name": project}, headers=LEVELS_KEY
    )
    assert back.status_code == 200, back.text
    levels.set(Space, sales, collection="")
    held = levels.kb.qdrant.count(project, exact=True).count
    worker = levels.service.worker
    worker._collections_named = False
    levels.round()
    assert worker._collections_named
    assert _space(levels, sales).collection == named
    assert _collections(levels)[project] == named
    assert levels.kb.qdrant.count(named, exact=True).count == held
    assert not levels.kb.qdrant.collection_exists(project)
    assert "okapi" in curator.found("okapi")
    # Once: the next rounds ask the pipeline nothing.
    levels.round()
    assert _collections(levels)[project] == named
