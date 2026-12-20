"""Each space's policy (pacod-main proposals/pacod-kb.md, phase 5): a replaced document's history
kept, Advanced mode, the shared projects' reading options. Each kind starts with its own; its
curators change it (a shared space's: kb's administrators)."""

from __future__ import annotations

import pytest

from tests.levels_support import Levels, Person
from tests.test_kb_api_shared import _docs, _manifests, _space, _upload
from tests.test_kb_api_shared import shared as shared  # noqa: F401 - the fixture

LEVELS = {"keep_history": False, "advanced": True, "reading_options": False}
SHARED = {"keep_history": True, "advanced": False, "reading_options": True}


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _policy(person: Person, space: str) -> dict[str, bool]:
    shown: dict[str, bool] = person.ok("GET", f"/v1/spaces/{space}")["policy"]
    return shown


def _set(person: Person, space: str, **changes: bool) -> int:
    return person.call("PATCH", f"/v1/spaces/{space}/policy", json=changes).status_code


def test_each_kind_starts_with_its_own_and_its_curators_change_it(
    levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    writer = levels.person("writer", "kb.ws_editor", *levels.at(workspace=sales))
    assert _policy(curator, sales) == _policy(curator, acme) == LEVELS
    assert _set(writer, sales, keep_history=True) == 403
    assert _set(curator, sales, keep_history=True, reading_options=True) == 200
    assert _policy(writer, sales) == {**LEVELS, "keep_history": True, "reading_options": True}
    assert _set(curator, sales, advanced=False) == 200
    assert _policy(curator, sales)["advanced"] is False
    # Nothing it does not know.
    assert _set(curator, sales, everything=True) == 422
    # A private space has no curator: it keeps its kind's.
    own = next(
        x["private"]["id"] for x in writer.ok("GET", "/v1/spaces")["organisations"] if x["private"]
    )
    assert _set(writer, own, keep_history=True) == 403
    assert _policy(writer, own) == LEVELS


def test_a_shared_spaces_is_kb_administrators(shared: Levels) -> None:  # noqa: F811
    admin, editor = shared.person("admin", "kb.admin"), shared.person("editor", "kb.editor")
    space = _space(shared, "alpha").id
    assert _policy(editor, space) == SHARED
    assert _set(editor, space, advanced=True) == 403
    assert _set(admin, space, advanced=True) == 200
    # Advanced now: its editors have documents read for entries.
    doc = editor.add(space, "Words.", name="a.md", mode="advanced")
    assert doc.status_code == 202, doc.text
    shared.settle()
    shown = editor.ok("GET", f"/v1/documents/{doc.json()['id']}")
    assert shown["mode"] == "advanced" and shown["may_read_for_entries"] is True


def test_advanced_mode_is_the_policys(levels: Levels, curator: Person, sales: str) -> None:
    first = curator.has(sales, "Words.", "a.md")
    assert _set(curator, sales, advanced=False) == 200
    refused = curator.add(sales, "Words.", name="b.md", mode="advanced")
    assert refused.status_code == 422, refused.text
    assert curator.post(f"/v1/documents/{first}/extract", {}).status_code == 422
    assert curator.ok("GET", f"/v1/documents/{first}")["may_read_for_entries"] is False
    assert curator.add(sales, "Words.", name="b.md").status_code == 202


def test_a_space_that_keeps_history_keeps_a_replaced_documents(
    levels: Levels, curator: Person, sales: str
) -> None:
    doc = curator.has(sales, "The nightingale sings.", "birds.md")
    assert _set(curator, sales, keep_history=True) == 200
    r = curator.add(sales, "The lark sings.", "birds.md", replace="true")
    assert r.status_code == 202, r.text
    levels.settle()
    assert curator.ok("GET", f"/v1/documents/{doc}")["text"].count("lark") == 1
    project = next(x.project for x in levels.rows() if x.id == sales)
    with levels.kb.as_kb_api():
        listed = levels.kb.get("/documents", project=project).json()["documents"]
    assert len(listed) == 2
    old = [m for m in listed if m.get("valid_until")]
    assert len(old) == 1 and "nightingale" not in str(old[0].get("title"))
    # Without: replaced in place, the earlier version kept as it was.
    assert _set(curator, sales, keep_history=False) == 200
    assert curator.add(sales, "The owl.", "birds.md", replace="true").status_code == 202
    levels.settle()
    with levels.kb.as_kb_api():
        again = levels.kb.get("/documents", project=project).json()["documents"]
    assert len(again) == 2
    assert "owl" in curator.ok("GET", f"/v1/documents/{doc}")["text"]


def test_reading_options_are_the_policys_and_skipping_the_scan_kbs_editors(
    levels: Levels, curator: Person, sales: str
) -> None:
    refused = curator.add(sales, "Words.", name="a.md", doc_type="regulation")
    assert refused.status_code == 422, refused.text
    assert _set(curator, sales, reading_options=True) == 200
    added = curator.add(sales, "Words.", name="a.md", doc_type="regulation")
    assert added.status_code == 202, added.text
    levels.settle()
    project = next(x.project for x in levels.rows() if x.id == sales)
    with levels.kb.as_kb_api():
        (found,) = levels.kb.get("/documents", project=project).json()["documents"]
    assert found["doc_type"] == "regulation"
    # The security scan is skipped by kb's editors alone, who could in the shared projects.
    trusted = curator.add(sales, "Words.", name="b.md", trusted="true")
    assert trusted.status_code == 403, trusted.text
    levels.give(curator.sub, "kb.editor")
    assert curator.add(sales, "Words.", name="b.md", trusted="true").status_code == 202


def test_a_document_taken_in_from_the_project_keeps_its_history_whatever_the_policy(
    shared: Levels,  # noqa: F811
) -> None:
    """Without its history the one taken in would stay current beside its replacement."""
    admin = shared.person("admin", "kb.admin")
    adopted = _upload(shared, "Old words.", "a.md")
    shared.settle()
    space, row = _space(shared, "alpha"), _docs(shared, "alpha")["a.md"]
    assert _set(admin, space.id, keep_history=False) == 200
    assert admin.add(space.id, "New words.", name="a.md", replace="true").status_code == 202
    shared.settle()
    manifests = _manifests(shared)
    assert manifests[adopted]["valid_until"]
    current = [m for m in manifests.values() if not m.get("valid_until")]
    assert [m["external_id"] for m in current] == [row.id]
    # A document of kb-api's then is replaced in place.
    assert admin.add(space.id, "Newer words.", name="a.md", replace="true").status_code == 202
    shared.settle()
    assert len(_manifests(shared)) == 2
    assert list(_docs(shared, "alpha")) == ["a.md"]
