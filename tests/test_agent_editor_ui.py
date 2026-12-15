"""The Agent editor in kb-ui (web/routers/agents.py), over the pipeline's own routes: laid out
and behaving as pacod-ap's, every capability edited in one form that Save keeps."""

from __future__ import annotations

import re
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from markupsafe import escape

from pipeline import api
from pipeline.agents import store
from tests.fake_id import FakeId
from tests.pipeline_support import KEY, Kb
from tests.web_support import login_as, web_client

HX = {"HX-Request": "true"}


@pytest.fixture()
def ui(kb: Kb, monkeypatch: pytest.MonkeyPatch) -> Iterator[tuple[TestClient, FakeId]]:
    """kb-ui, its pipeline the test's own."""
    monkeypatch.setenv("PIPELINE_API_SECRET", KEY["X-API-Key"])
    fake = FakeId()
    with web_client(fake, httpx.ASGITransport(app=api.app)) as client:
        yield client, fake


def _revision(html: str) -> int:
    (found,) = set(re.findall(r'name="revision" value="(\d+)"', html))
    return int(found)


def _node(node_id: str) -> dict[str, Any]:
    draft = store.reader(api._ledger_factory)["draft"]
    found: dict[str, Any] = next(n for n in draft["nodes"] if n["id"] == node_id)
    return found


def _shown(html: str, pane: str, step: str | None = None) -> bool:
    """Whether a pane of the side panel is shown (the others are hidden)."""
    at = f'data-agent-pane="{pane}"' + (f' data-agent-step="{step}"' if step is not None else "")
    (tag,) = re.findall(rf"<div class=\"agent-pane\" {at}[^>]*>", html)
    return " hidden" not in tag


def _published() -> int:
    number: int = store.reader(api._ledger_factory)["published"]["number"]
    return number


def test_an_admin_edits_capabilities_and_one_save_keeps_them(
    ui: tuple[TestClient, FakeId],
) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader", params={"step": "agent"})
    assert page.status_code == 200, page.text
    html = page.text
    assert 'href="/kb/agents/reader"' in html  # in the sidebar
    assert '<script src="/kb/static/agent-editor.js" defer></script>' in html
    assert "<h1>Reader</h1>" in html and _revision(html) == 1
    assert _shown(html, "step", "agent") and not _shown(html, "step", "budget")
    assert not _shown(html, "agent")
    assert '<h2 class="agent-step-title">The agent</h2>' in html
    # Every capability's settings are in the one form, each carrying its capability.
    for step in (
        "input", "agent", "read", "find_text", "find", "get", "working", "review", "decisions",
        "budget", "output",
    ):  # fmt: skip
        assert f'name="{step}.present" value="1"' in html
    # The live check posts the whole form, and swaps only what it names (out of band).
    (check,) = re.findall(r'<div hidden hx-post="/kb/agents/reader/check"[^>]*>', html)
    assert 'hx-trigger="agent-check from:#agent-draft delay:600ms"' in check
    assert 'hx-swap="none"' in check

    form = {
        "revision": "1", "view.step": "agent", "view.tab": "step",
        "agent.present": "1",
        "agent.o_max_tokens": "on", "agent.v_max_tokens": " 9000 ",
        "agent.v_model": "a/other",  # not set here: inherited
        "agent.o_prompt": "on", "agent.v_prompt": "Read it.\r\nThen check it.",
        "agent.o_type_instructions": "on",
        "agent.k_type_instructions": ["tenders", "", ""],
        "agent.t_type_instructions": ["The deadline is the closing date.", "", "left out"],
        "agent.assist_instruction": "not a setting",
        "find.present": "1", "find.enabled": "on",
        "find.o_by_meaning": "on",  # its box unticked: no
        "budget.present": "1", "budget.o_max_cost": "on", "budget.v_max_cost": "2.5",
        "read.present": "1",  # its switch off
    }  # fmt: skip
    review = _node("review")
    saved = client.post("/kb/agents/reader/save", data=form, headers=HX)
    assert "Draft saved." in saved.text and _revision(saved.text) == 2
    assert _node("agent")["config"] == {
        "max_tokens": 9000,
        "prompt": "Read it.\nThen check it.",
        "type_instructions": {"tenders": "The deadline is the closing date."},
    }
    assert _node("find")["config"] == {"by_meaning": False} and _node("find")["enabled"]
    assert _node("budget")["config"] == {"max_cost": 2.5}
    assert _node("read")["enabled"] is False
    assert _node("review") == review  # not in the form: as it was
    # Drawn again as it was open, with the revision the draft has now.
    assert _shown(saved.text, "step", "agent")
    assert '<span class="agent-pill own">set here</span>' in saved.text
    assert "Publishing the draft would change:" in saved.text
    assert "<li>Reading on: turned off</li>" in saved.text
    assert "<li>The agent: Instructions: changed</li>" in saved.text
    assert "Searching the knowledge base: Search by meaning too, not only by words: on → off" in (
        saved.text
    )
    assert "Budget: Cost of a reading in USD, at most: 1.0 → 2.5" in saved.text

    # A form that carries no step (an older page, a bare post) changes none of them, and a
    # form that changes nothing saves nothing: the revision stays.
    before = store.reader(api._ledger_factory)["draft"]["nodes"]
    same = client.post("/kb/agents/reader/save", data={"revision": "2"}, headers=HX)
    assert "Nothing to save: the draft is as it was." in same.text and _revision(same.text) == 2
    assert store.reader(api._ledger_factory)["draft"]["nodes"] == before

    # A tab left open on an older draft changes nothing, and says so.
    stale = {"revision": "1", "agent.present": "1"}
    refused = client.post("/kb/agents/reader/save", data=stale, headers=HX)
    assert "changed meanwhile" in refused.text and '<div class="agent-banner bad"' in refused.text
    assert _node("agent")["config"]["max_tokens"] == 9000


def test_deploy_and_publish_save_the_form_first(ui: tuple[TestClient, FakeId]) -> None:
    client, fake = ui
    admin = login_as(client, fake, "admin")
    edited = {"revision": "1", "agent.present": "1"}
    edited.update({"agent.o_max_tokens": "on", "agent.v_max_tokens": "7000"})
    dev = client.post("/kb/agents/reader/deploy-dev", data=edited, headers=HX)
    assert re.search(r"Saved and deployed to dev as v\d+\.", dev.text), dev.text
    assert _node("agent")["config"] == {"max_tokens": 7000} and _revision(dev.text) == 2
    again = client.post("/kb/agents/reader/deploy-dev", data={"revision": "2"}, headers=HX)
    assert re.search(r"Deployed to dev as v\d+\.", again.text) and _revision(again.text) == 2

    named = {"revision": "2", "meta.present": "1", "meta.name": "Reader of tenders"}
    named.update({"meta.description": "", "note": "Tenders first"})
    stale = client.post("/kb/agents/reader/publish", data={**named, "revision": "1"}, headers=HX)
    assert "changed meanwhile" in stale.text and _published() == 1
    published = client.post("/kb/agents/reader/publish", data=named, headers=HX)
    assert re.search(r"Saved and published as v\d+: readings from now on run it\.", published.text)
    assert "<h1>Reader of tenders</h1>" in published.text
    assert "The draft reads as the published version does." in published.text
    log = store.deployments(api._ledger_factory)
    actions = [(d["action"], d["by"]) for d in log[:3]]
    assert actions == [("publish", admin), ("deploy_dev", admin), ("deploy_dev", admin)]

    versions = client.get("/kb/agents/reader", params={"tab": "versions"}).text
    assert _shown(versions, "versions") and "Tenders first" in versions
    assert '<span class="agent-state good">PROD</span>' in versions
    assert versions.count("Roll back</button>") == 1  # v1: the one release not published
    pane = client.get("/kb/agents/reader/versions").text
    assert pane.startswith('<div id="agent-versions"') or '<div id="agent-versions"' in pane
    assert "Deployment log" in pane and "Tenders first" in pane

    v1 = store.versions(api._ledger_factory)[-1]["id"]
    back = client.post("/kb/agents/reader/rollback", data={"version_id": v1}, headers=HX)
    assert "Rolled back: readings from now on run v1." in back.text
    assert _shown(back.text, "versions")
    revision = _revision(back.text)
    loaded = client.post(
        "/kb/agents/reader/load", data={"version_id": v1, "revision": revision}, headers=HX
    )
    assert "The draft is now a copy of that version." in loaded.text
    assert _node("agent")["config"] == {}
    again = client.post(
        "/kb/agents/reader/adopt", data={"revision": _revision(loaded.text)}, headers=HX
    )
    assert "sets nothing of its own any more" in again.text and _shown(again.text, "agent")


def test_a_name_alone_is_a_change_publishing_would_make(ui: tuple[TestClient, FakeId]) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader", params={"tab": "agent"}).text
    assert _shown(page, "agent") and not _shown(page, "step", "")
    assert 'name="meta.name" maxlength="100" value="Reader"' in page
    named = {"revision": "1", "view.tab": "agent", "meta.present": "1"}
    named.update({"meta.name": " Reader of tenders ", "meta.description": "Tenders.\r\nOnly."})
    saved = client.post("/kb/agents/reader/save", data=named, headers=HX).text
    meta = store.reader(api._ledger_factory)["draft"]["meta"]
    assert meta == {"name": "Reader of tenders", "description": "Tenders.\nOnly."}
    assert _shown(saved, "agent") and "<li>The agent&#39;s name: changed</li>" in saved
    assert "<li>The agent&#39;s description: changed</li>" in saved


def test_the_form_is_checked_unsaved_and_errors_keep_it_in(ui: tuple[TestClient, FakeId]) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    wrong = {"revision": "1", "budget.present": "1"}
    wrong.update({"budget.o_max_turns": "on", "budget.v_max_turns": "999"})
    checked = client.post("/kb/agents/reader/check", data=wrong, headers=HX).text
    (count,) = re.findall(r'<span id="agent-issue-count"[^>]*>', checked)
    assert 'data-errors="1"' in count and 'hx-swap-oob="true"' in count
    assert "1 error" in checked
    (field,) = re.findall(r'<p id="agent-issue-budget-max_turns"[^>]*>([^<]*)</p>', checked)
    assert "Turns of the model, at most: Input should be" in field
    assert '<span id="agent-node-issues-budget" class="agent-node-count bad"' in checked
    assert '<div id="agent-step-issues-budget" class="agent-step-issues" hx-swap-oob' in checked
    assert store.reader(api._ledger_factory)["revision"] == 1  # a check saves nothing
    fine = client.post("/kb/agents/reader/check", data={"revision": "1"}, headers=HX).text
    assert 'data-errors="0" hx-swap-oob="true"></span>' in fine
    assert (
        '<p id="agent-issue-budget-max_turns" class="agent-field-issue" hx-swap-oob="true"></p>'
        in fine
    )

    saved = client.post("/kb/agents/reader/save", data=wrong, headers=HX).text
    assert "Saved, with errors to fix before it can go out." in saved
    assert re.search(r'id="agent-issue-count" class="agent-count bad" data-errors="1"', saved)
    waiting = re.findall(r"<button[^>]*data-agent-needs-clean[^>]*>", saved)
    assert len(waiting) == 2 and all(" disabled" in b for b in waiting)  # Deploy, Publish
    assert "The draft has errors" in saved
    assert re.search(
        r'<p id="agent-issue-budget-max_turns"[^>]*>Budget: Turns of the model, at most: ', saved
    )
    refused = client.post("/kb/agents/reader/publish", data={"revision": "2"}, headers=HX).text
    assert '<div class="agent-banner bad"' in refused and "Turns of the model, at most: " in refused
    assert _published() == 1


def test_the_canvas_has_the_agent_amid_its_tools_and_its_settings_inherited_or_set(
    ui: tuple[TestClient, FakeId],
) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    html = client.get("/kb/agents/reader", params={"step": "agent"}).text
    # The canvas: a card per capability, coloured by its kind; the agent joined to each tool
    # and policy it uses as it sees fit, not a sequence of steps.
    for node, kind in (("agent", "generate"), ("find", "tool"), ("budget", "policy")):
        assert f'class="agent-node" data-agent-node="{node}" data-category="{kind}"' in html
    (edges,) = re.findall(r'<svg class="agent-edges".*?</svg>', html, re.S)
    assert edges.count('class="flow"') == 2  # the document, the agent, saving
    assert edges.count('class="uses"') == 8  # five tools; staging, decisions and the budget
    # Every tool is on at first; staging and the document cannot be off.
    assert 'data-agent-node="review" data-category="tool" data-enabled="true"' in html
    assert 'data-agent-toggle="review" aria-pressed="true"' in html
    assert 'data-agent-toggle="input"' not in html and 'data-agent-toggle="working"' not in html
    assert '<input type="checkbox" name="review.enabled" data-agent-enabled="review" checked>' in (
        html
    )
    # A fraction gets a keypad with a decimal point.
    assert re.search(r'name="decisions.v_auto" inputmode="decimal" value="0.8"', html)
    assert re.search(r'name="budget.v_max_turns" inputmode="numeric" value="60"', html)

    # A setting inherited: its value shown, with Override; the instructions are AI
    # Management's current text, which Override starts from.
    registry = TestClient(api.app).get("/agents/registry", headers=KEY).json()
    prompt = registry["prompts"]["reader_agent_system"]["value"]
    assert prompt and f'<pre class="agent-inherited-text" hidden>{escape(prompt)}</pre>' in html
    pane = html.split('data-agent-step="agent"', 1)[1].split('data-agent-pane="', 1)[0]
    (field,) = re.findall(r'<div class="agent-field" data-agent-field="prompt"[^>]*>', pane)
    assert 'data-own="false"' in field
    assert '<input type="checkbox" name="agent.o_prompt" data-agent-own hidden >' in html
    assert re.search(
        rf'name="agent.v_prompt"[^>]*>{re.escape(str(escape(prompt)))}</textarea>', html
    )
    assert "Show inherited instructions" in html
    # The second opinion's model and limit follow the agent's: an Override starts there.
    pane = html.split('data-agent-step="review"', 1)[1].split('data-agent-pane="', 1)[0]
    (chosen,) = re.findall(r'<select id="agent-review-model"[^>]*>.*?</select>', pane, re.S)
    (picked,) = re.findall(r'<option value="([^"]+)" selected>', chosen)
    agents = html.split('data-agent-step="agent"', 1)[1].split('data-agent-pane="', 1)[0]
    (theirs,) = re.findall(r'<select id="agent-agent-model"[^>]*>.*?</select>', agents, re.S)
    assert re.findall(r'<option value="([^"]+)" selected>', theirs) == [picked]
    (limit,) = re.findall(r'name="review.v_max_tokens" inputmode="numeric" value="(\d+)"', pane)
    (own,) = re.findall(r'name="agent.v_max_tokens" inputmode="numeric" value="(\d+)"', agents)
    assert limit == own
    assert "the agent&#39;s model" in pane and "the agent&#39;s limit" in pane
    assert '<option value="tenders">' not in html  # no kb-api here: no type keys offered


def test_the_assistant_writes_one_text_or_all_of_a_capability_s(
    ui: tuple[TestClient, FakeId], monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline.api_routes import agents
    from tests.reading_support import FakeGateway
    from tests.reading_support import answer as _completion

    monkeypatch.setattr(agents, "_gateway_model_rows", lambda _gateway: [])
    client, fake = ui
    login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader", params={"step": "agent"}).text
    # Inside the form: a button with a target of its own, not a form.
    (ask,) = re.findall(r'<button[^>]*hx-post="/kb/agents/reader/assist/agent"[^>]*>', page)
    assert 'hx-target="#agent-assist-agent"' in ask
    assert '<option value="">All its text fields</option>' in page
    assert '<option value="prompt">Instructions</option>' in page
    assert 'data-agent-aim="agent" data-field="prompt"' in page
    assert 'data-agent-assist="input"' not in page  # the document has no texts

    answer = {"fields": {"prompt": "Read <tenders> first."}, "notes": "One."}
    gw = FakeGateway(_completion(answer))
    api.app.state.gateway = gw
    form = {"revision": "1", "agent.present": "1", "agent.assist_field": "prompt"}
    form["agent.assist_instruction"] = "Mind the tenders."
    told = client.post("/kb/agents/reader/assist/agent", data=form, headers=HX).text
    assert "Mind the tenders." in gw.calls[0]["user"]
    schema = gw.calls[0]["response_format"]["json_schema"]["schema"]
    assert set(schema["properties"]["fields"]["properties"]) == {"prompt"}
    assert 'data-node="agent" data-field="prompt" data-widget="prompt"' in told
    assert '<script type="application/json">"Read \\u003ctenders\\u003e first."</script>' in told
    assert "data-agent-apply-all" not in told  # one text: no Apply all
    assert "this call in Activity" in told
    assert store.reader(api._ledger_factory)["revision"] == 1  # a suggestion saves nothing

    both = {
        "fields": {
            "prompt": "Read it.",
            "type_instructions": [{"key": "tenders", "text": "The deadline closes offers."}],
        },
        "notes": "Both.",
    }
    api.app.state.gateway = FakeGateway(_completion(both))
    bare = {"revision": "1", "assist_instruction": "Mind the tenders."}  # an older page's form
    told = client.post("/kb/agents/reader/assist/agent", data=bare, headers=HX).text
    assert 'data-field="type_instructions" data-widget="type_map"' in told
    assert "<li><code>tenders</code>: The deadline closes offers.</li>" in told
    assert "data-agent-apply-all" in told

    unasked = client.post("/kb/agents/reader/assist/agent", data={"revision": "1"}, headers=HX)
    assert "Say what the assistant should write." in unasked.text


def test_the_versions_and_test_tabs_are_drawn_when_opened(ui: tuple[TestClient, FakeId]) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader").text
    assert _shown(page, "agent")  # no step chosen: the agent's settings
    for pane in ("versions", "test"):
        assert re.search(rf'hx-get="/kb/agents/reader/{pane}" hx-trigger="intersect once"', page)
    test = client.get("/kb/agents/reader/test").text
    assert test.startswith('<div id="agent-test"') or '<div id="agent-test"' in test
    assert "Test readings need the spaces (kb-api)" in test
    inline = client.get("/kb/agents/reader", params={"tab": "test"}).text
    assert _shown(inline, "test") and "Test readings need the spaces (kb-api)" in inline


@pytest.mark.parametrize("role", ["editor", "viewer"])
def test_the_editor_is_for_admins_alone(ui: tuple[TestClient, FakeId], role: str) -> None:
    client, fake = ui
    login_as(client, fake, role)
    assert 'href="/kb/agents/reader"' not in client.get("/kb/pipeline/").text
    for path in (
        "/kb/agents/reader",
        "/kb/agents/reader/versions",
        "/kb/agents/reader/test",
        "/kb/agents/reader/test/result?space=spc_x&document=doc_x",
    ):
        assert client.get(path, follow_redirects=False).status_code == 403, path
    for path, data in (
        ("/kb/agents/reader/save", {"revision": "1", "agent.present": "1"}),
        ("/kb/agents/reader/check", {"revision": "1"}),
        ("/kb/agents/reader/publish", {"revision": "1"}),
        ("/kb/agents/reader/deploy-dev", {"revision": "1"}),
        ("/kb/agents/reader/rollback", {"version_id": "1"}),
        ("/kb/agents/reader/load", {"version_id": "1", "revision": "1"}),
        ("/kb/agents/reader/adopt", {"revision": "1"}),
        ("/kb/agents/reader/test", {"space": "spc_x", "document": "doc_x"}),
        ("/kb/agents/reader/assist/agent", {"revision": "1", "assist_instruction": "x"}),
    ):
        r = client.post(path, data=data, follow_redirects=False)
        assert r.status_code == 403, (path, r.status_code)
    assert store.reader(api._ledger_factory)["revision"] == 1
