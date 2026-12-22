"""How kb-api has a document read: the same options in every space and in both modes, Advanced
converting by AI, what is private going to an AI provider only when its owner asks, web pages
read in Advanced mode too, and the switch that keeps a document out of the vector store."""

from __future__ import annotations

from typing import Any

import pytest

from tests.levels_support import Levels, Person

filesystem_only = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
PAGE = b"<html><body><p>A web page about barley.</p></body></html>"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def sent(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> list[tuple[str, dict[str, Any]]]:
    """What kb-api sends the pipeline to ingest: the path and its form or body."""
    asked: list[tuple[str, dict[str, Any]]] = []
    pipeline = levels.service.pipeline
    call = pipeline._call

    async def _spy(method: str, path: str, **kwargs: Any) -> Any:
        if path.startswith("/ingest/"):
            asked.append((path, dict(kwargs.get("data") or kwargs.get("json") or {})))
        return await call(method, path, **kwargs)

    monkeypatch.setattr(pipeline, "_call", _spy)
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: PAGE)
    return asked


def _page(person: Person, space: str, **body: Any) -> Any:
    return person.call(
        "POST", f"/v1/spaces/{space}/pages", json={"url": "https://example.com/", **body}
    )


def _code(r: Any) -> tuple[int, str]:
    return r.status_code, r.json()["error"]["code"]


@filesystem_only
def test_every_space_offers_the_options(
    levels: Levels, curator: Person, sales: str, sent: list[tuple[str, dict[str, Any]]]
) -> None:
    options = {"doc_type": "regulation", "validate_language": "false", "json_convert": "false"}
    for space in (sales, curator.private()):
        r = curator.add(space, "Words.", "a.md", **options)
        assert r.status_code == 202, r.text
        assert _page(curator, space, doc_type="article", validate_language="true").is_success
    levels.settle()
    files = [form for path, form in sent if path == "/ingest/file"]
    pages = [body for path, body in sent if path == "/ingest/url"]
    assert [(f["doc_type"], f["validate_language"], f["json_convert"]) for f in files] == [
        ("regulation", "false", "false")
    ] * 2
    assert [(p["doc_type"], p["validate_language"]) for p in pages] == [("article", True)] * 2
    # Not given, the pipeline's own defaults: nothing is sent for them.
    assert curator.add(sales, "Words.", "b.md").status_code == 202
    assert not {"doc_type", "llm_convert", "json_convert", "vectors"} & set(sent[-1][1])


@filesystem_only
def test_advanced_mode_converts_by_ai(
    curator: Person, sales: str, sent: list[tuple[str, dict[str, Any]]]
) -> None:
    refused = curator.add(sales, "Words.", "a.md", mode="advanced", llm_convert="false")
    assert _code(refused) == (422, "ai_needed")
    assert _code(_page(curator, sales, mode="advanced", llm_convert="false")) == (422, "ai_needed")
    assert not sent
    for name, given in (("a.md", {}), ("b.md", {"llm_convert": "auto"}),
                        ("c.md", {"llm_convert": "true"})):  # fmt: skip
        r = curator.add(sales, "Words.", name, mode="advanced", **given)
        assert r.status_code == 202, r.text
    assert [form["llm_convert"] for _path, form in sent] == ["true"] * 3
    # In Basic mode it is the sender's choice.
    assert curator.add(sales, "Words.", "d.md", llm_convert="false").status_code == 202
    assert sent[-1][1]["llm_convert"] == "false"


@filesystem_only
def test_what_is_private_goes_to_ai_only_when_its_owner_asks(
    levels: Levels, curator: Person, sent: list[tuple[str, dict[str, Any]]]
) -> None:
    own = curator.private()
    assert curator.add(own, "Words.", "a.md").status_code == 202
    assert curator.add(own, "Words.", "b.md", llm_convert="auto").status_code == 202
    assert curator.add(own, "Words.", "c.md", llm_convert="true").status_code == 202
    assert curator.add(own, "Words.", "d.md", mode="advanced").status_code == 202
    assert _page(curator, own).is_success
    levels.settle()
    assert _page(curator, own, llm_convert="true", replace=True).is_success
    told = [(form["no_ai"], form.get("llm_convert")) for _path, form in sent]
    assert told == [
        ("true", None), ("true", None), ("false", "true"), ("false", "true"),
        (True, None), (False, True),
    ]  # fmt: skip


@filesystem_only
def test_a_web_page_is_read_for_entries_in_advanced_mode(
    levels: Levels, curator: Person, sales: str, sent: list[tuple[str, dict[str, Any]]]
) -> None:
    r = _page(curator, sales, mode="advanced")
    assert r.status_code == 202, r.text
    assert r.json()["mode"] == "advanced"
    assert sent[-1][1]["llm_convert"] is True
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{r.json()['id']}")
    assert shown["mode"] == "advanced" and shown["extraction"] is not None
    # Where the policy has no Advanced mode, a page is refused it as a file is.
    curator.ok("PATCH", f"/v1/spaces/{sales}/policy", json={"advanced": False})
    other = {"url": "https://example.com/other", "mode": "advanced"}
    assert _code(curator.call("POST", f"/v1/spaces/{sales}/pages", json=other)) == (
        422, "not_here",
    )  # fmt: skip


@filesystem_only
def test_a_document_kept_out_of_the_vector_store(
    levels: Levels, curator: Person, sales: str, sent: list[tuple[str, dict[str, Any]]]
) -> None:
    r = curator.add(sales, "The nightingale sings.", "birds.md", vectors="false")
    assert r.status_code == 202, r.text
    assert sent[-1][1]["vectors"] == "false"
    assert _page(curator, sales, vectors=False).is_success
    assert sent[-1][1]["vectors"] is False
    levels.settle()
    shown = curator.ok("GET", f"/v1/documents/{r.json()['id']}")
    assert shown["status"] == "ok" and shown["vectors"] is False
    listed = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert [d["vectors"] for d in listed] == [False, False]
    # Replaced without the switch, it has vectors again.
    again = curator.add(sales, "The lark sings.", "birds.md", replace="true")
    assert again.status_code == 202 and "vectors" not in sent[-1][1]
    levels.settle()
    assert curator.ok("GET", f"/v1/documents/{r.json()['id']}")["vectors"] is True
