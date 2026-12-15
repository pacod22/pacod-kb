"""The log of AI, search and tool requests (pipeline/tracing.py, pipeline/api_routes/traces.py)."""

from __future__ import annotations

import concurrent.futures
from datetime import UTC, datetime, timedelta
from typing import Any

from pipeline import api, tracing
from pipeline.doc_ids import external_doc_id
from pipeline.llm_management import log_ai_interaction
from tests.pipeline_support import Kb
from tests.reading_support import FakeGateway, answer, call, turn
from tests.test_reading_turn import TOOLS, TYPES

SECRET = "nightingale"


def _call(**kw: Any) -> int | None:
    base: dict[str, Any] = {
        "session_factory": api._ledger_factory,
        "provider": "anthropic/m",
        "model": "anthropic/m",
        "purpose": "document_conversion",
        "request_system": "system",
        "request_user": SECRET,
        "response_text": "answer",
        "input_tokens": 10,
        "output_tokens": 5,
        "cost_usd": 0.01,
        "currency": "USD",
        "duration_ms": 7,
    }
    return log_ai_interaction(**{**base, **kw})


def _runs(kb: Kb, **params: Any) -> dict[str, dict[str, Any]]:
    with kb.as_kb_api():
        return {r["id"]: r for r in kb.get("/traces", **params).json()["runs"]}


def _steps(kb: Kb, run_id: str) -> list[dict[str, Any]]:
    with kb.as_kb_api():
        r = kb.get(f"/traces/{run_id}")
        assert r.status_code == 200, r.text
        steps: list[dict[str, Any]] = r.json()["steps_list"]
        return steps


def _step(kb: Kb, run_id: str, step_id: int) -> dict[str, Any]:
    with kb.as_kb_api():
        found: dict[str, Any] = kb.get(f"/traces/{run_id}/steps/{step_id}").json()
        return found


# ---- runs and steps ---------------------------------------------------------------------------


def test_a_run_is_written_with_its_first_step(kb: Kb) -> None:
    with tracing.run_scope("run_quiet", "job"):
        pass
    with tracing.run_scope("run_busy", "job", title="busy"):
        _call()
        with tracing.step("check", "count", request={"n": 1}) as note:
            note.response = {"ok": True}
    runs = _runs(kb)
    assert "run_quiet" not in runs
    busy = runs["run_busy"]
    assert busy["status"] == "ok" and busy["steps"] == 2
    assert busy["input_tokens"] == 10 and busy["cost_usd"] == 0.01 and busy["currency"] == "USD"
    steps = _steps(kb, "run_busy")
    assert [(x["seq"], x["kind"], x["name"]) for x in steps] == [
        (1, "llm", "document_conversion"),
        (2, "check", "count"),
    ]
    llm = _step(kb, "run_busy", steps[0]["id"])
    assert llm["interaction"]["request_user"] == SECRET
    assert '"ok": true' in _step(kb, "run_busy", steps[1]["id"])["response"]


def test_a_failing_step_fails_its_run(kb: Kb) -> None:
    try:
        with tracing.run_scope("run_bad", "job"), tracing.step("tool", "broken"):
            raise ValueError("no luck")
    except ValueError:
        pass
    run = _runs(kb)["run_bad"]
    assert run["status"] == "error" and "no luck" in (run["error"] or "")
    (step,) = _steps(kb, "run_bad")
    assert step["status"] == "error" and "no luck" in step["error"]


def test_problems_found_or_a_refusal_do_not_fail_a_run(kb: Kb) -> None:
    # A reading whose checks found something to fix in each round, and that was then saved.
    with tracing.run_scope("ext_9", "entry_reading", level=True):
        _call(purpose="entry_extraction")
        with tracing.step("check", "quotes") as note:
            note.status = "problems"
    assert _runs(kb)["ext_9"]["status"] == "ok"
    checked = [
        {"kind": "check", "name": "trial save", "status": "problems"},
        {"kind": "decision", "name": "saved"},
    ]
    run = {"id": "ext_9", "kind": "entry_reading"}
    tracing.take_from_kb_api({"run": run, "steps": checked, "finish": True}, api._ledger_factory)
    # An AI agent's tool that refused what it was asked.
    refused = [{"kind": "tool", "name": "get", "status": "refused"}]
    run = {"id": "tool_9", "kind": "agent_tool"}
    tracing.take_from_kb_api({"run": run, "steps": refused, "finish": True}, api._ledger_factory)
    # What broke still fails its run: a failed reading, a tool that failed.
    for status in ("error", "failed"):
        broke = [{"kind": "decision", "name": status, "status": status}]
        run = {"id": f"bad_{status}", "kind": "agent_tool"}
        tracing.take_from_kb_api({"run": run, "steps": broke, "finish": True}, api._ledger_factory)
    runs = _runs(kb)
    assert [runs[x]["status"] for x in ("ext_9", "tool_9")] == ["ok", "ok"]
    assert [runs[x]["status"] for x in ("bad_error", "bad_failed")] == ["error", "error"]
    shown = [(x["name"], x["status"]) for x in _steps(kb, "ext_9")]
    assert shown[1:] == [("quotes", "problems"), ("trial save", "problems"), ("saved", "ok")]


def test_a_run_joined_again_continues_its_steps(kb: Kb) -> None:
    for _ in range(2):  # a reading's rounds are jobs of their own
        with tracing.run_scope("ext_1", "entry_reading", level=True):
            _call(purpose="entry_extraction")
    assert [x["seq"] for x in _steps(kb, "ext_1")] == [1, 2]
    assert _runs(kb)["ext_1"]["steps"] == 2


def test_a_jobs_model_calls_are_steps_of_its_run(kb: Kb) -> None:
    job_id = api._create_job("ingest_text", {"project": "alpha", "title": "Notes"})

    def runner(_job_id: str) -> None:
        _call(turn_id=_job_id)

    api._enqueue(runner, job_id)
    run = _runs(kb)[job_id]
    assert run["kind"] == "ingest" and run["title"] == "Notes" and run["project"] == "alpha"
    assert [x["kind"] for x in _steps(kb, job_id)] == ["llm"]


def test_a_scope_does_not_leak_into_another_thread(kb: Kb) -> None:
    with (
        tracing.run_scope("run_here", "job"),
        concurrent.futures.ThreadPoolExecutor(1) as pool,
    ):
        assert pool.submit(tracing.current).result() is None
        assert tracing.current() is not None


# ---- searches -------------------------------------------------------------------------------


def test_a_search_is_a_run_with_a_rag_step(kb: Kb) -> None:
    kb.result(kb.upload(f"# Birds\n\nThe {SECRET} sings.\n", project="main"))
    hits = kb.search(SECRET)
    assert hits
    (run,) = [r for r in kb.get("/traces").json()["runs"] if r["kind"] == "search"]
    assert run["title"] == SECRET and run["level"] is False
    (step,) = kb.get(f"/traces/{run['id']}").json()["steps_list"]
    assert step["kind"] == "rag"
    full = kb.get(f"/traces/{run['id']}/steps/{step['id']}").json()
    assert SECRET in full["request"] and hits[0]["source_id"] in full["response"]


def test_a_search_kb_api_names_a_run_for_joins_it(kb: Kb) -> None:
    kb.result(kb.upload("# Birds\n\nThe lark sings.\n", project="main"))
    headers = {**kb.key, "X-KB-Run": "tool_abc", "X-KB-Run-Kind": "agent_tool"}
    from tests.pipeline_support import LEVELS_KEY

    headers["X-API-Key"] = LEVELS_KEY["X-API-Key"]
    r = kb.client.post("/query", json={"query": "lark"}, headers=headers)
    assert r.status_code == 200, r.text
    run = _runs(kb)["tool_abc"]
    assert run["kind"] == "agent_tool" and run["level"] is True
    assert kb.get("/traces/tool_abc").status_code == 404  # not the ordinary key's


# ---- a reading for entries --------------------------------------------------------------------


def test_a_reading_is_one_run_under_its_own_id(kb: Kb) -> None:
    """A turn of the reader, with the second opinion it asked for in the turn before."""
    with kb.as_kb_api():
        doc_id = str(kb.result(kb.text("ent_1", "Jane Doe <jane@acme.example>"))["doc_id"])
    review = {"verdict": "complete", "issues": []}
    api.app.state.gateway = FakeGateway(answer(review), turn(call("finish", summary="Jane.")))
    opinion = {"name": "second_opinion", "arguments": "{}"}
    asked = {
        "role": "assistant",
        "content": None,
        "tool_calls": [{"id": "c1", "type": "function", "function": opinion}],
    }
    body = {
        "project": "alpha",
        "doc_id": doc_id,
        "file_name": "t.md",
        "types": TYPES,
        "tools": TOOLS,
        "turn": 2,
        "messages": [asked],
        "review": {"call_id": "c1", "focus": "", "staged": {"entries": [], "links": []}},
        "run_id": "ext_abc",
    }
    with kb.as_kb_api():
        r = kb.post("/reading/turn", body)
        assert r.status_code == 202, r.text
        job = kb.get(f"/jobs/{r.json()['job_id']}").json()
    assert job["status"] == "done", job
    steps = _steps(kb, "ext_abc")
    assert sorted((x["kind"], x["name"]) for x in steps) == [
        ("check", "second opinion"),
        ("llm", "entry_extraction"),
        ("llm", "entry_extraction"),
    ]
    check = next(x for x in steps if x["kind"] == "llm")
    opinion = _step(kb, "ext_abc", check["id"])["interaction"]
    assert "Jane Doe" in opinion["request_user"]  # the real prompt, not a placeholder
    with kb.as_kb_api():
        rows = kb.get("/ai-interactions", turn_id="ext_abc").json()["interactions"]
    assert {r["doc_id"] for r in rows} == {doc_id}
    usage = kb.get("/usage-events/turn/ext_abc").json()
    assert usage["totals"]["event_count"] == 2  # in the usage figures too


# ---- erasing ----------------------------------------------------------------------------------


def test_erasing_a_document_blanks_every_step_that_holds_it(kb: Kb) -> None:
    with kb.as_kb_api():
        doc_id = str(kb.result(kb.text("ent_7", f"The {SECRET} sings.", project="alpha"))["doc_id"])
        assert doc_id == external_doc_id("alpha", "ent_7")
        found = kb.search(SECRET, targets=[{"project": "alpha"}])
        assert found
    # An AI agent's tool answered with it, in a run of its own.
    tracing.take_from_kb_api(
        {
            "run": {"id": "tool_7", "kind": "agent_tool", "title": "get"},
            "steps": [
                {
                    "kind": "tool",
                    "name": "get",
                    "request": {"id": "ent_7"},
                    "response": SECRET,
                    "refs": [{"project": "alpha", "external_id": "ent_7"}],
                },
                {"kind": "tool", "name": "catalogue", "response": "nothing of it"},
            ],
        },
        api._ledger_factory,
    )
    with tracing.run_scope("ext_7", "entry_reading", level=True, refs=[("document", doc_id)]):
        _call(purpose="entry_extraction", request_user=f"read: {SECRET}")
    with kb.as_kb_api():
        assert kb.job(kb.post(f"/documents/{doc_id}/erase", project="alpha"))["status"] == "done"
    for run_id in [r for r in _runs(kb) if r.startswith(("srch_", "tool_7", "ext_7"))]:
        for step in _steps(kb, run_id):
            full = _step(kb, run_id, step["id"])
            if step["name"] == "catalogue":
                assert full["response"] == "nothing of it" and not step["erased"]
                continue
            assert step["erased"], (run_id, step)
            assert SECRET not in str(full), (run_id, step)


def test_a_run_about_a_document_loses_its_name_with_it(kb: Kb) -> None:
    doc = "a" * 64
    made = api._create_job("ingest_file", {"project": "alpha", "filename": f"{SECRET}.pdf"})

    def runner(job_id: str) -> None:
        _call(turn_id=job_id)  # its conversion
        api._finish_job(job_id, result={"doc_id": doc})  # a new file learns its id at the end

    api._enqueue(runner, made)
    with tracing.run_scope("job_other", "ingest", title="other.pdf"):
        _call()
    with tracing.run_scope("srch_9", "search", title="birds"), tracing.step("rag", "search") as n:
        n.response, n.refs = SECRET, [("document", doc)]
    assert _runs(kb)[made]["doc_id"] == doc
    assert tracing.erase(api._ledger_factory, documents=[doc]) == 2
    runs = _runs(kb)
    assert runs[made]["title"] is None and runs["job_other"]["title"] == "other.pdf"
    assert runs["srch_9"]["title"] == "birds"  # what was asked is the asker's, not the file's
    assert all(s["erased"] for s in _steps(kb, made) + _steps(kb, "srch_9"))


def test_kb_api_erases_what_was_never_indexed(kb: Kb) -> None:
    tracing.take_from_kb_api(
        {
            "run": {"id": "tool_8", "kind": "agent_tool"},
            "steps": [
                {
                    "kind": "tool",
                    "name": "get",
                    "response": SECRET,
                    "refs": [{"project": "kbl_x", "external_id": "ent_8"}],
                }
            ],
        },
        api._ledger_factory,
    )
    body = {"project": "kbl_x", "external_ids": ["ent_8"]}
    assert kb.post("/traces/erase", body).status_code == 403
    with kb.as_kb_api():
        assert kb.post("/traces/erase", body).json() == {"blanked": 1}
    (step,) = _steps(kb, "tool_8")
    assert step["erased"] and SECRET not in str(_step(kb, "tool_8", step["id"]))


def test_a_deleted_account_leaves_runs_that_name_nobody(kb: Kb) -> None:
    try:
        with tracing.run_scope("run_p", "search", actor="usr_gone", title=SECRET):
            _call()
            raise ValueError(f"no {SECRET} here")
    except ValueError:
        pass
    assert SECRET in (_runs(kb)["run_p"]["error"] or "")
    assert kb.post("/people/usr_gone/erase").status_code == 200
    run = _runs(kb)["run_p"]
    assert run["actor"] == "deleted-user" and run["title"] is None and run["error"] is None
    (step,) = _steps(kb, "run_p")
    assert step["erased"]


# ---- keeping ----------------------------------------------------------------------------------


def test_the_sweep_deletes_old_runs_and_a_levels_old_texts(kb: Kb) -> None:
    old = (datetime.now(UTC) - timedelta(days=40)).isoformat()
    with tracing.run_scope("run_old", "job"):
        _call(occurred_at=old, project="kbl_x")
        _call(occurred_at=old, project="main")
    with tracing.run_scope("run_new", "job"):
        _call()
    from sqlalchemy import update

    from pipeline.db_models import AiInteraction, TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    with _session_scope(api._ledger_factory) as s:
        s.execute(update(TraceRun).where(TraceRun.id == "run_old").values(started_at=old))
        s.execute(update(TraceStep).where(TraceStep.run_id == "run_old").values(started_at=old))
    gone = tracing.sweep(api._ledger_factory, 30)
    assert gone == {"runs": 1, "interactions": 1}
    assert set(_runs(kb)) == {"run_new"}
    with _session_scope(api._ledger_factory) as s:
        texts = {r.project: r.request_user for r in s.query(AiInteraction).all()}
    assert texts == {"kbl_x": None, "main": SECRET, None: SECRET}


def test_the_retention_is_the_deployments_until_an_admin_sets_it(kb: Kb) -> None:
    assert kb.get("/traces/settings").json() == {
        "retention_days": 90,
        "deployment_days": 90,
        "source": "deployment",
    }
    r = kb.client.put("/traces/settings", json={"retention_days": 30}, headers=kb.key)
    assert r.json()["retention_days"] == 30 and r.json()["source"] == "console"
    bad = kb.client.put("/traces/settings", json={"retention_days": 0}, headers=kb.key)
    assert bad.status_code == 422
    back = kb.client.put("/traces/settings", json={"retention_days": None}, headers=kb.key)
    assert back.json()["retention_days"] == 90


def test_a_long_text_is_cut() -> None:
    cut = tracing.text_of("x" * (tracing.MAX_TEXT_CHARS + 10))
    assert cut is not None and cut.endswith("[truncated]")
    assert tracing.text_of({"a": 1}) == '{\n "a": 1\n}'
