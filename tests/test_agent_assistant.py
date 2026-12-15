"""The Agent editor's assistant (pipeline/agents/assistant.py, POST /agents/reader/assist)."""

from __future__ import annotations

from typing import Any

import httpx
import pytest
from sqlalchemy import select

from pipeline import api
from pipeline.agents import store
from pipeline.gateway import GatewayError
from tests.pipeline_support import Kb
from tests.reading_support import FakeGateway
from tests.reading_support import answer as _completion
from tests.test_reading_agent import _graph

ADMIN = "usr_admin1"
TENDERS = {"key": "tenders", "text": "The deadline is the day offers close."}


def _assist(
    kb: Kb,
    node_id: str = "agent",
    types: list[Any] | None = None,
    field: str | None = None,
    **graph: dict[str, Any],
) -> httpx.Response:
    body = {"graph": _graph(**graph), "node_id": node_id, "instruction": "Mind the tenders."}
    if types is not None:
        body["types"] = types
    if field is not None:
        body["field"] = field
    headers = {**kb.key, "X-KB-Actor": ADMIN}
    return kb.client.post("/agents/reader/assist", json=body, headers=headers)


def _model(*answers: Any) -> FakeGateway:
    gw = FakeGateway(*(a if isinstance(a, Exception) else _completion(a) for a in answers))
    api.app.state.gateway = gw
    return gw


def test_the_assistant_suggests_a_steps_texts_and_saves_nothing(kb: Kb) -> None:
    from pipeline.db_models import TraceRun, TraceStep, UsageEvent

    set_model = kb.client.patch("/llm-config", json={"assist_model": "b/assist"}, headers=kb.key)
    assert set_model.status_code == 200, set_model.text
    gw = _model(
        {
            "fields": {"prompt": "  Read the tenders first.  ", "type_instructions": [TENDERS]},
            "notes": "Both written.",
        }
    )
    r = _assist(kb, agent={"max_tokens": 9000})
    assert r.status_code == 200, r.text
    told = r.json()
    assert told["fields"] == {
        "prompt": "Read the tenders first.",
        "type_instructions": {"tenders": "The deadline is the day offers close."},
    }
    assert (told["notes"], told["issues"]) == ("Both written.", [])

    (call,) = gw.calls
    assert call["model"] == "b/assist"
    asked = call["user"]
    assert "The capability to write for: The agent." in asked
    assert "now, as it is inherited:" in asked  # the prompt AI Management has
    assert "The installation's types" not in asked  # kb-ui did not say
    assert asked.rstrip().endswith("What the administrator wants:\nMind the tenders.")
    schema = call["response_format"]["json_schema"]["schema"]
    assert set(schema["properties"]["fields"]["properties"]) == {"prompt", "type_instructions"}

    assert store.reader(api._ledger_factory)["revision"] == 1  # nothing saved
    with api._ledger_factory() as s:
        run = s.get_one(TraceRun, told["run_id"])
        assert (run.kind, run.actor) == ("editor_assist", ADMIN)
        steps = s.scalars(select(TraceStep).where(TraceStep.run_id == run.id)).all()
        assert [step.kind for step in steps] == ["llm"]
        purposes = s.scalars(select(UsageEvent.purpose)).all()
        assert purposes == ["agent_editor_assist"]


def test_without_a_model_of_its_own_the_assistant_uses_the_readings(
    kb: Kb, monkeypatch: pytest.MonkeyPatch
) -> None:
    from pipeline.api_routes import settings
    from tests.test_reading_agent import _publish

    monkeypatch.setattr(settings, "_gateway_model_rows", lambda gateway: [])  # FakeGateway's

    def asked() -> str:
        gw = _model({"fields": {"prompt": None, "type_instructions": []}, "notes": "None."})
        assert _assist(kb).status_code == 200
        return str(gw.calls[0]["model"])

    def patch(body: dict[str, Any]) -> None:
        assert kb.client.patch("/llm-config", json=body, headers=kb.key).status_code == 200

    patch({"extract_model": "a/reading"})
    assert asked() == "a/reading"  # AI Management's, not only the environment's
    _publish(api._ledger_factory, agent={"model": "b/published"})
    assert asked() == "b/published"  # the one readings run with
    patch({"assist_model": "c/assist"})
    assert asked() == "c/assist"
    patch({"assist_model": ""})  # "The reading's model" in AI Management
    assert asked() == "b/published"


def test_the_assistant_is_told_the_types_by_key(kb: Kb) -> None:
    sources = {"key": "reports", "text": "Name where it was found."}
    gw = _model({"fields": {"prompt": None, "type_instructions": [sources]}, "notes": "One."})
    types = [
        {"key": "reports", "name": "Sources", "about": "Where\n a finding  comes from."},
        {"key": "tenders", "name": "Tenders"},
    ]
    told = _assist(kb, types=types)
    assert told.status_code == 200, told.text
    assert told.json()["fields"] == {"type_instructions": {"reports": sources["text"]}}
    lines = "- `reports`: Sources. Where a finding comes from.\n- `tenders`: Tenders\n"
    assert lines in gw.calls[0]["user"]
    assert "is not its key" in gw.calls[0]["system"]
    assert _assist(kb, types=[{"key": "x"}] * 201).status_code == 422


def test_the_assistant_aimed_at_one_text_writes_that_one_alone(kb: Kb) -> None:
    gw = _model({"fields": {"type_instructions": [TENDERS]}, "notes": "One."})
    told = _assist(kb, field="type_instructions")
    assert told.status_code == 200, told.text
    assert told.json()["fields"] == {"type_instructions": {"tenders": TENDERS["text"]}}
    schema = gw.calls[0]["response_format"]["json_schema"]["schema"]
    assert set(schema["properties"]["fields"]["properties"]) == {"type_instructions"}
    assert '- "prompt"' not in gw.calls[0]["user"]
    r = _assist(kb, field="model")  # a setting, not a text
    assert (r.status_code, r.json()["detail"]["code"]) == (422, "no_such_text")


def test_a_suggestion_that_is_not_valid_is_asked_for_once_more(kb: Kb) -> None:
    bad_key = {"key": "Big Tenders", "text": "x"}
    gw = _model(
        {"fields": {"prompt": "Fine.", "type_instructions": [bad_key]}, "notes": "One."},
        {"fields": {"prompt": None, "type_instructions": [TENDERS]}, "notes": "Fixed."},
    )
    told = _assist(kb).json()
    assert len(gw.calls) == 2 and "These texts are not valid:" in gw.calls[1]["user"]
    assert told["fields"] == {"prompt": "Fine.", "type_instructions": {"tenders": TENDERS["text"]}}
    assert (told["notes"], told["issues"]) == ("Fixed.", [])

    # Still not valid: said, with the rest kept.
    _model(
        {"fields": {"prompt": "Fine.", "type_instructions": [bad_key]}, "notes": ""},
        {"fields": {"prompt": "   ", "type_instructions": [bad_key]}, "notes": ""},
    )
    told = _assist(kb).json()
    assert told["fields"] == {"prompt": "Fine."}
    assert [i["field"] for i in told["issues"]] == ["type_instructions"]


def test_what_the_assistant_cannot_do_is_said(kb: Kb) -> None:
    _model()
    for node_id, status, code in (
        ("input", 422, "nothing_to_write"),
        ("nowhere", 404, "no_such_step"),
    ):
        r = _assist(kb, node_id)
        assert (r.status_code, r.json()["detail"]["code"]) == (status, code)
    _model(GatewayError("the gateway is away"))
    r = _assist(kb)
    assert r.status_code == 502 and r.json()["detail"]["code"] == "assistant_failed"
    _model("not json at all")
    assert _assist(kb).status_code == 502
