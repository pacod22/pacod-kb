"""The documents of a space in kb-api, and finding them."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api import app as app_module
from kb_api import documents
from kb_api.db import Audit, Document, Space
from pipeline import api
from pipeline.api_routes import ingest
from tests.levels_support import Levels, Person

filesystem_only = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

HELD = "<script>steal()</script> " + "An ordinary sentence about the harvest of barley. " * 10


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _code(r: Any) -> tuple[int, str]:
    return r.status_code, r.json()["error"]["code"]


def _names(person: Person, space: str) -> list[str]:
    return [d["name"] for d in person.get(f"/v1/spaces/{space}/documents").json()["documents"]]


def _project(levels: Levels, space: str) -> str:
    return next(x.project for x in levels.rows() if x.id == space)


def _at_pipeline(levels: Levels, space: str) -> list[dict[str, Any]]:
    with levels.kb.as_kb_api():
        r = levels.kb.get("/documents", project=_project(levels, space))
    found: list[dict[str, Any]] = r.json()["documents"] if r.status_code == 200 else []
    return found


# ---- adding ----------------------------------------------------------------------------------


def test_a_file_is_replaced_by_its_id(levels: Levels, curator: Person, sales: str) -> None:
    """A new version of a file whatever its name: it keeps its own, and its folders."""
    first = curator.add(sales, "The nightingale sings.", "birds.md", path="Notes/birds.md")
    assert first.status_code == 202, first.text
    levels.settle()
    doc = first.json()["id"]
    r = curator.add(sales, "The lark sings.", "larks-2025.txt", replaces=doc)
    assert (r.status_code, r.json()["id"]) == (202, doc), r.text
    levels.settle()
    listed = curator.get(f"/v1/spaces/{sales}/documents").json()["documents"]
    assert [(d["id"], d["name"], d["path"]) for d in listed] == [(doc, "birds.md", "Notes")]
    # The pipeline's ids are a shared space's alone to show.
    assert "doc_id" not in listed[0]
    shown = curator.get(f"/v1/documents/{doc}").json()
    assert "lark" in shown["text"] and "nightingale" not in shown["text"]
    assert len(_at_pipeline(levels, sales)) == 1
    # Of another type: it is downloaded as what it is, by the name it was added with.
    original = curator.get(f"/v1/documents/{doc}/original")
    assert original.status_code == 200 and b"lark" in original.content
    assert "larks-2025.txt" in original.headers["content-disposition"]


def test_a_document_is_read_shown_and_downloaded(
    levels: Levels, curator: Person, sales: str
) -> None:
    r = curator.add(sales, "The nightingale sings.", "birds.md")
    shown = r.json()
    assert (r.status_code, shown["status"], shown["name"]) == (202, "reading", "birds.md")
    assert shown["added_by"] == {"sub": curator.sub, "name": "Curator"}
    levels.settle()
    doc = curator.get(f"/v1/documents/{shown['id']}").json()
    assert (doc["status"], doc["space"], doc["title"]) == ("ok", sales, "birds.md")
    assert "nightingale" in doc["text"] and doc["may_write"] is True
    assert doc["may_read_for_entries"] is True
    assert _names(curator, sales) == ["birds.md"]
    for kind, sort in (("original", "birds"), ("markdown", "birds")):
        r = curator.get(f"/v1/documents/{doc['id']}/{kind}")
        assert r.status_code == 200 and b"nightingale" in r.content, kind
        assert sort in r.headers["content-disposition"]
    assert curator.get(f"/v1/documents/{doc['id']}/secret").status_code == 404
    # The pipeline keeps no job, whose upload's copy would outlive the document.
    assert not [j for j in api._jobs.values() if j["type"] == "ingest_file"]


@pytest.mark.parametrize(
    ("given", "shown"),
    [
        ("../../etc/note.md", "note.md"),
        ("C:\\Users\\me\\note.md", "note.md"),
        ("n\u0000o\u202et\ne.md", "note.md"),
        ("Müller.md", "Müller.md"),
    ],
)
@filesystem_only
def test_a_files_name(
    levels: Levels, curator: Person, sales: str, given: str, shown: str
) -> None:
    assert documents.file_name(given) == shown
    levels.settle()


@pytest.mark.parametrize("given", ["", "/", "\x00", "x" * 201, None])
@filesystem_only
def test_a_file_without_a_usable_name(kb: Any, given: str | None) -> None:
    with pytest.raises(documents.Refused, match="name"):
        documents.file_name(given)


def test_the_same_file_again(levels: Levels, curator: Person, sales: str, acme: str) -> None:
    first = curator.has(sales, "The nightingale sings.")
    assert _code(curator.add(sales, "The lark sings.")) == (409, "name_taken")
    elsewhere = curator.has(acme, "The nightingale sings.")  # another space's is another one
    assert elsewhere != first

    again = curator.add(sales, "The lark sings.", replace="true").json()
    assert again["id"] == first
    levels.settle()
    assert "lark" in curator.get(f"/v1/documents/{first}").json()["text"]
    assert "lark" in curator.found(spaces=[sales])
    assert "nightingale" not in curator.found(spaces=[sales])
    assert "nightingale" in curator.found(spaces=[acme])
    assert len(_at_pipeline(levels, sales)) == 1
    (organisation,) = curator.tree()["organisations"]
    counts = [organisation[k]["documents"] for k in ("private",)]
    counts += [x["documents"] for x in (organisation, *organisation["workspaces"])]
    assert counts == [0, 1, 1]


@filesystem_only
def test_one_at_a_time(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.has(sales, "The nightingale sings.")
    for status in ("sending", "reading", "erasing"):
        levels.set(Document, doc, status=status)
        assert _code(curator.add(sales, "New.", replace="true")) == (409, "busy"), status
    levels.set(Document, doc, status="sending")
    assert _code(curator.call("DELETE", f"/v1/documents/{doc}")) == (409, "busy")


def test_what_the_security_scan_holds_back(levels: Levels, curator: Person, sales: str) -> None:
    r = curator.add(sales, HELD)
    levels.settle()
    doc = curator.get(f"/v1/documents/{r.json()['id']}").json()
    assert doc["status"] == "held"
    assert "harvest" not in curator.found()
    # It is there to be looked at, and erased.
    curator.ok("DELETE", f"/v1/documents/{doc['id']}")
    levels.settle()
    assert _at_pipeline(levels, sales) == []


def test_what_cannot_be_read(levels: Levels, curator: Person, sales: str) -> None:
    files = {"file": ("broken.pdf", b"this is no PDF")}
    r = curator.call("POST", f"/v1/spaces/{sales}/documents", files=files)
    assert r.status_code == 202, r.text
    levels.settle()
    doc = curator.get(f"/v1/documents/{r.json()['id']}").json()
    assert doc["status"] == "failed" and 0 < len(doc["error"]) <= documents.ERROR_MAX
    # Another try, with the right file.
    assert curator.add(sales, "Now right.", "broken.pdf", replace="true").status_code == 202


def test_a_file_with_no_text(levels: Levels, curator: Person, sales: str) -> None:
    """Read, but with nothing in it to find: a page with a title alone."""
    page = b"<html><head><title>Blank</title></head><body></body></html>"
    r = curator.call("POST", f"/v1/spaces/{sales}/documents", files={"file": ("blank.html", page)})
    assert r.status_code == 202, r.text
    levels.settle()
    doc = curator.get(f"/v1/documents/{r.json()['id']}").json()
    assert (doc["status"], doc["error"]) == ("failed", "No text was found in it.")


@filesystem_only
def test_what_the_pipeline_does_not_take_leaves_nothing(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    kept = curator.has(sales, "The nightingale sings.", "kept.md")
    monkeypatch.setattr(ingest, "_UPLOAD_MAX_BYTES", 20)
    for name, form in (("new.md", {}), ("kept.md", {"replace": "true"})):
        r = curator.add(sales, "Much too long for this." * 3, name, **form)
        assert _code(r) == (413, "too_large")
    assert _names(curator, sales) == ["kept.md"]
    doc = curator.get(f"/v1/documents/{kept}").json()
    assert doc["status"] == "ok" and "nightingale" in doc["text"]


@filesystem_only
def test_when_the_pipelines_answer_is_lost(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """It may have taken the document: it stays in sight, and erasing it erases that too."""
    pipeline = levels.service.pipeline
    send = pipeline.send_file

    async def _lost(*args: Any, **kwargs: Any) -> Any:
        await send(*args, **kwargs)
        raise documents.Refused(503, "unavailable", "The document store cannot be reached.")

    with monkeypatch.context() as m:
        m.setattr(pipeline, "send_file", _lost)
        assert _code(curator.add(sales, "The nightingale sings.")) == (503, "unavailable")
    levels.settle()
    (doc,) = curator.get(f"/v1/spaces/{sales}/documents").json()["documents"]
    assert (doc["status"], doc["error"]) == ("failed", documents.NO_ANSWER)
    assert len(_at_pipeline(levels, sales)) == 1
    curator.ok("DELETE", f"/v1/documents/{doc['id']}")
    levels.settle()
    assert _at_pipeline(levels, sales) == [] and _names(curator, sales) == []


@filesystem_only
def test_a_restart_of_the_pipeline(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.add(sales, "The nightingale sings.").json()["id"]
    api._jobs.clear()
    levels.settle()
    shown = curator.get(f"/v1/documents/{doc}").json()
    assert (shown["status"], shown["error"]) == ("failed", documents.INTERRUPTED)


@filesystem_only
def test_a_restart_of_kb_api(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.has(sales, "The nightingale sings.")
    levels.set(Document, doc, status="sending")
    assert levels.client.portal is not None
    levels.client.portal.call(levels.service.worker.begin)
    assert curator.get(f"/v1/documents/{doc}").json()["status"] == "failed"
    assert curator.add(sales, "Again.", replace="true").status_code == 202


@filesystem_only
def test_the_outcome_of_a_job_is_not_put_down_to_the_next_one(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    doc = curator.add(sales, "The nightingale sings.").json()["id"]
    pipeline = levels.service.pipeline
    job = pipeline.job

    async def _meanwhile(job_id: str) -> Any:
        answer = await job(job_id)
        levels.set(Document, doc, job_id="job_next")  # it is replaced
        return answer

    with monkeypatch.context() as m:
        m.setattr(pipeline, "job", _meanwhile)
        levels.round()
    assert curator.get(f"/v1/documents/{doc}").json()["status"] == "reading"


@filesystem_only
def test_private_documents_go_to_no_ai_provider(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    asked: list[Any] = []
    pipeline = levels.service.pipeline
    call = pipeline._call

    async def _spy(method: str, path: str, **kwargs: Any) -> Any:
        if path.startswith("/ingest/"):
            sent = kwargs.get("data") or kwargs.get("json")
            asked.append((path, sent["no_ai"], sent.get("public_only"), kwargs["actor"]))
        return await call(method, path, **kwargs)

    monkeypatch.setattr(pipeline, "_call", _spy)
    page = b"<html><body><p>A web page.</p></body></html>"
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: page)
    for space in (sales, curator.private()):
        curator.has(space, "The nightingale sings.")
        curator.ok("POST", f"/v1/spaces/{space}/pages", json={"url": "https://example.com/"})
    assert asked == [
        ("/ingest/file", "false", None, curator.sub),
        ("/ingest/url", False, True, curator.sub),
        ("/ingest/file", "true", None, curator.sub),
        ("/ingest/url", True, True, curator.sub),
    ]


@filesystem_only
def test_a_web_page(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = f"/v1/spaces/{sales}/pages"
    for bad in ("ftp://example.com/", "javascript:alert(1)", "example.com", "file:///etc/passwd"):
        assert _code(curator.post(path, {"url": bad})) == (422, "bad_url"), bad
    # An address inside: the pipeline, which fetches, does not go there.
    monkeypatch.setenv("WEB_FETCH_ALLOW_PRIVATE", "true")
    inside = curator.ok("POST", path, json={"url": "http://127.0.0.1:1/secret"})
    levels.settle()
    doc = curator.get(f"/v1/documents/{inside['id']}").json()
    assert doc["status"] == "failed" and "127.0.0.1" in doc["error"], doc
    assert (doc["web"], doc["name"]) == (True, "http://127.0.0.1:1/secret")


# ---- erasing ---------------------------------------------------------------------------------


def test_an_erased_document_is_gone(levels: Levels, curator: Person, sales: str) -> None:
    doc = curator.has(sales, "The nightingale sings.")
    other = curator.has(sales, "The lark sings.", "lark.md")
    curator.ok("DELETE", f"/v1/documents/{doc}")
    # At once, as far as anyone can see.
    assert "nightingale" not in curator.found()
    shown = curator.get(f"/v1/documents/{doc}").json()
    assert (shown["status"], shown["text"]) == ("erasing", "")
    assert curator.get(f"/v1/documents/{doc}/original").status_code == 404
    levels.settle()
    assert curator.get(f"/v1/documents/{doc}").status_code == 404
    assert [d["external_id"] for d in _at_pipeline(levels, sales)] == [other]
    assert "lark" in curator.found()
    log = [(a.action, a.subject) for a in levels.rows(Audit) if a.subject == doc]
    assert log == [("document.added", doc), ("document.erased", doc)]


@filesystem_only
def test_erasing_is_tried_until_it_worked(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    doc = curator.has(sales, "The nightingale sings.")
    curator.ok("DELETE", f"/v1/documents/{doc}")
    with monkeypatch.context() as m:
        m.setattr("pipeline.api_routes.documents.erase_document_traces", _broken)
        for _ in range(3):
            assert levels.round() is True
    assert levels.rows(Document)
    levels.settle()
    assert levels.rows(Document) == [] and _at_pipeline(levels, sales) == []


def _broken(*_: Any, **__: Any) -> Any:
    raise OSError("disk full")


@filesystem_only
def test_a_document_arriving_in_a_space_being_erased(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    pipeline = levels.service.pipeline
    send = pipeline.send_file

    async def _slowly(*args: Any, **kwargs: Any) -> Any:
        # While it is on its way, someone removes the workspace.
        await levels.service.db.run(
            lambda s: setattr(s.get_one(Space, sales), "status", "erasing")
        )
        await levels.service.worker.round()
        assert await levels.service.db.run(lambda s: s.get(Space, sales)) is not None
        return await send(*args, **kwargs)

    monkeypatch.setattr(pipeline, "send_file", _slowly)
    project = _project(levels, sales)
    assert curator.add(sales, "The nightingale sings.").json()["status"] == "erasing"
    levels.settle()
    assert not [x for x in levels.rows() if x.id == sales]
    with levels.kb.as_kb_api():
        assert levels.kb.get("/documents", project=project).status_code == 404


# ---- search ----------------------------------------------------------------------------------


def test_one_search_over_every_space(
    levels: Levels, acme: str, curator: Person, sales: str
) -> None:
    levels.kb.result(levels.kb.text("s-1", "Shared nightingale."))
    ids = {
        space: curator.has(space, f"Nightingale {n}.", f"{n}.md")
        for n, space in enumerate((acme, sales, curator.private()))
    }
    answer = curator.ok("POST", "/v1/search", json={"query": "nightingale"})["results"]
    assert {r["space"]: r["document"] for r in answer} == ids
    assert {r["title"] for r in answer} == {"0.md", "1.md", "2.md"}
    assert set(answer[0]) >= {"text", "heading_path", "score", "space", "document", "title"}
    narrowed = curator.ok("POST", "/v1/search", json={"query": "x", "spaces": [sales, sales]})
    assert {r["space"] for r in narrowed["results"]} == {sales}

    # Shared projects only for those kb lets read them, and only when they want to.
    reader = levels.person("reader", "kb.viewer")
    levels.give(reader.sub, "kb.org_member", *levels.at())
    both = reader.ok("POST", "/v1/search", json={"query": "nightingale"})["results"]
    assert {(r["space"], r["project"]) for r in both} == {(acme, None), (None, "alpha")}
    assert "Shared" not in reader.found(shared=False)
    assert "Shared" not in curator.found()


@filesystem_only
def test_a_search_over_more_spaces_than_the_pipeline_takes(
    levels: Levels, acme: str, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    for n, space in enumerate((acme, sales, curator.private())):
        curator.has(space, f"Nightingale {n}.")
    monkeypatch.setattr(app_module, "SEARCH_MAX", 2)
    found = curator.found()
    assert all(f"Nightingale {n}" in found for n in range(3))
    few = curator.ok("POST", "/v1/search", json={"query": "nightingale", "top_k": 2})
    assert len(few["results"]) == 2


@filesystem_only
def test_a_search_of_nothing(levels: Levels, curator: Person, sales: str) -> None:
    assert curator.found() == ""  # no space has a document yet
    assert curator.found(spaces=[]) == ""
    assert curator.post("/v1/search", {"query": ""}).status_code == 422
