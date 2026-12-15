"""Activity (web/routers/activity.py): the log of AI, search and tool requests, for kb's
administrators alone; from the pipeline where there are no levels, through kb-api where there
are."""

from __future__ import annotations

import json
import re
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from tests import test_kb_api_extracting as ext
from tests.fake_id import FakeId
from tests.levels_support import Levels, Person, Screens
from tests.reading_support import call, turn
from tests.test_kb_api_extracting import CONTACT, FINISH, JANE, TENDER, _model, _read
from tests.web_support import login_as, web_client

_RUN = {
    "id": "job_1", "kind": "ingest", "status": "ok", "level": False,
    "started_at": "2026-12-14T10:00:00+00:00", "finished_at": "2026-12-14T10:00:02+00:00",
    "title": "notes.pdf", "project": "default", "doc_id": None, "actor": "usr_ann",
    "agent": None, "steps": 2, "input_tokens": 120, "output_tokens": 30, "cost_usd": 0.002,
    "currency": "USD", "duration_ms": 2000, "error": None,
}  # fmt: skip

_STEPS = [
    {"id": 1, "run_id": "job_1", "seq": 1, "kind": "llm", "name": "conversion", "status": "ok",
     "started_at": "2026-12-14T10:00:00+00:00", "duration_ms": 1500, "model": "a/model",
     "input_tokens": 120, "output_tokens": 30, "cost_usd": 0.002, "currency": "USD",
     "interaction_id": 7, "erased": False, "request_preview": None, "response_preview": None,
     "error": None},
    {"id": 2, "run_id": "job_1", "seq": 2, "kind": "check", "name": "security screen",
     "status": "ok", "started_at": "2026-12-14T10:00:01.500000+00:00", "duration_ms": 400,
     "model": None, "input_tokens": 0, "output_tokens": 0, "cost_usd": 0.0, "currency": None,
     "interaction_id": None, "erased": True, "request_preview": None,
     "response_preview": None, "error": None},
]  # fmt: skip

_RETENTION = {"retention_days": 90, "deployment_days": 90, "source": "deployment"}


class _Pipeline:
    """The pipeline's log as kb-ui reads it; records what it was asked."""

    def __init__(self) -> None:
        self.asked: list[dict[str, str]] = []
        self.puts: list[dict[str, Any]] = []

    def handle(self, request: httpx.Request) -> httpx.Response:
        path, method = request.url.path, request.method
        if path == "/traces/settings" and method == "PUT":
            body = json.loads(request.content)
            self.puts.append(body)
            days = body["retention_days"]
            return httpx.Response(
                200,
                json={**_RETENTION, "retention_days": days or 90,
                      "source": "deployment" if days is None else "console"},
            )  # fmt: skip
        if path == "/traces/settings":
            return httpx.Response(200, json=_RETENTION)
        if path == "/traces":
            self.asked.append(dict(request.url.params))
            return httpx.Response(
                200, json={"runs": [_RUN], "total": 1, "limit": 50, "offset": 0,
                           "kinds": ["ingest"]},
            )  # fmt: skip
        if path == "/traces/job_1":
            return httpx.Response(200, json={**_RUN, "steps_list": _STEPS})
        if path == "/traces/job_1/steps/1":
            interaction = {"id": 7, "purpose": "conversion", "model": "a/model",
                           "request_system": "SYSTEM-TEXT", "request_user": "USER-TEXT",
                           "response_text": "ANSWER-TEXT"}  # fmt: skip
            return httpx.Response(
                200,
                json={**_STEPS[0], "request": None, "response": None, "interaction": interaction},
            )
        if path == "/traces/job_1/steps/2":
            return httpx.Response(200, json={**_STEPS[1], "request": None, "response": None})
        if path.startswith("/traces"):
            return httpx.Response(404, json={"detail": "no such run"})
        return httpx.Response(200, json={})  # the rest of the pipeline: nothing in it


@pytest.fixture()
def fake() -> FakeId:
    return FakeId()


@pytest.fixture()
def pipe() -> _Pipeline:
    return _Pipeline()


@pytest.fixture()
def client(fake: FakeId, pipe: _Pipeline) -> Iterator[TestClient]:
    with web_client(fake, httpx.MockTransport(pipe.handle)) as c:
        yield c


_ROUTES = [
    ("GET", "/kb/activity"),
    ("GET", "/kb/activity/runs/job_1"),
    ("GET", "/kb/activity/runs/job_1/steps/1"),
    ("GET", "/kb/activity/of-call/7"),
    ("POST", "/kb/activity/retention"),
]


@pytest.mark.parametrize("role", ["viewer", "editor"])
@pytest.mark.parametrize(("method", "path"), _ROUTES)
def test_activity_is_for_admins_alone(
    client: TestClient, fake: FakeId, pipe: _Pipeline, role: str, method: str, path: str
) -> None:
    # The runs hold what documents and entries say, of private spaces too.
    login_as(client, fake, role)
    r = client.request(method, path, data={"days": "30"}, follow_redirects=False)
    assert r.status_code == 403, (method, path, r.status_code)
    assert pipe.asked == [] and pipe.puts == []


def test_the_menu_offers_activity_to_admins(client: TestClient, fake: FakeId) -> None:
    login_as(client, fake, "editor")
    assert 'href="/kb/activity"' not in client.get("/kb/pipeline/jobs").text
    login_as(client, fake, "admin")
    assert 'href="/kb/activity"' in client.get("/kb/pipeline/jobs").text


def test_the_runs_with_their_filters(client: TestClient, fake: FakeId, pipe: _Pipeline) -> None:
    login_as(client, fake, "admin")
    page = client.get("/kb/activity").text
    assert "notes.pdf" in page and 'href="/kb/activity/runs/job_1"' in page
    assert "Runs are kept 90 days" in page and "KB_TRACE_RETENTION_DAYS" in page
    assert pipe.asked[-1] == {"limit": "50", "offset": "0"}  # no empty filters
    alone = client.get(
        "/kb/activity", params={"kind": "ingest", "words": "notes", "offset": "50"},
        headers={"HX-Request": "true"},
    )  # fmt: skip
    assert "notes.pdf" in alone.text and "<html" not in alone.text
    assert pipe.asked[-1] == {"kind": "ingest", "words": "notes", "limit": "50", "offset": "50"}
    assert "kind=ingest&amp;words=notes&amp;offset=0" in alone.text  # newer, filters kept


def test_a_run_and_its_steps(client: TestClient, fake: FakeId) -> None:
    login_as(client, fake, "admin")
    page = client.get("/kb/activity/runs/job_1").text
    assert "conversion" in page and "security screen" in page and "erased" in page
    assert page.index("conversion") < page.index("security screen")
    assert 'hx-get="/kb/activity/runs/job_1/steps/1"' in page
    # Each bar starts where its step did: the second after the first's 1.5 of 2 seconds.
    assert "margin-left: 0.0%; width: 75.0%" in page
    assert "margin-left: 75.0%; width: 20.0%" in page
    step = client.get("/kb/activity/runs/job_1/steps/1").text
    assert "SYSTEM-TEXT" in step and "USER-TEXT" in step and "ANSWER-TEXT" in step
    blanked = client.get("/kb/activity/runs/job_1/steps/2").text
    assert "blanked when a document" in blanked
    assert client.get("/kb/activity/runs/nope").status_code == 404


def test_from_an_ai_call_to_its_run(client: TestClient, fake: FakeId, pipe: _Pipeline) -> None:
    login_as(client, fake, "admin")
    r = client.get("/kb/activity/of-call/7", follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"] == "/kb/activity/runs/job_1"
    assert pipe.asked[-1]["interaction_id"] == "7"


def test_how_long_the_log_is_kept(client: TestClient, fake: FakeId, pipe: _Pipeline) -> None:
    login_as(client, fake, "admin")
    shown = client.post("/kb/activity/retention", data={"days": "30"}).text
    assert pipe.puts == [{"retention_days": 30}] and "Runs are kept 30 days" in shown
    assert "Use the deployment" in shown
    client.post("/kb/activity/retention", data={"days": "", "deployment": "1"})
    assert pipe.puts[-1] == {"retention_days": None}
    refused = client.post("/kb/activity/retention", data={"days": "0"}).text
    assert "from 1 to 3650" in refused and len(pipe.puts) == 2


# ---- with levels: through kb-api --------------------------------------------------------------

acme, curator, sales, kinds = ext.acme, ext.curator, ext.sales, ext.kinds


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_kbs_admin_reads_a_spaces_reading(
    screens: Screens, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(turn(call("find_entries", query="Jane Doe")), turn(TENDER, JANE, CONTACT), turn(FINISH))
    doc = _read(curator, sales, levels)
    screens.sign_in(curator)  # no kb role: no Activity, and no way to the run
    assert screens.browser.get("/kb/activity").status_code == 403
    shown = screens.page(f"/documents/{doc}")
    assert "Found in it" in shown and "/kb/activity/runs/" not in shown

    admin = levels.person("admin", "kb.admin")
    screens.sign_in(admin)
    page = screens.browser.get("/kb/activity")
    assert page.status_code == 200, page.text
    (run,) = re.findall(r'href="/kb/activity/runs/(ext_\w+)">tender.md<', page.text)
    steps = screens.browser.get(f"/kb/activity/runs/{run}").text
    for name in ("entry_extraction", "find_entries", "put_entry", "saved", "made: Jane Doe"):
        assert name in steps
    (first, *_) = re.findall(rf'hx-get="/kb/activity/runs/{run}/steps/(\d+)"', steps)
    step = screens.browser.get(f"/kb/activity/runs/{run}/steps/{first}").text
    assert "System prompt" in step and "tender.md" in step
