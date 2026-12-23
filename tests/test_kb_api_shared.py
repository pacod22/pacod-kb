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
    """The project's shared space: after kb-api's first reading of the projects, if need be."""
    found = [x for x in levels.rows() if x.kind == "shared" and x.project == project]
    if not found:
        levels.settle()
        found = [x for x in levels.rows() if x.kind == "shared" and x.project == project]
    return found[0]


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
                admin = name == "admin"
                assert x["may"] == {
                    "read": True, "write": name != "viewer", "define": admin, "curate": admin,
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


@pytest.fixture()
def pages(monkeypatch: pytest.MonkeyPatch) -> None:
    page = b"<html><title>Page</title><body><p>A web page.</p></body></html>"
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: page)


def test_editors_write_and_admins_define_and_publish(shared: Levels, pages: None) -> None:
    people = _people(shared)
    _upload(shared, "Text.", "a.md")
    shared.settle()
    space = _space(shared, "alpha")
    doc = _docs(shared, "alpha")["a.md"]
    for name, person in people.items():
        readers = name in ("viewer", "editor", "admin")
        writers = name in ("editor", "admin")
        for path in (f"/v1/spaces/{space.id}", f"/v1/documents/{doc.id}"):
            assert person.call("GET", path).status_code == (200 if readers else 404), name
        if readers:
            shown = person.ok("GET", f"/v1/documents/{doc.id}")
            assert shown["may_write"] is writers and shown["may_read_for_entries"] is False, name
        refused = 403 if readers else 404
        added = [
            person.add(space.id, "New.", name=f"{name}.md"),
            person.post(f"/v1/spaces/{space.id}/pages", {"url": f"https://example.com/{name}"}),
        ]
        for r in added:
            assert r.status_code == (202 if writers else refused), (name, r.request.url, r.text)
        # The space itself is nobody's to change: it is the project's.
        asked = [
            person.call("PATCH", f"/v1/spaces/{space.id}", json={"name": "Mine"}),
            person.call("DELETE", f"/v1/spaces/{space.id}"),
            person.post(f"/v1/spaces/{space.id}/workspaces", {"name": "W"}),
        ]
        for r in asked:
            assert r.status_code == refused, (name, r.request.method, r.request.url, r.text)
        # Its types and publications are kb's administrators'.
        made = [
            person.post(
                f"/v1/spaces/{space.id}/types",
                {"name": f"N{name}", "plural": f"N{name}", "fields": F},
            ),
            person.post(
                f"/v1/spaces/{space.id}/publications",
                {"title": f"T {name}", "rule": {"whole": True}},
            ),
        ]
        for r in made:
            expected = 201 if name == "admin" else (403 if readers else 404)
            assert r.status_code == expected, (name, r.request.url, r.text)
        # Not read for entries here, as its policy has it.
        advanced = person.add(space.id, "New.", name=f"{name}-adv.md", mode="advanced")
        assert advanced.status_code == (422 if writers else refused), (name, advanced.text)
        extracted = person.post(f"/v1/documents/{doc.id}/extract", {})
        assert extracted.status_code == (422 if writers else refused), (name, extracted.text)
        erased = person.call("DELETE", f"/v1/documents/{doc.id}")
        assert erased.status_code == (202 if writers else refused), (name, erased.text)
    shared.settle()
    # The one taken in from the project is erased there too; what the editors added is theirs.
    added = {d.name: d for d in _docs(shared, "alpha").values()}
    assert set(added) == {
        "editor.md", "admin.md", "https://example.com/editor", "https://example.com/admin"
    }
    assert {d.added_by for d in added.values()} == {people["editor"].sub, people["admin"].sub}
    assert all(d.status == "ok" for d in added.values())
    manifests = shared.kb.get("/documents", project="alpha").json()["documents"]
    assert doc.doc_id not in {m["doc_id"] for m in manifests}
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


def test_entries_of_a_shared_space_are_its_readers_and_no_documents(shared: Levels) -> None:
    """kb's administrators define its types, its editors write entries, its viewers read them;
    an entry's text in the project is no document of the space, and nothing is proposed."""
    admin = shared.person("admin", "kb.admin")
    editor = shared.person("editor", "kb.editor")
    viewer = shared.person("viewer", "kb.viewer")
    space = _space(shared, "alpha")
    kind = admin.makes_type(space.id, *F, name="Rule")
    entry = editor.writes(space.id, kind, "First rule", note="Keep to the right.")
    shared.settle()
    for _ in range(3):
        shared.round()
    assert viewer.entry(entry["id"])["title"] == "First rule"
    assert editor.entry(entry["id"])["sharing"] == []
    found = viewer.ok("POST", "/v1/search", json={"query": "First rule"})
    assert [e["id"] for e in found["entries"]] == [entry["id"]]
    alone = viewer.ok("POST", "/v1/search", json={"query": "First rule", "shared": False})
    assert alone["entries"] == []
    # Its text is in the project, named by the entry: no document of the space.
    named = {m.get("external_id") for m in _manifests(shared).values()}
    assert entry["id"] in named
    assert _docs(shared, "alpha") == {}
    # Nobody without a role here reads it.
    nobody = shared.person("nobody")
    assert nobody.call("GET", f"/v1/entries/{entry['id']}").status_code == 404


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
    "POST /v1/spaces/{space_id}/documents/erase": {"documents": ["doc_none"]},
    "POST /v1/spaces/{space_id}/publications": {"title": "T", "rule": {"whole": True}},
    "POST /v1/spaces/{space_id}/publications/preview": {"rule": {"whole": True}},
    "PUT /v1/spaces/{space_id}/agents": {"on": True},
    "PATCH /v1/spaces/{space_id}/policy": {"keep_history": True},
    "POST /v1/spaces/{space_id}/members/invitations": {
        "email": "someone@example.test", "role": "kb.ws_viewer"
    },
    "PUT /v1/spaces/{space_id}/members/{principal}": {"role": "kb.ws_viewer"},
}


# What changes a shared space itself, its members or its lending to agents: nobody's.
_NOBODYS = {
    "POST /v1/spaces/{space_id}/members/invitations",
    "PUT /v1/spaces/{space_id}/members/{principal}",
    "DELETE /v1/spaces/{space_id}/members/{principal}",
    "DELETE /v1/spaces/{space_id}/members/invitations/{invitation}",
    "POST /v1/spaces/{space_id}/members/invitations/{invitation}/resend",
    "PATCH /v1/spaces/{space_id}",
    "DELETE /v1/spaces/{space_id}",
    "POST /v1/spaces/{space_id}/workspaces",
    "POST /v1/leavers/{space_id}/recover",
    "PUT /v1/spaces/{space_id}/agents",
}
# What kb's administrators alone do there: its types, publications and policy.
_ADMINS = {
    "PATCH /v1/spaces/{space_id}/policy",
    "POST /v1/spaces/{space_id}/types",
    "POST /v1/spaces/{space_id}/import/space",
    "POST /v1/spaces/{space_id}/publications",
    "POST /v1/spaces/{space_id}/publications/preview",
}
# Reading documents for entries, which its policy does not have it do.
_POLICY = {"POST /v1/documents/{document_id}/extract"}


def test_no_route_breaks_on_a_shared_space_or_lets_anyone_change_it(
    shared: Levels, pages: None
) -> None:
    """Every route of a space or a document, asked of a shared one: nothing fails; kb's editors
    write there, its administrators define and publish too, nobody changes the space itself;
    whoever may not read it is told it does not exist."""
    from tests.test_kb_api_access import RULES

    levels = shared
    levels.add_organisation()
    people = {
        "viewer": levels.person("viewer", "kb.viewer"),
        "editor": levels.person("editor", "kb.editor"),
        "admin": levels.person("admin", "kb.admin"),
        "everything": levels.person("everything", "kb.admin"),
        "nobody": levels.person("nobody"),
        "curator": levels.person("curator", "kb.org_curator", *levels.at()),
    }
    levels.give(people["everything"].sub, "id.admin")
    _upload(levels, "Text.", "a.md")
    levels.settle()
    space, doc = _space(levels, "alpha"), _docs(levels, "alpha")["a.md"]
    # A person's routes: the operator's tools' have tests of their own (test_kb_api_operator.py).
    routes = [
        r for r in RULES if ("{space_id}" in r or "{document_id}" in r) and RULES[r][0] is not None
    ]
    assert len(routes) > 30
    for route in routes:
        method, path = route.split(" ", 1)
        path = path.format(
            space_id=space.id, document_id=doc.id, kind="original", principal="usr_someone",
            invitation="inv_none", proposal_id="prp_none",
        )  # fmt: skip
        body = _BODIES.get(route, {"space": space.id, "ids": ["doc_none"]})
        if route == "POST /v1/spaces/{space_id}/pages":
            body = {"url": "https://example.com/page"}
        for name, person in people.items():
            if route == "POST /v1/spaces/{space_id}/documents":
                r = person.add(space.id, "New.", name=f"{name}.md")
            else:
                r = person.call(method, path, json=None if method in ("GET", "DELETE") else body)
            told = (route, name, r.status_code, r.text[:200])
            assert r.status_code < 500, told
            writer = name in ("editor", "admin", "everything")
            admin = name in ("admin", "everything")
            if name in ("nobody", "curator"):
                assert r.status_code == 404, told
            elif method == "GET":
                continue
            elif route in _NOBODYS or name == "viewer" or (route in _ADMINS and not admin):
                # Refused for what it would do, not for how it was asked.
                assert r.status_code in (403, 404), told
            elif route in _POLICY:
                assert r.status_code == 422, told
            else:
                # Theirs to do: refused, if at all, for what was asked (no such type, entry).
                assert writer and r.status_code not in (403, 404) or "not_found" in r.text, told
    levels.settle()
    assert _space(levels, "alpha").status == "active"
    assert {d.name for d in _docs(levels, "alpha").values()} == {
        "editor.md", "admin.md", "everything.md", "https://example.com/page"
    }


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


# ---- adding through kb-api (phase 3) ------------------------------------------------------


def _manifests(levels: Levels, project: str = "alpha") -> dict[str, dict[str, Any]]:
    answer = levels.kb.get("/documents", project=project).json()["documents"]
    return {str(m["doc_id"]): m for m in answer}


def _texts(levels: Levels, **body: Any) -> str:
    hits = levels.kb.search("words", targets=[{"project": "alpha"}], **body)
    return "\n".join(h["text"] for h in hits)


def test_an_editors_document_keeps_its_history(shared: Levels) -> None:
    from pipeline.doc_ids import external_version_id

    editor = shared.person("editor", "kb.editor")
    space = _space(shared, "alpha")
    r = editor.add(space.id, "First words.", name="n.md", doc_type="note", llm_convert="false")
    assert r.status_code == 202, r.text
    shared.settle()
    row = _docs(shared, "alpha")["n.md"]
    v0, v1 = (external_version_id("alpha", row.id, k) for k in range(2))
    assert (row.doc_id, row.status, row.added_by) == (v0, "ok", editor.sub)
    assert _manifests(shared)[v0]["doc_type"] == "note"  # the option reached the pipeline
    for _ in range(3):  # the project's reading leaves it alone
        shared.round()
    assert list(_docs(shared, "alpha")) == ["n.md"]

    # Replaced: a new version, the one before kept as history.
    assert editor.add(space.id, "Second words.", name="n.md", replace="true").status_code == 202
    shared.settle()
    again = _docs(shared, "alpha")
    assert list(again) == ["n.md"] and (again["n.md"].id, again["n.md"].doc_id) == (row.id, v1)
    assert _manifests(shared)[v0]["valid_until"] is not None
    now, everything = _texts(shared), _texts(shared, include_historical=True)
    assert "Second" in now and "First" not in now and "First" in everything

    # The same again: no version, and the row says which one it is.
    assert editor.add(space.id, "Second words.", name="n.md", replace="true").status_code == 202
    shared.settle()
    assert _docs(shared, "alpha")["n.md"].doc_id == v1
    assert set(_manifests(shared)) == {v0, v1}


def test_replacing_a_document_taken_in_from_the_project(shared: Levels) -> None:
    """The first version kb-api makes of it takes its place: one row, the old one history, and
    erased together."""
    from pipeline.doc_ids import external_doc_id

    editor = shared.person("editor", "kb.editor")
    adopted = _upload(shared, "Old words.", "a.md")
    shared.settle()
    space, row = _space(shared, "alpha"), _docs(shared, "alpha")["a.md"]
    assert (row.doc_id, row.added_by) == (adopted, "")
    assert editor.add(space.id, "New words.", name="a.md", replace="true").status_code == 202
    shared.settle()
    rows = _docs(shared, "alpha")
    named = external_doc_id("alpha", row.id)
    assert list(rows) == ["a.md"]
    assert (rows["a.md"].id, rows["a.md"].doc_id, rows["a.md"].added_by) == (
        row.id, named, editor.sub,
    )  # fmt: skip
    manifests = _manifests(shared)
    assert manifests[named]["supersedes"] == adopted
    assert manifests[adopted]["valid_until"] is not None
    now, everything = _texts(shared), _texts(shared, include_historical=True)
    assert "New" in now and "Old" not in now and "Old" in everything

    assert editor.call("DELETE", f"/v1/documents/{row.id}").status_code == 202
    shared.settle()
    assert _docs(shared, "alpha") == {}
    assert not {adopted, named} & set(_manifests(shared))


def test_a_document_is_replaced_by_its_id_whatever_the_names(shared: Levels) -> None:
    """A document taken in from the project may have a name no upload matches: kb-ui names the
    one it replaces by its id (`replaces`), and the row keeps its own name."""
    from pipeline.doc_ids import external_doc_id

    editor = shared.person("editor", "kb.editor")
    adopted = _upload(shared, "Old words.", "a.md")
    shared.settle()
    space, row = _space(shared, "alpha"), _docs(shared, "alpha")["a.md"]
    listed = editor.ok("GET", f"/v1/spaces/{space.id}/documents")["documents"]
    assert [(d["id"], d["doc_id"]) for d in listed] == [(row.id, adopted)]
    r = editor.add(space.id, "New words.", name="Law 2025.md", replaces=row.id)
    assert r.status_code == 202, r.text
    assert r.json()["id"] == row.id
    shared.settle()
    rows = _docs(shared, "alpha")
    named = external_doc_id("alpha", row.id)
    assert list(rows) == ["a.md"] and rows["a.md"].doc_id == named
    assert _manifests(shared)[named]["supersedes"] == adopted
    now, everything = _texts(shared), _texts(shared, include_historical=True)
    assert "New" in now and "Old" not in now and "Old" in everything
    # Nothing but a file of this space's own, by an id it has.
    page = editor.post(f"/v1/spaces/{space.id}/pages", {"url": "https://example.com/p"})
    assert page.status_code == 202, page.text
    shared.settle()
    web = _docs(shared, "alpha")["https://example.com/p"]
    other = _space(shared, "beta")
    for where, which in ((space.id, web.id), (space.id, "doc_nothing"), (other.id, row.id)):
        refused = editor.add(where, "Words.", name="b.md", replaces=which)
        assert refused.status_code == 404, (which, refused.text)
    assert set(_docs(shared, "alpha")) == {"a.md", "https://example.com/p"}
    assert _docs(shared, "beta") == {}


def test_what_failed_stays_for_its_owner_to_see(shared: Levels) -> None:
    editor = shared.person("editor", "kb.editor")
    space = _space(shared, "alpha")
    r = editor.call("POST", f"/v1/spaces/{space.id}/documents",
                    files={"file": ("broken.pdf", b"not a pdf")})  # fmt: skip
    assert r.status_code == 202, r.text
    shared.settle()
    for _ in range(3):
        shared.round()
    rows = _docs(shared, "alpha")
    assert list(rows) == ["broken.pdf"] and rows["broken.pdf"].status == "failed"


def test_the_shared_options_are_every_spaces_but_the_scan_kbs_editors(shared: Levels) -> None:
    shared.add_organisation()
    member = shared.person("member", "kb.org_member", *shared.at())
    editor = shared.person("editor", "kb.editor")
    own = member.private()
    r = member.add(own, "Mine.", name="mine.md", doc_type="note")
    assert r.status_code == 202, r.text
    r = member.post(f"/v1/spaces/{own}/pages", {"url": "https://example.com/", "trusted": True})
    assert r.status_code == 403 and r.json()["error"]["code"] == "not_allowed", r.text
    space = _space(shared, "alpha")
    assert editor.add(space.id, "x", name="x.md", llm_convert="maybe").status_code == 422
    shared.settle()
    names = [d.name for d in shared.rows(Document)]
    assert "mine.md" in names and "x.md" not in names and "https://example.com/" not in names


def test_a_document_being_replaced_is_not_taken_in_twice(
    shared: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    """While the pipeline has not read the new version yet, the version it holds is still
    current there: the project's reading must not take it for a document of its own."""
    editor = shared.person("editor", "kb.editor")
    adopted = _upload(shared, "Old words.", "a.md")
    shared.settle()
    space = _space(shared, "alpha")

    async def _queued(*_: Any, **__: Any) -> tuple[str, str]:
        return "job_waiting", "the-version-to-be"  # the job has not run

    monkeypatch.setattr(shared.service.pipeline, "send_file", _queued)
    assert editor.add(space.id, "New words.", name="a.md", replace="true").status_code == 202
    row = _docs(shared, "alpha")["a.md"]
    assert (row.status, row.doc_id) == ("reading", adopted)
    assert shared.client.portal is not None
    shared.client.portal.call(shared.service.worker._read_shared)
    assert list(_docs(shared, "alpha")) == ["a.md"]


def test_every_agent_reads_what_kb_admins_publish_of_a_shared_space(shared: Levels) -> None:
    """kb's common knowledge (pacod-main proposals/pacod-kb.md, phase 5): what kb's
    administrators publish of a shared space, every agent of every organisation reads, the
    documents taken in from the project too; nothing else of it."""
    admin = shared.person("admin", "kb.admin")
    shared.add_organisation()
    shared.add_organisation("Bolt", "org_bolt")
    agents = [shared.agent(shared.at()), shared.agent(shared.at("org_bolt"), name="stranger")]
    _upload(shared, "The nightingale sings at night.", "bird.md")
    _upload(shared, "The carp swims in the pond.", "fish.md")
    shared.settle()
    space = _space(shared, "alpha")
    bird = _docs(shared, "alpha")["bird.md"]
    assert bird.added_by == ""  # taken in from the project
    kind = admin.makes_type(space.id, *F, name="Rule")
    right = admin.writes(space.id, kind, "Keep right", note="Keep to the right.")
    admin.writes(space.id, kind, "Keep left", note="Keep to the left.")
    shared.settle()
    for agent in agents:
        assert agent.ask("catalogue") == {"publications": [], "categories": [], "documents": 0}
    made = admin.publishes(space.id, "Birds and rules", items=[bird.id, right["id"]])
    shared.settle()
    for agent in agents:
        (told,) = agent.ask("catalogue")["publications"]
        assert told["id"] == made and told["common"] is True
        assert told["from"] == f"Shared knowledge base / {space.name}"
        assert sorted(agent.titles()) == ["Keep right", "bird.md"]
        assert "bird.md" in agent.finds("nightingale")
        said = agent.everything("carp")
        assert "carp" not in said and "Keep left" not in said
    # Every agent reads it: no scope at pacod-id to give one a role at.
    listed = admin.ok("GET", f"/v1/spaces/{space.id}/publications")
    assert [p["id"] for p in listed["publications"]] == [made]
    assert listed["may"] is True and listed["scope"] == ""
    # Changed and withdrawn by kb's administrators alone; the others told no, or nothing.
    people = {
        "editor": (shared.person("editor", "kb.editor"), 403),
        "viewer": (shared.person("viewer", "kb.viewer"), 403),
        "member": (shared.person("member", "kb.org_member", *shared.at()), 404),
    }
    path = f"/v1/publications/{made}"
    version = admin.ok("GET", path)["version"]
    body = {"title": "Birds", "rule": {"items": [bird.id]}, "version": version}
    item = {"id": right["id"], "how": "in"}
    for name, (person, refused) in people.items():
        assert person.call("GET", path).status_code == (404 if refused == 404 else 200), name
        for method, route, sent in (
            ("PUT", path, body), ("POST", f"{path}/items", item), ("DELETE", path, None),
        ):  # fmt: skip
            r = person.call(method, route, json=sent)
            assert r.status_code == refused, (name, method, route, r.text)
    assert admin.call("PUT", path, json=body).status_code == 200
    assert admin.ok("GET", path)["title"] == "Birds"
    shared.settle()
    assert agents[0].titles() == ["bird.md"]
    assert admin.call("DELETE", path).status_code == 200
    for agent in agents:
        assert agent.ask("catalogue")["publications"] == []
