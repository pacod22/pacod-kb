"""Test readings: a kb admin reads a document with the reading agent's dev version, and nothing
is saved (kb_api/extracting.py, the pipeline's /extract with ``test``)."""

from __future__ import annotations

import re
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from sqlalchemy import select

from kb_api.db import Document, Entry, EntrySource, Extraction
from pipeline import api
from pipeline.agents import store
from tests import test_kb_api_extracting as readings
from tests.levels_support import Levels, Person, Screens, Through
from tests.pipeline_support import KEY
from tests.test_kb_api_extracting import COMPLETE, GOOD, TEXT, _cell, _doc, _model, _proposal, _read
from tests.test_kb_api_extracting import _tender as tender
from tests.test_reading_agent import SONNET, _graph
from tests.web_support import web_client

acme, curator, sales, kinds = readings.acme, readings.curator, readings.sales, readings.kinds

# Another tender than the one the document's own reading made, in the document's words.
LACKING = _proposal(tender(_cell("value", "120000 EUR"), title="Garden"))
GARDEN = _proposal(
    tender(
        _cell("deadline", "2026-03-31"),
        _cell("value", "120000 EUR"),
        _cell("contacts", "Jane Doe"),
        title="Garden",
    )
)


def _dev(model: str) -> dict[str, Any]:
    """The draft, with *model*, deployed to dev."""
    ledger = api._ledger_factory
    revision = store.reader(ledger)["revision"]
    store.save_draft(ledger, _graph(draft={"model": model}), revision, actor="usr_admin")
    dev: dict[str, Any] = store.deploy_dev(ledger, actor="usr_admin")["dev"]
    return dev


def _test(person: Person, doc: str) -> Any:
    return person.call("POST", f"/v1/documents/{doc}/extract", json={"test": True})


def _run_kind(run_id: str) -> str:
    from pipeline.db_models import TraceRun

    with api._ledger_factory() as s:
        return str(s.get_one(TraceRun, run_id).kind)


def test_a_test_reading_runs_the_dev_version_and_saves_nothing(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(GOOD, COMPLETE)
    doc = _read(curator, sales, levels)
    real = _doc(curator, doc)["extraction"]
    assert real["status"] == "done" and real["test"] is False
    levels.give(curator.sub, "kb.admin")

    # Nothing deployed to dev yet: the test says so, and runs nothing.
    gw = _model(GOOD, COMPLETE)
    started = _test(curator, doc)
    assert started.status_code == 202, started.text
    assert started.json()["test_reading"]["status"] == "waiting"
    levels.settle()
    failed = _doc(curator, doc)["test_reading"]
    assert failed["status"] == "failed" and "no dev version" in failed["error"]
    assert gw.calls == []

    dev = _dev("b/model-b")
    before = (len(levels.rows(Entry)), len(levels.rows(EntrySource)))
    gw = _model(LACKING, COMPLETE, GARDEN, COMPLETE)
    taken = gw.complete

    def complete(**kwargs: Any) -> Any:
        # Another dev version while the test runs: the test keeps to the one it began with.
        if len(gw.calls) == 1:
            _dev("c/model-c")
        return taken(**kwargs)

    gw.complete = complete  # type: ignore[method-assign]
    assert _test(curator, doc).status_code == 202
    levels.settle()

    assert [c["model"] for c in gw.calls] == ["b/model-b"] * 4  # two rounds
    told = _doc(curator, doc)
    tested = told["test_reading"]
    assert tested["status"] == "done" and tested["test"] is True and tested["round"] == 2
    report = tested["report"]
    assert report["test"] is True
    (garden,) = report["entries"]
    assert (garden["title"], garden["what"], garden["entry"]) == ("Garden", "add", None)
    # Nothing was saved, and the document's own reading is as it was.
    assert (len(levels.rows(Entry)), len(levels.rows(EntrySource))) == before
    assert "Garden" not in {e.title for e in levels.rows(Entry)}
    assert told["extraction"]["id"] == real["id"] and told["extraction"] == real
    x = next(x for x in levels.rows(Extraction) if x.test)
    assert x.agent_version_id == dev["id"]
    assert _run_kind(x.id) == "reading_test" and _run_kind(real["id"]) == "entry_reading"

    # Reading it for real again leaves the test, and the test is not the document's reading.
    _model(GOOD, COMPLETE)
    assert curator.call("POST", f"/v1/documents/{doc}/extract").status_code == 202
    levels.settle()
    told = _doc(curator, doc)
    assert told["test_reading"]["id"] == tested["id"]
    assert told["extraction"]["id"] != real["id"] and told["extraction"]["test"] is False
    listed = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert [d["read_for_entries"]["test"] for d in listed] == [False]


def test_a_test_reading_is_a_kb_admins_who_may_save_there(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(GOOD, COMPLETE)
    doc = _read(curator, sales, levels)
    _dev(SONNET)
    # A curator who is no kb admin: not theirs to test, nor to see.
    assert _test(curator, doc).status_code == 403
    assert _doc(curator, doc)["test_reading"] is None
    # A kb admin who may not save in the workspace: it is not there for them.
    admin = levels.person("admin", "kb.admin")
    assert _test(admin, doc).status_code == 404
    assert not any(x.test for x in levels.rows(Extraction))

    # The test leaves the file's mode as it was.
    levels.give(curator.sub, "kb.admin")
    r = curator.add(sales, TEXT, "basic.md", mode="basic")
    levels.settle()
    basic = str(r.json()["id"])
    _model(GARDEN, COMPLETE)
    assert _test(curator, basic).status_code == 202
    levels.settle()
    assert _doc(curator, basic)["test_reading"]["status"] == "done"
    with levels.service.db.session() as s:
        assert s.get_one(Document, basic).mode == "basic"

    # A test whose starter is no longer a kb admin stops at its next step.
    _model(GARDEN, COMPLETE)
    assert _test(curator, basic).status_code == 202
    with levels.service.db.session() as s:
        query = select(Extraction).where(Extraction.document_id == basic, Extraction.test)
        test_id = s.scalars(query).one().id
    levels.heard(levels.fake.unbind(curator.sub))
    levels.give(curator.sub, "kb.org_curator", *levels.at())  # a curator still, no kb admin
    levels.settle()
    with levels.service.db.session() as s:
        stopped = s.get_one(Extraction, test_id)
    assert stopped.status == "failed"


def test_a_private_file_added_in_basic_mode_is_not_tested(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    levels.give(curator.sub, "kb.admin")
    _dev(SONNET)
    (organisation,) = curator.ok("GET", "/v1/spaces")["organisations"]
    private = organisation["private"]["id"]
    r = curator.add(private, "My own notes.", "mine.md", mode="basic")
    levels.settle()
    refused = _test(curator, str(r.json()["id"]))
    assert refused.status_code == 422 and "private_basic" in refused.text


# ---- the Agent editor's Test tab ---------------------------------------------------------


@pytest.fixture()
def editor(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> Iterator[Screens]:
    """kb-ui over kb-api and the pipeline both."""
    from pipeline.api_routes import agents
    from web.app import app as web_app

    # The fake model behind the pipeline lists no models: the editor checks none.
    monkeypatch.setattr(agents, "_gateway_model_rows", lambda _gateway: [])
    monkeypatch.setenv("KB_API_URL", "http://kb-api.test")
    monkeypatch.setenv("PIPELINE_API_SECRET", KEY["X-API-Key"])
    web_app.state.kb_api_transport = Through(levels.client)
    try:
        with web_client(levels.fake, httpx.ASGITransport(app=api.app)) as browser:
            yield Screens(levels, browser)
    finally:
        del web_app.state.kb_api_transport


def test_an_admin_tests_the_dev_version_from_the_editor(
    editor: Screens, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(GOOD, COMPLETE)
    doc = _read(curator, sales, levels)
    levels.give(curator.sub, "kb.admin")
    editor.sign_in(curator)
    browser = editor.browser

    page = browser.get("/kb/agents/reader", params={"tab": "test"}).text
    assert f'<option value="{sales}" >Acme / Sales</option>' in page
    assert "There is no dev version to test yet" in page
    _dev("b/model-b")
    chosen = {"tab": "test", "space": sales, "document": doc}
    page = browser.get("/kb/agents/reader", params=chosen).text
    assert f'<option value="{doc}" selected>tender.md</option>' in page
    assert "This document has not been tested yet." in page
    (run,) = re.findall(r'<button class="btn btn-sm btn-primary" type="submit" >.*?</button>', page)
    assert run.endswith("Run a test reading</button>")

    gw = _model(GARDEN, COMPLETE)
    form = {"space": sales, "document": doc}
    started = browser.post("/kb/agents/reader/test", data=form, headers={"HX-Request": "true"})
    assert "The test reading has begun" in started.text
    assert started.text.lstrip().startswith('<div id="agent-test"')  # the tab alone: edits stay
    (polling,) = re.findall(r'<div id="test-result"[^>]*>', started.text)
    assert 'hx-target="this"' in polling and "/kb/agents/reader/test/result?" in polling
    levels.settle()
    assert [c["model"] for c in gw.calls] == ["b/model-b"] * 2

    result = browser.get("/kb/agents/reader/test/result", params=form).text
    assert "hx-trigger" not in result  # done: no more asking
    assert "nothing was saved; this is what would have been" in result
    assert '<td data-label="Entry" class="break">Garden</td>' in result
    assert "would be made" in result and "1 round, " in result
    assert "Garden" not in {e.title for e in levels.rows(Entry)}


def test_the_assistant_is_told_the_installations_types(editor: Screens, levels: Levels) -> None:
    root = levels.person("root", "id.admin")
    about = "Where a finding comes from."
    source = {"name": "Source", "plural": "Sources", "about": about}
    made = root.ok("POST", "/v1/types", json=source)
    admin = levels.person("kbadmin", "kb.admin")  # kb's administrator, not pacod-id's
    editor.sign_in(admin)

    gw = _model({"fields": {"prompt": None, "type_instructions": []}, "notes": "Nothing."})
    form = {"revision": "1", "assist_instruction": "Mind the sources."}
    told = editor.browser.post(
        "/kb/agents/reader/assist/draft", data=form, headers={"HX-Request": "true"}
    )
    assert told.status_code == 200, told.text
    (call,) = gw.calls
    assert f"- `{made['key']}`: Sources. {about}" in call["user"]
