"""The Agent editor in kb-ui (web/routers/agents.py), over the pipeline's own routes."""

from __future__ import annotations

import re
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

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


def test_an_admin_sets_steps_and_publishes_them(ui: tuple[TestClient, FakeId]) -> None:
    client, fake = ui
    admin = login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader", params={"step": "draft"})
    assert page.status_code == 200, page.text
    assert 'href="/kb/agents/reader"' in page.text  # in the sidebar
    assert "<h2>Finding entries</h2>" in page.text and _revision(page.text) == 1
    assert "Otherwise inherited: the text in AI Management&#39;s Prompts" in page.text
    assert "The draft reads as the published version does." in page.text
    # The live check fills its own place, not the editor the form's saves redraw.
    (check,) = re.findall(r'<div id="step-check"[^>]*>', page.text)
    assert 'hx-target="this"' in check and 'hx-include="closest form"' in check

    # One page, two saves: the editor is drawn again with the revision the draft has now.
    form = {
        "revision": "1",
        "o_max_tokens": "on", "v_max_tokens": " 9000 ",
        "v_model": "",  # not set here: inherited
        "o_prompt": "on", "v_prompt": "Read it.\r\nThen check it.",
        "o_type_instructions": "on",
        "k_type_instructions": ["tenders", "", ""],
        "t_type_instructions": ["The deadline is the closing date.", "", "left out"],
    }  # fmt: skip
    saved = client.post("/kb/agents/reader/steps/draft", data=form, headers=HX)
    assert "Saved." in saved.text and _revision(saved.text) == 2
    assert _node("draft")["config"] == {
        "max_tokens": 9000,
        "prompt": "Read it.\nThen check it.",
        "type_instructions": {"tenders": "The deadline is the closing date."},
    }
    loop = {"revision": "2", "o_stop_when_unchanged": "on"}  # its box unticked: no
    saved = client.post("/kb/agents/reader/steps/loop", data=loop, headers=HX)
    assert "Saved." in saved.text and _revision(saved.text) == 3
    assert _node("loop")["config"] == {"stop_when_unchanged": False}
    route = {"revision": "3", "enabled": "on"}
    saved = client.post("/kb/agents/reader/steps/route", data=route, headers=HX)
    assert _revision(saved.text) == 4 and _node("route")["enabled"] is True
    assert "Publishing the draft would change:" in saved.text
    assert "<li>Picking the types: turned on</li>" in saved.text
    assert "<li>Finding entries: Instructions: changed</li>" in saved.text
    assert "Rounds: Stop when a round leaves the same problems: yes → no" in saved.text

    # A tab left open on an older draft changes nothing, and says so.
    stale = client.post("/kb/agents/reader/steps/draft", data={"revision": "1"}, headers=HX)
    assert "changed meanwhile" in stale.text and _revision(stale.text) == 4
    assert _node("draft")["config"]["max_tokens"] == 9000
    stale = client.post("/kb/agents/reader/publish", data={"revision": "3"}, headers=HX)
    assert "changed meanwhile" in stale.text
    assert store.reader(api._ledger_factory)["published"]["number"] == 1

    published = client.post(
        "/kb/agents/reader/publish", data={"revision": "4", "note": "Tenders first"}, headers=HX
    )
    assert "Published as v2: readings from now on run it." in published.text
    assert "The draft reads as the published version does." in published.text
    dev = client.post("/kb/agents/reader/deploy-dev", data={"revision": "4"}, headers=HX)
    assert "Deployed to dev as v3." in dev.text

    versions = client.get("/kb/agents/reader", params={"tab": "versions"}).text
    assert "Tenders first" in versions and '<span class="badge good">published</span>' in versions
    assert versions.count("Roll back to it") == 1  # v1: the one release not published
    log = store.deployments(api._ledger_factory)
    assert [(d["action"], d["by"]) for d in log[:2]] == [("deploy_dev", admin), ("publish", admin)]

    v1 = store.versions(api._ledger_factory)[-1]["id"]
    back = client.post("/kb/agents/reader/rollback", data={"version_id": v1}, headers=HX)
    assert "Rolled back: readings from now on run v1." in back.text
    loaded = client.post(
        "/kb/agents/reader/load", data={"version_id": v1, "revision": "4"}, headers=HX
    )
    assert "The draft is now a copy of that version." in loaded.text
    assert _node("draft")["config"] == {} and _revision(loaded.text) == 5
    again = client.post("/kb/agents/reader/adopt", data={"revision": "5"}, headers=HX)
    assert "sets nothing of its own any more" in again.text


def test_a_step_is_checked_as_it_is_typed_and_errors_keep_it_in(
    ui: tuple[TestClient, FakeId],
) -> None:
    client, fake = ui
    login_as(client, fake, "admin")
    form = {"revision": "1", "o_max_rounds": "on", "v_max_rounds": "99"}
    checked = client.post("/kb/agents/reader/check/loop", data=form, headers=HX)
    assert "Rounds: Rounds, at most: Input should be" in checked.text
    assert "notice bad" in checked.text
    assert store.reader(api._ledger_factory)["revision"] == 1  # a check saves nothing
    fine = client.post("/kb/agents/reader/check/loop", data={"revision": "1"}, headers=HX)
    assert "Nothing wrong with the settings as they are now." in fine.text

    saved = client.post("/kb/agents/reader/steps/loop", data=form, headers=HX)
    assert "Saved, with errors to fix before it can go out." in saved.text
    assert '<span class="badge bad">1 error</span>' in saved.text
    assert "The draft has errors" in saved.text
    refused = client.post("/kb/agents/reader/publish", data={"revision": "2"}, headers=HX)
    assert "notice bad" in refused.text and "Rounds, at most: " in refused.text
    assert store.reader(api._ledger_factory)["published"]["number"] == 1


@pytest.mark.parametrize("role", ["editor", "viewer"])
def test_the_editor_is_for_admins_alone(ui: tuple[TestClient, FakeId], role: str) -> None:
    client, fake = ui
    login_as(client, fake, role)
    assert 'href="/kb/agents/reader"' not in client.get("/kb/pipeline/").text
    assert client.get("/kb/agents/reader", follow_redirects=False).status_code == 403
    result = "/kb/agents/reader/test/result?space=spc_x&document=doc_x"
    assert client.get(result, follow_redirects=False).status_code == 403
    for path, data in (
        ("/kb/agents/reader/steps/draft", {"revision": "1"}),
        ("/kb/agents/reader/check/draft", {"revision": "1"}),
        ("/kb/agents/reader/publish", {"revision": "1"}),
        ("/kb/agents/reader/deploy-dev", {"revision": "1"}),
        ("/kb/agents/reader/rollback", {"version_id": "1"}),
        ("/kb/agents/reader/load", {"version_id": "1", "revision": "1"}),
        ("/kb/agents/reader/adopt", {"revision": "1"}),
        ("/kb/agents/reader/test", {"space": "spc_x", "document": "doc_x"}),
        ("/kb/agents/reader/assist/draft", {"revision": "1", "assist_instruction": "x"}),
    ):
        r = client.post(path, data=data, follow_redirects=False)
        assert r.status_code == 403, (path, r.status_code)
    assert store.reader(api._ledger_factory)["revision"] == 1


def test_the_assistant_suggests_and_the_page_puts_it_in_the_form(
    ui: tuple[TestClient, FakeId], monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline.api_routes import agents
    from tests.test_extraction import FakeGateway, _completion

    monkeypatch.setattr(agents, "_gateway_model_rows", lambda _gateway: [])
    client, fake = ui
    login_as(client, fake, "admin")
    page = client.get("/kb/agents/reader", params={"step": "draft"}).text
    # Inside the step's form: a button with a target of its own, not a form.
    (ask,) = re.findall(r'<button[^>]*hx-post="/kb/agents/reader/assist/draft"[^>]*>', page)
    assert 'hx-target="#assist-result"' in ask and 'hx-include="closest form"' in ask
    assert "function agentUse(button)" in page
    no_texts = client.get("/kb/agents/reader", params={"step": "input"}).text
    assert "Ask the assistant" not in no_texts

    answer = {
        "fields": {
            "prompt": "Read <tenders> first.",
            "type_instructions": [{"key": "tenders", "text": "The deadline closes offers."}],
        },
        "notes": "Both.",
    }
    gw = FakeGateway(_completion(answer))
    api.app.state.gateway = gw
    form = {"revision": "1", "assist_instruction": "Mind the tenders."}
    told = client.post("/kb/agents/reader/assist/draft", data=form, headers=HX).text
    assert "Mind the tenders." in gw.calls[0]["user"]
    assert 'data-field="prompt" data-widget="prompt"' in told
    assert 'data-field="type_instructions" data-widget="type_map"' in told
    assert '<script type="application/json">"Read \\u003ctenders\\u003e first."</script>' in told
    assert "<li><code>tenders</code>: The deadline closes offers.</li>" in told
    assert "this call in Activity" in told
    assert store.reader(api._ledger_factory)["revision"] == 1  # a suggestion saves nothing

    unasked = client.post("/kb/agents/reader/assist/draft", data={"revision": "1"}, headers=HX)
    assert "Say what the assistant should write." in unasked.text
