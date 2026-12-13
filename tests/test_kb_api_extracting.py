"""Advanced reading in kb-api: a document read for the entries it holds, in rounds, and those
saved (kb_api/extracting.py), over the real pipeline with a fake model."""

from __future__ import annotations

import json
from typing import Any

import pytest

from kb_api.db import Document, Entry, EntrySource, Extraction
from pipeline import api
from tests.levels_support import Levels, Person
from tests.test_extraction import FakeGateway, _completion

TEXT = (
    "Call for tenders: website relaunch. Issued by ACME GmbH.\n\n"
    "Submissions until 2026-03-31. Budget: 120000 EUR.\n\n"
    "Contact: Jane Doe, jane@acme.example, phone +43 1 234 567.\n"
)
COMPLETE = {"verdict": "complete", "issues": []}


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
def kinds(curator: Person, acme: str) -> dict[str, str]:
    """People and tenders, for the organisation: key -> id."""

    def make(name: str, plural: str, *fields: dict[str, Any], **more: Any) -> str:
        body = {"name": name, "plural": plural, "fields": list(fields), **more}
        made = curator.ok("POST", f"/v1/spaces/{acme}/types", json=body)
        assert made["key"] == plural.lower()
        return str(made["id"])

    people = make(
        "Person", "People",
        {"key": "email", "label": "Email", "kind": "email"},
        {"key": "phone", "label": "Phone", "kind": "phone"},
        {"key": "role", "label": "Role", "kind": "text"},
        title_label="Name", people=True,
    )  # fmt: skip
    tenders = make(
        "Tender", "Tenders",
        {"key": "deadline", "label": "Deadline", "kind": "date", "required": True},
        {"key": "value", "label": "Value", "kind": "money"},
        {"key": "contacts", "label": "Contacts", "kind": "link", "to": ["people"]},
    )  # fmt: skip
    return {"people": people, "tenders": tenders}


def _cell(field: str, text: str, quote: str = "", source: str = "document") -> dict[str, str]:
    return {"field": field, "text": text, "source": source, "quote": quote or text}


def _tender(*cells: dict[str, str], title: str = "Website relaunch") -> dict[str, Any]:
    return {"type": "tenders", "title": title, "cells": list(cells)}


def _jane(*cells: dict[str, str]) -> dict[str, Any]:
    return {"type": "people", "title": "Jane Doe", "cells": list(cells)}


def _proposal(*found: dict[str, Any]) -> dict[str, Any]:
    return {"summary": "A call for tenders by ACME.", "entries": list(found)}


GOOD = _proposal(
    _tender(
        _cell("deadline", "2026-03-31"),
        _cell("value", "120000 EUR"),
        _cell("contacts", "Jane Doe"),
    ),
    _jane(_cell("email", "jane@acme.example"), _cell("phone", "+43 1 234 567")),
)


def _model(*answers: Any) -> FakeGateway:
    """The model behind the pipeline: each answer a proposal or a review, in turn."""
    gw = FakeGateway(*(a if isinstance(a, Exception) else _completion(a) for a in answers))
    api.app.state.gateway = gw
    return gw


def _read(person: Person, space: str, levels: Levels, name: str = "tender.md", **form: Any) -> str:
    r = person.add(space, TEXT, name, mode="advanced", **form)
    assert r.status_code == 202, r.text
    levels.settle()
    return str(r.json()["id"])


def _doc(person: Person, doc: str) -> dict[str, Any]:
    told: dict[str, Any] = person.ok("GET", f"/v1/documents/{doc}")
    return told


def _report(person: Person, doc: str) -> dict[str, Any]:
    reading = _doc(person, doc)["extraction"]
    assert reading["status"] == "done", reading
    report: dict[str, Any] = reading["report"]
    return report


def _entries(levels: Levels) -> dict[str, Entry]:
    return {e.title: e for e in levels.rows(Entry)}


# ---- reading for entries -------------------------------------------------------------------


def test_a_file_read_in_advanced_mode_makes_entries_that_link(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(GOOD, COMPLETE)
    doc = _read(curator, sales, levels, path="Clients/ACME/tender.md")

    assert len(gw.calls) == 2  # one round: the proposal and the second opinion
    asked = gw.calls[0]["user"]
    assert "File name: tender.md" in asked and "Folder path: Clients/ACME" in asked
    assert "- deadline (Deadline): date; needed" in asked
    found = _entries(levels)
    tender, jane = found["Website relaunch"], found["Jane Doe"]
    assert json.loads(tender.data) == {
        "deadline": "2026-03-31", "value": {"amount": "120000", "currency": "EUR"},
    }  # fmt: skip
    assert json.loads(jane.data) == {"email": "jane@acme.example", "phone": "+43 1 234 567"}
    assert tender.created_by == curator.sub
    shown = curator.entry(tender.id)
    assert [x["title"] for x in shown["links"]["contacts"]] == ["Jane Doe"]
    assert shown["sources"] == [
        {"document": doc, "name": "tender.md", "path": "Clients/ACME", "what": "added",
         "at": shown["sources"][0]["at"]},
    ]  # fmt: skip

    told = _doc(curator, doc)
    assert told["mode"] == "advanced" and told["path"] == "Clients/ACME"
    reading = told["extraction"]
    assert reading["round"] == 1 and reading["model"] == "anthropic/claude-sonnet-5-5"
    assert reading["input_tokens"] == 200 and reading["cost"] == "0.02"
    report = reading["report"]
    assert report["summary"] == "A call for tenders by ACME."
    assert report["types"] == ["people", "tenders"]
    lines = report["entries"]
    assert [(e["type_name"], e["title"], e["what"], e["entry"]["id"]) for e in lines] == [
        ("Tender", "Website relaunch", "add", tender.id),
        ("Person", "Jane Doe", "add", jane.id),
    ]  # fmt: skip
    listed = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert listed[0]["read_for_entries"]["status"] == "done"


def test_what_is_wrong_is_sent_back_and_mended(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    first = _proposal(
        _tender(_cell("deadline", "the end of March", "until 2026-03-31"), _cell("color", "red")),
        _jane(_cell("email", "jane@acme.example")),
    )
    doubted = {
        "verdict": "needs_changes",
        "issues": [{"entry": "Jane Doe", "field": "phone", "kind": "missing",
                    "detail": "The phone number is given."}],
    }  # fmt: skip
    gw = _model(first, doubted, GOOD, COMPLETE)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 4
    again = gw.calls[2]["user"]
    assert "Your last answer:" in again and '"the end of March"' in again
    assert (
        "Tender “Website relaunch” cannot be saved: Deadline: “the end of March”: This is a date"
        in again
    )
    assert "A Tender has no field “color” here." in again
    assert "its quote “the end of March” is not in the document" not in again  # it quoted well
    assert "“Jane Doe”, phone: missing: The phone number is given." in again
    report = _report(curator, doc)
    assert {e["title"]: e["what"] for e in report["entries"]} == {
        "Website relaunch": "add", "Jane Doe": "add",
    }  # fmt: skip
    (x,) = levels.rows(Extraction)
    assert x.round == 2 and json.loads(x.problems) == []


def test_an_entry_there_already_only_has_its_empty_fields_filled(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    jane = curator.writes(sales, kinds["people"], "Jane Doe", role="CEO")
    tender = curator.writes(sales, kinds["tenders"], "Website relaunch", deadline="2026-04-30")
    answer = _proposal(
        _tender(_cell("deadline", "2026-03-31"), _cell("contacts", "Jane Doe")),
        _jane(_cell("email", "jane@acme.example"), _cell("role", "CTO", "ACME")),
    )
    gw = _model(answer, COMPLETE)
    doc = _read(curator, sales, levels)

    # The model was told of the entries the document names.
    assert "[people] Jane Doe" in gw.calls[0]["user"]
    now = curator.entry(jane["id"])
    assert now["values"] == {"role": "CEO", "email": "jane@acme.example"}  # CEO stays
    assert now["version"] == 2
    kept = curator.entry(tender["id"])
    assert kept["values"]["deadline"] == "2026-04-30"
    assert [x["id"] for x in kept["links"]["contacts"]] == [jane["id"]]
    report = _report(curator, doc)
    assert [(e["title"], e["what"]) for e in report["entries"]] == [
        ("Website relaunch", "fill"), ("Jane Doe", "fill"),
    ]  # fmt: skip
    assert len(levels.rows(Entry)) == 2

    # Read again, nothing is new.
    _model(answer, COMPLETE)
    curator.ok("POST", f"/v1/documents/{doc}/extract")
    levels.settle()
    assert {e["what"] for e in _report(curator, doc)["entries"]} == {"same"}
    assert curator.entry(jane["id"])["version"] == 2


def test_a_round_that_changes_nothing_ends_the_rounds(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    lacking = _proposal(_tender(_cell("value", "120000 EUR")), _jane(_cell("role", "x", "ACME")))
    gw = _model(lacking, COMPLETE, lacking, COMPLETE, lacking, COMPLETE)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 4  # the second round said the same as the first
    report = _report(curator, doc)
    tender, jane = report["entries"]
    assert (tender["what"], tender["entry"]) == ("wrong", None)
    assert tender["left_out"] == {"Deadline": "This is needed."}
    assert jane["what"] == "add"
    assert jane["doubts"] == {}
    assert [e.title for e in levels.rows(Entry)] == ["Jane Doe"]


def test_the_rounds_end_at_the_last_one(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    def answer(phone: str) -> dict[str, Any]:
        return _proposal(_jane(_cell("phone", phone, "+43 1 234 567")))

    gw = _model(answer("?"), COMPLETE, answer("??"), COMPLETE, answer("???"), COMPLETE)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 6  # three rounds, as many as there are
    (jane,) = _report(curator, doc)["entries"]
    assert jane["what"] == "add"
    assert jane["left_out"] == {"Phone": "“???”: This is a phone number."}
    assert levels.rows(Extraction)[0].round == 3


def test_what_the_checks_doubt_is_saved_and_said(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    unsure = _proposal(_jane(_cell("role", "Head of IT", "Jane is our head of IT")))
    review = {
        "verdict": "needs_changes",
        "issues": [{"entry": "Jane Doe", "field": "role", "kind": "unsupported", "detail": "?"}],
    }
    _model(unsure, review, unsure, review)
    doc = _read(curator, sales, levels)

    (jane,) = _report(curator, doc)["entries"]
    assert jane["what"] == "add"
    assert jane["doubts"] == {
        "Role": "its quote “Jane is our head of IT” is not in the document",
    }
    assert json.loads(_entries(levels)["Jane Doe"].data) == {"role": "Head of IT"}


# ---- AI, and when it fails -------------------------------------------------------------------


def _no_ai(levels: Levels) -> list[bool]:
    with levels.kb.as_kb_api():
        jobs = levels.kb.get("/jobs").json()["jobs"]
    return [bool(j["params"].get("no_ai")) for j in jobs if j["type"] == "ingest_file"]


def test_a_private_file_goes_to_ai_only_when_advanced_mode_is_chosen(
    levels: Levels, acme: str, kinds: dict[str, str]
) -> None:
    ann = levels.person("ann", "kb.org_member", *levels.at())
    mine = ann.private()
    assert ann.add(mine, "Plain words.", "basic.md").status_code == 202
    assert _no_ai(levels) == [True]
    levels.settle()
    gw = _model(GOOD, COMPLETE)
    assert ann.add(mine, TEXT, "advanced.md", mode="advanced").status_code == 202
    assert _no_ai(levels) == [False]
    levels.settle()
    assert len(gw.calls) == 2
    assert {e.title for e in levels.rows(Entry)} == {"Website relaunch", "Jane Doe"}


def test_a_round_that_fails_is_tried_again_and_then_given_up(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    from pipeline.gateway import GatewayError

    busy = GatewayError("The AI budget is used up", status=402)
    gw = _model(busy, busy, busy)
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 3
    told = _doc(curator, doc)
    assert told["status"] == "ok"  # the document itself is read and kept
    assert told["extraction"]["status"] == "failed"
    assert told["extraction"]["error"] == "The AI budget is used up"
    assert levels.rows(Entry) == []


def test_a_reading_that_failed_says_what_it_cost(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    """The model answered, though not with entries: those calls were paid for all the same."""
    _model("echo: not entries", "Sorry.", "I cannot.")
    doc = _read(curator, sales, levels)

    told = _doc(curator, doc)["extraction"]
    assert told["status"] == "failed"
    assert told["error"] == "The model's answer is not the entries asked for"
    assert (told["input_tokens"], told["output_tokens"]) == (300, 150)
    assert (told["cost"], told["currency"]) == ("0.03", "USD")
    assert told["model"] == "anthropic/claude-sonnet-5-5"
    assert levels.rows(Entry) == []


def test_an_answer_cut_off_at_the_limit_is_not_asked_for_again(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    from pipeline.gateway import GatewayOutputError

    cut = _completion('{"summary": "A call for tenders", "entries": [{"ty')
    gw = _model(GatewayOutputError("cut off", code="length", completion=cut))
    doc = _read(curator, sales, levels)

    assert len(gw.calls) == 1  # not three times
    told = _doc(curator, doc)["extraction"]
    assert told["status"] == "failed"
    assert told["error"].startswith("The model's answer was cut off at its limit of")
    assert (told["output_tokens"], told["cost"]) == (50, "0.01")
    assert levels.rows(Entry) == []


def test_reading_stops_when_the_document_goes(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(GOOD, COMPLETE)
    r = curator.add(sales, TEXT, "tender.md", mode="advanced")
    levels.round()  # read by the pipeline, and its first round asked for
    (x,) = levels.rows(Extraction)
    assert x.status == "asking"
    curator.call("DELETE", f"/v1/documents/{r.json()['id']}")
    levels.settle()
    assert levels.rows(Extraction) == []  # gone with the document
    assert levels.rows(Entry) == []


# ---- reading again, erasing, folders -----------------------------------------------------------


def test_a_basic_document_can_be_read_for_entries_later(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(GOOD, COMPLETE)
    doc = curator.has(sales, TEXT, "tender.md")
    assert gw.calls == []
    assert _doc(curator, doc)["extraction"] is None
    told = curator.ok("POST", f"/v1/documents/{doc}/extract")
    assert told["mode"] == "advanced" and told["read_for_entries"]["status"] == "waiting"
    levels.settle()
    assert len(_report(curator, doc)["entries"]) == 2

    # Erased, the document leaves its entries.
    curator.call("DELETE", f"/v1/documents/{doc}")
    levels.settle()
    assert {e.title for e in levels.rows(Entry)} == {"Website relaunch", "Jane Doe"}
    assert levels.rows(EntrySource) == []


def test_who_may_read_a_document_for_entries(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    doc = curator.has(sales, TEXT, "tender.md")
    reader = levels.person("reader", "kb.org_member", *levels.at())
    assert reader.post(f"/v1/documents/{doc}/extract").status_code in (403, 404)
    levels.set(Document, doc, status="failed")
    r = curator.post(f"/v1/documents/{doc}/extract")
    assert r.status_code == 409 and r.json()["error"]["code"] == "not_read"


def test_folders(levels: Levels, curator: Person, sales: str) -> None:
    _model()
    assert curator.add(sales, "A", "plan.md", path="a/b/plan.md").status_code == 202
    assert curator.add(sales, "B", "plan.md", path="c\\plan.md").status_code == 202
    assert curator.add(sales, "C", "plan.md").status_code == 202
    taken = curator.add(sales, "D", "plan.md", path="a/b")
    assert taken.status_code == 409
    up = curator.add(sales, "E", "plan.md", path="a/../../plan.md")
    assert up.status_code == 422 and up.json()["error"]["code"] == "bad_path"
    levels.settle()
    listed = curator.ok("GET", f"/v1/spaces/{sales}/documents")["documents"]
    assert sorted(d["path"] for d in listed) == ["", "a/b", "c"]
    assert {d["mode"] for d in listed} == {"basic"}
    assert levels.rows(Extraction) == []
