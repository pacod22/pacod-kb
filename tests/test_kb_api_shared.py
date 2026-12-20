"""kb's shared projects as spaces of kind ``shared`` (kb_api/shared.py): kept in step with the
pipeline by kb-api's background work, read by kb's roles at the platform, changed by nobody
through kb-api yet."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api import worker as worker_module
from kb_api.db import Document, Space
from tests.levels_support import Levels, Person

F = [{"key": "note", "label": "Note", "kind": "text"}]


@pytest.fixture()
def shared(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> Levels:
    """Every round reads every shared project."""
    monkeypatch.setattr(worker_module, "SHARED_EVERY_SECS", 0.0)
    monkeypatch.setattr(worker_module, "SHARED_ALL_EVERY_SECS", 0.0)
    return levels


def _space(levels: Levels, project: str) -> Space:
    return next(x for x in levels.rows() if x.kind == "shared" and x.project == project)


def _docs(levels: Levels, project: str) -> dict[str, Document]:
    """The shared space's documents, by name."""
    space = _space(levels, project)
    return {d.name: d for d in levels.rows(Document) if d.space_id == space.id}


def _upload(levels: Levels, text: str, name: str, project: str = "alpha", **form: Any) -> str:
    """Add to a shared project as kb-ui does, straight to the pipeline: the pipeline's id."""
    sent = levels.kb.upload(f"# {name}\n\n{text}\n", name, project=project, **form)
    done = levels.kb.result(sent)
    return str(done["doc_id"])


def _people(levels: Levels) -> dict[str, Person]:
    levels.add_organisation()
    return {
        "viewer": levels.person("viewer", "kb.viewer"),
        "editor": levels.person("editor", "kb.editor"),
        "admin": levels.person("admin", "kb.admin"),
        "member": levels.person("member", "kb.org_member", *levels.at()),
        "id_admin": levels.person("idadmin", "id.admin"),
        "nobody": levels.person("nobody"),
    }


def test_each_shared_project_is_a_space_its_readers_see(shared: Levels) -> None:
    people = _people(shared)
    shared.settle()
    for name, person in people.items():
        listed = person.ok("GET", "/v1/spaces")
        if name in ("viewer", "editor", "admin"):
            got = {x["project"]: x for x in listed["shared_spaces"]}
            assert set(got) == {"main", "alpha", "beta"}, name
            for x in got.values():
                assert x["kind"] == "shared" and x["organisation_id"] == ""
                assert x["may"] == {
                    "read": True, "write": False, "define": False, "curate": False,
                    "members": False,
                }  # fmt: skip
        else:
            assert listed["shared_spaces"] == [], name
        # The levels are what they were.
        kinds = {o["kind"] for o in listed["organisations"]}
        assert kinds <= {"organisation"}, name
    # Nothing of the levels: pacod-id never hears of a shared space.
    assert all(x.in_step and x.project_made for x in shared.rows() if x.kind == "shared")


def test_their_documents_follow_the_pipeline(shared: Levels) -> None:
    viewer = shared.person("viewer", "kb.viewer")
    first = _upload(shared, "First words.", "a.md")
    _upload(shared, "One b.", "b.md")
    _upload(shared, "Another b.", "b.md")
    _upload(shared, "Something else.", "c.md")
    shared.settle()
    docs = _docs(shared, "alpha")
    assert set(docs) == {"a.md", "b.md", "b.md (2)", "c.md"}
    a = docs["a.md"]
    assert (a.doc_id, a.status, a.added_by, a.web) == (first, "ok", "", False)
    space = _space(shared, "alpha")
    listed = viewer.ok("GET", f"/v1/spaces/{space.id}/documents")["documents"]
    assert {d["name"] for d in listed} == set(docs)

    # A newer version: the same row, now the new one.
    second = _upload(shared, "Second words.", "a.md", supersedes=first)
    shared.settle()
    again = _docs(shared, "alpha")["a.md"]
    assert (again.id, again.doc_id) == (a.id, second)
    original = viewer.call("GET", f"/v1/documents/{a.id}/original")
    assert original.status_code == 200 and b"Second words." in original.content

    # Erased: gone. Nothing else moves, however often it is read.
    gone = docs["b.md"]
    shared.kb.result(shared.kb.post(f"/documents/{gone.doc_id}/erase", project="alpha"))
    shared.settle()
    before = {d.id: (d.name, d.doc_id) for d in _docs(shared, "alpha").values()}
    assert gone.id not in before and len(before) == 3
    for _ in range(3):
        shared.round()
    assert {d.id: (d.name, d.doc_id) for d in _docs(shared, "alpha").values()} == before


def test_a_removed_project_takes_its_space_but_is_never_erased_by_kb_api(
    shared: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def _never(project: str) -> str | None:
        raise AssertionError(f"kb-api erased {project}")

    monkeypatch.setattr(shared.service.pipeline, "erase_project", _never)
    _upload(shared, "Text.", "a.md", project="beta")
    shared.settle()
    space = _space(shared, "beta")
    shared.kb.result(shared.kb.post("/projects/beta/erase"))
    shared.settle()
    assert all(x.id != space.id for x in shared.rows())
    assert all(d.space_id != space.id for d in shared.rows(Document))


def test_shared_spaces_are_read_only(shared: Levels) -> None:
    people = _people(shared)
    _upload(shared, "Text.", "a.md")
    shared.settle()
    space = _space(shared, "alpha")
    doc = _docs(shared, "alpha")["a.md"]
    for name, person in people.items():
        readers = name in ("viewer", "editor", "admin")
        for path in (f"/v1/spaces/{space.id}", f"/v1/documents/{doc.id}"):
            assert person.call("GET", path).status_code == (200 if readers else 404), name
        refused = 403 if readers else 404
        asked = [
            person.add(space.id, "New."),
            person.post(f"/v1/spaces/{space.id}/pages", {"url": "https://example.com/x"}),
            person.call("PATCH", f"/v1/spaces/{space.id}", json={"name": "Mine"}),
            person.call("DELETE", f"/v1/spaces/{space.id}"),
            person.call("DELETE", f"/v1/documents/{doc.id}"),
            person.post(f"/v1/documents/{doc.id}/extract", {}),
            person.post(f"/v1/spaces/{space.id}/types", {"name": "N", "plural": "N", "fields": F}),
            person.post(
                f"/v1/spaces/{space.id}/publications", {"title": "T", "rule": {"whole": True}}
            ),
            person.post(f"/v1/spaces/{space.id}/workspaces", {"name": "W"}),
        ]
        for r in asked:
            assert r.status_code == refused, (name, r.request.method, r.request.url, r.text)
    shared.settle()
    assert set(_docs(shared, "alpha")) == {"a.md"}
    assert _space(shared, "alpha").status == "active"


def test_searches_find_a_shared_document_once(shared: Levels) -> None:
    viewer = shared.person("viewer", "kb.viewer")
    _upload(shared, "The nightingale sings at night.", "bird.md")
    shared.settle()
    space = _space(shared, "alpha")
    doc = _docs(shared, "alpha")["bird.md"]

    # As before: the project, by its name and the pipeline's id.
    found = viewer.ok("POST", "/v1/search", json={"query": "nightingale"})["results"]
    hits = [h for h in found if h["project"] == "alpha"]
    assert hits and all(h["space"] is None and h["document"] == doc.doc_id for h in hits)

    # Named as a space: the space's document, and the project only once.
    body = {"query": "nightingale", "spaces": [space.id]}
    found = viewer.ok("POST", "/v1/search", json=body)["results"]
    assert found and all(h["space"] == space.id and h["document"] == doc.id for h in found)
    assert len({h["text"] for h in found}) == len(found)


def test_kb_admins_list_of_documents_leaves_shared_ones_out(shared: Levels) -> None:
    admin = shared.person("admin", "kb.admin")
    _upload(shared, "Text.", "a.md")
    shared.settle()
    assert _docs(shared, "alpha")
    assert admin.ok("GET", "/v1/documents")["documents"] == []


def test_a_project_unchanged_in_count_waits_for_the_full_reading(
    levels: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Between full readings only the projects whose count changed are read again."""
    monkeypatch.setattr(worker_module, "SHARED_EVERY_SECS", 0.0)
    monkeypatch.setattr(worker_module, "SHARED_ALL_EVERY_SECS", 3600.0)
    reads: list[str] = []
    pipeline = levels.service.pipeline
    manifests = pipeline.manifests

    async def _counted(project: str) -> Any:
        reads.append(project)
        return await manifests(project)

    monkeypatch.setattr(pipeline, "manifests", _counted)
    levels.settle()
    assert sorted(reads) == ["alpha", "beta", "main"]  # the first reading is a full one
    reads.clear()
    _upload(levels, "Text.", "a.md")
    levels.settle()
    assert reads == ["alpha"]
    assert set(_docs(levels, "alpha")) == {"a.md"}


# A body each write route takes; any other is asked with the leavers' (recover).
_BODIES: dict[str, Any] = {
    "PATCH /v1/spaces/{space_id}": {"name": "Mine"},
    "POST /v1/spaces/{space_id}/workspaces": {"name": "W"},
    "POST /v1/spaces/{space_id}/pages": {"url": "https://example.com/x"},
    "POST /v1/documents/{document_id}/extract": {},
    "POST /v1/spaces/{space_id}/types": {"name": "N", "plural": "N", "fields": F},
    "POST /v1/spaces/{space_id}/entries": {"type": "typ_none", "title": "N", "values": {}},
    "POST /v1/spaces/{space_id}/import": {"type": "typ_none", "rows": [{"title": "One"}]},
    "POST /v1/spaces/{space_id}/import/space": {
        "file": {"format": "pacod-kb space", "version": 1, "types": [], "entries": []}
    },
    "POST /v1/spaces/{space_id}/entries/erase": {"entries": ["ent_none"]},
    "POST /v1/spaces/{space_id}/publications": {"title": "T", "rule": {"whole": True}},
    "POST /v1/spaces/{space_id}/publications/preview": {"rule": {"whole": True}},
    "PUT /v1/spaces/{space_id}/agents": {"on": True},
    "POST /v1/spaces/{space_id}/members/invitations": {
        "email": "someone@example.test", "role": "kb.ws_viewer"
    },
    "PUT /v1/spaces/{space_id}/members/{principal}": {"role": "kb.ws_viewer"},
}


def test_no_route_breaks_on_a_shared_space_or_lets_anyone_change_it(shared: Levels) -> None:
    """Every route of a space or a document, asked of a shared one: nothing fails, nobody
    changes anything, and whoever may not read it is told it does not exist."""
    from tests.test_kb_api_access import RULES

    levels = shared
    levels.add_organisation()
    people = {
        "viewer": levels.person("viewer", "kb.viewer"),
        "admin": levels.person("admin", "kb.admin"),
        "everything": levels.person("everything", "kb.admin"),
        "nobody": levels.person("nobody"),
        "curator": levels.person("curator", "kb.org_curator", *levels.at()),
    }
    levels.give(people["everything"].sub, "id.admin")
    _upload(levels, "Text.", "a.md")
    levels.settle()
    space, doc = _space(levels, "alpha"), _docs(levels, "alpha")["a.md"]
    routes = [r for r in RULES if "{space_id}" in r or "{document_id}" in r]
    assert len(routes) > 30
    for route in routes:
        method, path = route.split(" ", 1)
        path = path.format(
            space_id=space.id, document_id=doc.id, kind="original", principal="usr_someone",
            invitation="inv_none", proposal_id="prp_none",
        )  # fmt: skip
        body = _BODIES.get(route, {"space": space.id, "ids": ["doc_none"]})
        for name, person in people.items():
            if route == "POST /v1/spaces/{space_id}/documents":
                r = person.add(space.id, "New.")
            else:
                r = person.call(method, path, json=None if method in ("GET", "DELETE") else body)
            told = (route, name, r.status_code, r.text[:200])
            assert r.status_code < 500, told
            if method != "GET":
                # Refused for what it would do, not for how it was asked.
                assert r.status_code in (403, 404), told
            elif name in ("nobody", "curator"):
                assert r.status_code == 404, told
    levels.settle()
    assert set(_docs(levels, "alpha")) == {"a.md"}
    assert _space(levels, "alpha").status == "active"


def test_a_named_document_kept_with_its_history_is_one_row(shared: Levels) -> None:
    """Versions of a document saved under one name (keep_history): the row follows the
    current one."""
    from pipeline.doc_ids import external_version_id

    first = _upload(shared, "First.", "note.md", external_id="n-1", keep_history="true")
    shared.settle()
    row = _docs(shared, "alpha")["note.md"]
    assert row.doc_id == first
    _upload(shared, "Second.", "note.md", external_id="n-1", keep_history="true")
    shared.settle()
    again = _docs(shared, "alpha")
    assert list(again) == ["note.md"]
    assert (again["note.md"].id, again["note.md"].doc_id) == (
        row.id, external_version_id("alpha", "n-1", 1),
    )  # fmt: skip
