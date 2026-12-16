"""Advanced reading in kb-api: the reader, an agent, reads a document turn by turn with the tools
kb-api runs, and what it staged is saved with decisions (kb_api/extracting.py,
kb_api/reading_tools.py, kb_api/reading_save.py, kb_api/suggestions.py), over the real pipeline
with a fake model."""

from __future__ import annotations

import json
from typing import Any

import pytest

from kb_api.db import (
    Document,
    Entry,
    EntryLink,
    EntrySource,
    Extraction,
    ReadingTurn,
    Suggestion,
)
from kb_api.extracting import NUDGE
from pipeline import api
from pipeline.agents import effective
from pipeline.gateway import Completion, GatewayError, GatewayOutputError
from tests.levels_support import Levels, Person
from tests.reading_support import FakeGateway, answer, call, turn

TEXT = (
    "Call for tenders: website relaunch. Issued by ACME GmbH.\n\n"
    "Submissions until 2026-03-31. Budget: 120000 EUR.\n\n"
    "Contact: Jane Doe, jane@acme.example, phone +43 1 234 567.\n"
)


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
        "Person",
        "People",
        {"key": "email", "label": "Email", "kind": "email"},
        {"key": "phone", "label": "Phone", "kind": "phone"},
        {"key": "role", "label": "Role", "kind": "text"},
        {"key": "topics", "label": "Topics", "kind": "tags"},
        {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "colleagues"},
        title_label="Name",
        people=True,
    )
    tenders = make(
        "Tender",
        "Tenders",
        {"key": "deadline", "label": "Deadline", "kind": "date", "required": True},
        {"key": "value", "label": "Value", "kind": "money"},
        {"key": "contacts", "label": "Contacts", "kind": "link", "to": ["people"]},
    )
    return {"people": people, "tenders": tenders}


def _cell(field: str, text: str, quote: str = "") -> dict[str, str]:
    return {"field": field, "text": text, "quote": quote or text}


def _put(
    ref: str,
    kind: str,
    title: str,
    *cells: dict[str, str],
    quote: str = "",
    sure: float = 0.95,
    same_as: dict[str, Any] | None = None,
) -> tuple[str, dict[str, Any]]:
    return call(
        "put_entry",
        ref=ref,
        type=kind,
        title=title,
        quote=quote or title,
        cells=list(cells),
        same_as=same_as,
        confidence=sure,
        why="The document says so.",
    )


def _link(source: str, field: str, target: str, quote: str, sure: float = 0.9) -> Any:
    return call(
        "link",
        from_=source,
        field=field,
        to=target,
        quote=quote,
        confidence=sure,
        why="The document says so.",
    )


TENDER = _put(
    "t1",
    "tenders",
    "Website relaunch",
    _cell("deadline", "2026-03-31", "Submissions until 2026-03-31"),
    _cell("value", "120000 EUR", "Budget: 120000 EUR"),
    quote="Call for tenders: website relaunch",
)
JANE = _put(
    "p1",
    "people",
    "Jane Doe",
    _cell("email", "jane@acme.example"),
    _cell("phone", "+43 1 234 567", "phone +43 1 234 567"),
    quote="Contact: Jane Doe",
)
CONTACT = _link("t1", "contacts", "p1", "Contact: Jane Doe")
FINISH = call("finish", summary="A call for tenders by ACME, with its contact.")


def _model(*answers: Completion | Exception) -> FakeGateway:
    gw = FakeGateway(*answers)
    api.app.state.gateway = gw
    return gw


def _read(
    person: Person,
    space: str,
    levels: Levels,
    text: str = TEXT,
    name: str = "tender.md",
    **form: Any,
) -> str:
    r = person.add(space, text, name, mode="advanced", **form)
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


def _links(levels: Levels, entry: Entry) -> list[str]:
    return [x.target_id for x in levels.rows(EntryLink) if x.entry_id == entry.id]


def _suggestions(person: Person, doc: str) -> list[dict[str, Any]]:
    told = person.ok("GET", f"/v1/documents/{doc}/suggestions")
    found: list[dict[str, Any]] = told["suggestions"]
    return found


def _answers(gw: FakeGateway, n: int, name: str) -> list[dict[str, Any]]:
    """What the tool *name* answered, as turn *n* (from 0) was told it."""
    told = gw.answers_of(n)
    return [a for call_id, a in told.items() if call_id.startswith(f"call_{name}_")]


# ---- reading for entries ---------------------------------------------------------------------


def test_the_reader_looks_up_stages_links_checks_and_finishes(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(
        turn(
            call("find_entries", query="Jane Doe", type="people"),
            text="A call for tenders by ACME: I will look up Jane Doe, then stage both.",
        ),
        turn(TENDER, JANE, CONTACT, call("check")),
        turn(FINISH),
    )
    doc = _read(curator, sales, levels, path="Clients/ACME/tender.md")

    assert len(gw.turns()) == 3
    opening = gw.turns()[0]["messages"][1]["content"]
    assert "File name: tender.md" in opening and "Folder path: Clients/ACME" in opening
    assert "Linked from: tenders.contacts (Tender › Contacts)" in opening
    (looked,) = _answers(gw, 1, "find_entries")
    assert looked == {"found": [], "note": "Nothing like it is there."}
    put = _answers(gw, 2, "put_entry")
    assert [a["would"] for a in put] == ["made", "made"]
    assert not [a for a in put if "entry" in a]  # what a trial made is not there by any id
    (checked,) = _answers(gw, 2, "check")
    assert [e["would"] for e in checked["entries"]] == ["made", "made"]
    assert checked["links"] == {"linked": 1} and "problems" not in checked

    found = _entries(levels)
    tender, jane = found["Website relaunch"], found["Jane Doe"]
    assert json.loads(tender.data) == {
        "deadline": "2026-03-31",
        "value": {"amount": "120000", "currency": "EUR"},
    }
    assert json.loads(jane.data) == {"email": "jane@acme.example", "phone": "+43 1 234 567"}
    assert _links(levels, tender) == [jane.id]
    assert tender.created_by == curator.sub
    assert {s.what for s in levels.rows(EntrySource)} == {"added"}

    reading = _doc(curator, doc)["extraction"]
    assert reading["turns"] == 3 and reading["cost"] == "0.03"
    report = reading["report"]
    assert report["agent"] is True
    assert report["plan"].startswith("A call for tenders by ACME")
    assert report["summary"] == "A call for tenders by ACME, with its contact."
    assert [(e["title"], e["what"]) for e in report["entries"]] == [
        ("Website relaunch", "made"),
        ("Jane Doe", "made"),
    ]
    assert [(x["field_label"], x["what"]) for x in report["links"]] == [("Contacts", "linked")]
    assert report["stopped"] == "" and report["suggestions"] == 0
    assert levels.rows(Suggestion) == []
    # The conversation was kept while the reading was under way alone.
    assert levels.rows(ReadingTurn) == []


def test_an_entry_there_already_gets_what_it_lacks_and_a_person_decides_what_differs(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    jane = curator.writes(sales, kinds["people"], "Jane Doe", role="Buyer", topics=["Web"])
    text = "Minutes. Jane Doe (jane@acme.example), head of purchasing, follows web and design."
    gw = _model(
        turn(call("find_entries", query="Jane Doe", type=None)),
        turn(
            _put(
                "p1",
                "people",
                "Jane Doe",
                _cell("email", "jane@acme.example"),
                _cell("role", "Head of purchasing", "head of purchasing"),
                _cell("topics", "Web, Design", "follows web and design"),
                same_as={"entry": jane["id"], "confidence": 0.95, "why": "Her name."},
            )
        ),
        turn(FINISH),
    )
    doc = _read(curator, sales, levels, text, "minutes.md")

    (looked,) = _answers(gw, 1, "find_entries")
    assert [h["id"] for h in looked["found"]] == [jane["id"]]
    assert looked["found"][0]["where"] == "here"
    (put,) = _answers(gw, 2, "put_entry")
    assert put["would"] == "completed" and put["to_a_person"] == {"role": "Head of purchasing"}

    now = curator.entry(jane["id"])
    assert now["values"] == {
        "email": "jane@acme.example",
        "role": "Buyer",
        "topics": ["Web", "Design"],
    }
    (line,) = _report(curator, doc)["entries"]
    assert line["what"] == "completed" and line["suggested"] == {"Role": "Head of purchasing"}

    (waiting,) = _suggestions(curator, doc)
    assert waiting["kind"] == "value" and waiting["entry"]["id"] == jane["id"]
    assert (waiting["field"], waiting["value"], waiting["before"]) == (
        "Role",
        "Head of purchasing",
        "Buyer",
    )
    assert waiting["quote"] == "head of purchasing" and waiting["may_decide"] is True
    curator.ok("POST", f"/v1/suggestions/{waiting['id']}/accept")
    assert curator.entry(jane["id"])["values"]["role"] == "Head of purchasing"
    assert _suggestions(curator, doc) == []


def test_a_value_changed_meanwhile_is_not_written_over(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    jane = curator.writes(sales, kinds["people"], "Jane Doe", role="Buyer")
    _model(
        turn(
            _put(
                "p1",
                "people",
                "Jane Doe",
                _cell("role", "Head of purchasing"),
                same_as={"entry": jane["id"], "confidence": 0.9, "why": "Her name."},
            )
        ),
        turn(FINISH),
    )
    doc = _read(curator, sales, levels, "Jane Doe, Head of purchasing.", "minutes.md")
    (waiting,) = _suggestions(curator, doc)
    assert curator.saves(curator.entry(jane["id"]), role="CEO").status_code == 200
    r = curator.post(f"/v1/suggestions/{waiting['id']}/accept")
    assert r.status_code == 409
    curator.ok("POST", f"/v1/suggestions/{waiting['id']}/decline")
    assert curator.entry(jane["id"])["values"]["role"] == "CEO"
    assert _suggestions(curator, doc) == []


def test_an_entry_is_found_by_its_email_address_first(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    known = curator.writes(sales, kinds["people"], "J. Doe", email="jane@acme.example")
    _model(turn(TENDER, JANE, CONTACT), turn(FINISH))
    doc = _read(curator, sales, levels)
    assert "Jane Doe" not in _entries(levels)
    assert curator.entry(known["id"])["values"]["phone"] == "+43 1 234 567"
    assert _links(levels, _entries(levels)["Website relaunch"]) == [known["id"]]
    assert [e["what"] for e in _report(curator, doc)["entries"]] == ["made", "completed"]


def test_an_entry_of_a_space_above_is_linked_to_and_left_as_it_is(
    levels: Levels, curator: Person, acme: str, sales: str, kinds: dict[str, str]
) -> None:
    jane = curator.writes(acme, kinds["people"], "Jane Doe", email="jane@acme.example")
    _model(turn(TENDER, JANE, CONTACT), turn(FINISH))
    doc = _read(curator, sales, levels)

    assert [e.space_id for e in levels.rows(Entry) if e.title == "Jane Doe"] == [acme]
    assert _links(levels, _entries(levels)["Website relaunch"]) == [jane["id"]]
    assert "phone" not in curator.entry(jane["id"])["values"]
    line = _report(curator, doc)["entries"][1]
    assert (line["what"], line["where"], line["entry"]["id"]) == ("linked", "Acme", jane["id"])
    # What is new about her is put to a person, who may write there.
    (waiting,) = _suggestions(curator, doc)
    assert waiting["kind"] == "value" and waiting["field"] == "Phone"
    curator.ok("POST", f"/v1/suggestions/{waiting['id']}/accept")
    assert curator.entry(jane["id"])["values"]["phone"] == "+43 1 234 567"


def test_tags_add_up_to_thirty(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    many = [f"t{i}" for i in range(29)]
    jane = curator.writes(sales, kinds["people"], "Jane Doe", topics=many)
    text = "Jane Doe works on web, design and print."
    _model(
        turn(
            _put(
                "p1",
                "people",
                "Jane Doe",
                _cell("topics", "T1, web, design, print", "web, design and print"),
            )
        ),
        turn(FINISH),
    )
    doc = _read(curator, sales, levels, text, "note.md")
    assert curator.entry(jane["id"])["values"]["topics"] == [*many, "web"]
    (line,) = _report(curator, doc)["entries"]
    assert line["left_out"] == {"Topics": "At most 30 tags; left out: design, print"}


def test_a_tag_in_another_form_is_not_added_again(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    # A singular and its plural are one tag, whatever the case: the entry keeps its own form.
    have = ["link budget", "Data platforms", "company", "IT"]
    jane = curator.writes(sales, kinds["people"], "Jane Doe", topics=have)
    said = "link budgets, data platform, Companies, ITS and maps"
    text = f"Jane Doe works on {said}."
    _model(
        turn(
            _put(
                "p1",
                "people",
                "Jane Doe",
                _cell("topics", "link budgets, data platform, Companies, ITS, maps", said),
            )
        ),
        turn(FINISH),
    )
    _read(curator, sales, levels, text, "note.md")
    # IT and ITS are not one: a word shorter than three letters is not taken for a singular.
    assert curator.entry(jane["id"])["values"]["topics"] == [*have, "ITS", "maps"]


# ---- decisions ---------------------------------------------------------------------------------


def test_what_the_reader_is_unsure_of_waits_for_a_person(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    unsure = _put(
        "p1",
        "people",
        "Jane Doe",
        _cell("email", "jane@acme.example"),
        quote="Contact: Jane Doe",
        sure=0.6,
    )
    gw = _model(turn(TENDER, unsure, CONTACT, FINISH), turn(FINISH))
    doc = _read(curator, sales, levels)

    # The version wants a second opinion when a decision is unsure: finish is refused once.
    (refused,) = _answers(gw, 1, "finish")
    assert "second opinion" in refused["error"]
    assert "Jane Doe" not in _entries(levels)
    tender = _entries(levels)["Website relaunch"]
    assert _links(levels, tender) == []
    report = _report(curator, doc)
    assert [e["what"] for e in report["entries"]] == ["made", "waiting"]
    assert report["links"][0]["what"] == "waiting" and report["suggestions"] == 1

    (waiting,) = _suggestions(curator, doc)
    assert waiting["kind"] == "entry" and waiting["title"] == "Jane Doe"
    assert waiting["values"] == {"Email": "jane@acme.example"} and waiting["links"] == 1
    told = curator.ok("POST", f"/v1/suggestions/{waiting['id']}/accept")
    jane = _entries(levels)["Jane Doe"]
    assert told["entry"] == jane.id and told["notes"] == []
    assert _links(levels, tender) == [jane.id]


def test_an_entry_thought_the_same_as_one_there_is_a_person_s_decision(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    known = curator.writes(sales, kinds["people"], "Jane Doe")
    maybe = _put(
        "p1",
        "people",
        "J. Doe",
        _cell("email", "jdoe@other.example"),
        quote="J. Doe",
        same_as={"entry": known["id"], "confidence": 0.6, "why": "The same surname."},
    )
    _model(turn(maybe, FINISH), turn(FINISH))
    doc = _read(curator, sales, levels, "Met J. Doe (jdoe@other.example).", "note.md")

    (waiting,) = _suggestions(curator, doc)
    assert waiting["kind"] == "same_as" and waiting["entry"]["id"] == known["id"]
    assert curator.entry(known["id"])["values"] == {}
    curator.ok("POST", f"/v1/suggestions/{waiting['id']}/decline")
    made = _entries(levels)["J. Doe"]
    assert json.loads(made.data) == {"email": "jdoe@other.example"}
    assert curator.entry(known["id"])["values"] == {}


def test_finish_is_refused_once_while_something_cannot_be_saved(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    undated = _put(
        "t1",
        "tenders",
        "Website relaunch",
        _cell("value", "120000 EUR", "Budget"),
        quote="Call for tenders: website relaunch",
    )
    gw = _model(turn(undated, JANE, FINISH), turn(FINISH))
    doc = _read(curator, sales, levels)

    (refused,) = _answers(gw, 1, "finish")
    assert refused["error"].startswith("Not finished")
    assert any("deadline" in p for p in refused["problems"])
    assert set(_entries(levels)) == {"Jane Doe"}
    report = _report(curator, doc)
    assert [e["what"] for e in report["entries"]] == ["not_saved", "made"]
    assert report["entries"][0]["left_out"] == {"Deadline": "This is needed."}


def test_values_whose_quote_is_not_in_the_document_are_left_out(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    made_up = _put(
        "p1",
        "people",
        "Jane Doe",
        _cell("email", "jane@acme.example"),
        _cell("role", "CEO", "Jane Doe, CEO"),
        quote="Contact: Jane Doe",
    )
    gw = _model(turn(made_up, call("check")), turn(FINISH), turn(FINISH))
    doc = _read(curator, sales, levels)

    (put,) = _answers(gw, 1, "put_entry")
    assert put["left_out"] == {"role": "Its quote “Jane Doe, CEO” is not in the document."}
    (checked,) = _answers(gw, 1, "check")
    assert checked["problems"] == [
        "“Jane Doe” (p1): Role: Its quote “Jane Doe, CEO” is not in the document."
    ]
    assert json.loads(_entries(levels)["Jane Doe"].data) == {"email": "jane@acme.example"}
    assert _report(curator, doc)["entries"][0]["what"] == "made"


def test_the_second_opinion_is_had_when_the_reader_asks_for_it(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    found = {
        "verdict": "needs_changes",
        "issues": [
            {
                "entry": "Website relaunch",
                "field": "",
                "kind": "missing_link",
                "detail": "Jane Doe is its contact.",
            }
        ],
    }
    gw = _model(
        turn(TENDER, call("second_opinion", focus="the contacts")),
        answer(found),
        turn(JANE, CONTACT, FINISH),
    )
    doc = _read(curator, sales, levels)

    assert [bool(c.get("turn")) for c in gw.calls] == [True, False, True]
    assert '"Website relaunch"' in gw.calls[1]["user"]
    assert "Look most at: the contacts" in gw.calls[1]["user"]
    (opinion,) = _answers(gw, 1, "second_opinion")
    assert opinion["issues"][0]["kind"] == "missing_link"
    report = _report(curator, doc)
    assert report["reviews"] == 1 and report["issues"][0]["kind"] == "missing_link"
    assert [e["what"] for e in report["entries"]] == ["made", "made"]


# ---- the budget, and what goes wrong -------------------------------------------------------


def test_a_reading_stops_at_its_turns_and_saves_what_it_staged(
    levels: Levels,
    curator: Person,
    sales: str,
    kinds: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(effective, "MAX_TURNS", 2)
    gw = _model(turn(TENDER), turn(call("read_document", start=0, length=20)))
    doc = _read(curator, sales, levels)
    assert len(gw.turns()) == 2
    report = _report(curator, doc)
    assert report["stopped"] == "turns" and report["entries"][0]["what"] == "made"
    assert set(_entries(levels)) == {"Website relaunch"}


def test_a_reading_stops_at_its_cost(
    levels: Levels,
    curator: Person,
    sales: str,
    kinds: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(effective, "MAX_COST", 0.024)
    gw = _model(turn(TENDER), turn(JANE), turn(CONTACT))
    doc = _read(curator, sales, levels)
    assert len(gw.turns()) == 3
    # Told after the second turn that the budget is nearly spent.
    (put,) = _answers(gw, 2, "put_entry")
    assert "nearly spent" in put["budget"]
    report = _report(curator, doc)
    assert report["stopped"] == "cost" and [x["what"] for x in report["links"]] == ["linked"]


def test_a_reader_that_answers_in_words_is_told_once_to_use_the_tools(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(turn(TENDER), turn(text="I think that is all."), turn(text="Done."))
    doc = _read(curator, sales, levels)
    assert gw.told(2)[-1] == {"role": "user", "content": NUDGE}
    report = _report(curator, doc)
    assert report["stopped"] == "words" and report["entries"][0]["what"] == "made"


def test_a_turn_that_fails_is_asked_again_and_then_the_reading_fails(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    busy = GatewayError("The AI budget is used up", status=402)
    gw = _model(busy, busy, busy)
    doc = _read(curator, sales, levels)
    assert len(gw.calls) == 3
    told = _doc(curator, doc)
    assert told["status"] == "ok"  # the document itself is read and kept
    assert told["extraction"]["status"] == "failed"
    assert told["extraction"]["error"] == "The AI budget is used up"
    assert levels.rows(Entry) == []


def test_a_turn_cut_off_after_something_was_staged_saves_it(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    cut = turn(text="Now I")
    gw = _model(turn(TENDER), GatewayOutputError("cut off", code="length", completion=cut))
    doc = _read(curator, sales, levels)
    assert len(gw.calls) == 2  # not asked again
    reading = _doc(curator, doc)["extraction"]
    assert reading["status"] == "done" and reading["cost"] == "0.02"
    assert reading["error"].startswith("The model's turn was cut off at its limit of")
    assert reading["report"]["stopped"] == "error"
    assert set(_entries(levels)) == {"Website relaunch"}


def test_reading_stops_when_the_document_goes(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    _model(turn(TENDER), turn(FINISH))
    r = curator.add(sales, TEXT, "tender.md", mode="advanced")
    levels.round()  # read by the pipeline, and its first turn asked for
    (x,) = levels.rows(Extraction)
    assert x.status == "asking"
    curator.call("DELETE", f"/v1/documents/{r.json()['id']}")
    levels.settle()
    assert levels.rows(Extraction) == []  # gone with the document
    assert levels.rows(Entry) == []


def test_a_reading_s_conversation_is_kept_while_it_is_under_way_alone(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    # It holds what the reader was shown of entries, which erasing one must not leave behind.
    _model(turn(TENDER, JANE, CONTACT), turn(FINISH))
    curator.add(sales, TEXT, "tender.md", mode="advanced")
    while not levels.rows(ReadingTurn):
        assert levels.round()
    (x,) = levels.rows(Extraction)
    assert x.status in ("waiting", "asking")
    levels.settle()
    (x,) = levels.rows(Extraction)
    assert x.status == "done"
    assert levels.rows(ReadingTurn) == []
    # What a kb-api of before kept of readings that ended is forgotten when kb-api starts.
    with levels.service.db.session() as s:
        s.add(ReadingTurn(extraction_id=x.id, n=1, message="{}"))
    levels.service.worker._turns_forgotten = False  # as a worker that has just begun
    levels.round()
    assert levels.rows(ReadingTurn) == []


# ---- what the reader may see ------------------------------------------------------------------


def test_the_reader_sees_the_document_s_space_and_those_above_it_alone(
    levels: Levels, curator: Person, acme: str, sales: str, kinds: dict[str, str]
) -> None:
    mine = curator.private()
    private = curator.writes(mine, kinds["people"], "Pat Private")
    above = curator.writes(acme, kinds["people"], "Pat Acme", notes="Not for agents.")
    curator.writes(sales, kinds["people"], "Pat Sales")
    # A tender of the private space leads to Pat Acme: a workspace's reader does not learn it.
    curator.writes(
        mine, kinds["tenders"], "Private bid", deadline="2026-01-01", contacts=[above["id"]]
    )
    looking = [
        call("find_entries", query="Pat", type="people"),
        call("get_entry", id=above["id"]),
        call("get_entry", id=private["id"]),
        _link("t1", "contacts", private["id"], "Pat"),
    ]
    gw = _model(
        turn(_put("t1", "tenders", "Pat", _cell("deadline", "2026-03-31")), *looking), turn(FINISH)
    )
    _read(curator, sales, levels, "Pat, 2026-03-31.", "pat.md")

    (found,) = _answers(gw, 1, "find_entries")
    assert {h["title"]: h["where"] for h in found["found"]} == {
        "Pat Sales": "here",
        "Pat Acme": "the organisation space “Acme” above this one",
    }
    seen, hidden = _answers(gw, 1, "get_entry")
    assert seen["values"] == {} and seen["linked_from"] == []  # notes are not for agents
    assert "space above" in seen["note"]
    assert hidden == {"error": f"There is no entry “{private['id']}” here or in the spaces above."}
    (link,) = _answers(gw, 1, "link")
    assert "neither a staged ref nor an entry" in link["error"]

    # Read in the private space, everything of the organisation the person reads is in reach.
    gw = _model(turn(call("find_entries", query="Pat", type="people")), turn(FINISH))
    _read(curator, mine, levels, "Pat.", "pat.md")
    (found,) = _answers(gw, 1, "find_entries")
    assert {h["title"] for h in found["found"]} == {"Pat Private", "Pat Acme", "Pat Sales"}


def test_a_link_may_name_a_known_entry_by_its_title(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    jane = curator.writes(sales, kinds["people"], "Jane Doe")
    _model(turn(TENDER, _link("t1", "contacts", "jane doe", "Contact: Jane Doe")), turn(FINISH))
    _read(curator, sales, levels)
    assert _links(levels, _entries(levels)["Website relaunch"]) == [jane["id"]]


def test_who_sees_and_decides_what_waits(
    levels: Levels, curator: Person, acme: str, sales: str, kinds: dict[str, str]
) -> None:
    unsure = _put("p1", "people", "Jane Doe", quote="Contact: Jane Doe", sure=0.5)
    _model(turn(unsure, FINISH), turn(FINISH))
    doc = _read(curator, sales, levels)
    (waiting,) = _suggestions(curator, doc)
    assert waiting["may_decide"] is True
    member = levels.person("member", "kb.org_member", *levels.at())
    assert member.get(f"/v1/documents/{doc}/suggestions").status_code == 404
    assert member.post(f"/v1/suggestions/{waiting['id']}/accept").status_code == 404
    # Who reads the space sees what waits, and only who may change it decides.
    viewer = levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))
    (seen,) = viewer.ok("GET", f"/v1/documents/{doc}/suggestions")["suggestions"]
    assert seen["id"] == waiting["id"] and seen["may_decide"] is False
    assert viewer.post(f"/v1/suggestions/{waiting['id']}/accept").status_code == 403
    assert viewer.post(f"/v1/suggestions/{waiting['id']}/decline").status_code == 403
    assert curator.post(f"/v1/suggestions/{waiting['id']}/maybe").status_code == 422
    assert curator.post("/v1/suggestions/sug_nothing/accept").status_code == 404
    curator.ok("POST", f"/v1/suggestions/{waiting['id']}/decline")
    r = curator.post(f"/v1/suggestions/{waiting['id']}/accept")
    assert r.status_code == 409
    assert levels.rows(Entry) == []

    # Erasing the document takes what waits with it.
    _model(turn(unsure, FINISH), turn(FINISH))
    doc = _read(curator, sales, levels, name="again.md")
    assert len(_suggestions(curator, doc)) == 1
    curator.call("DELETE", f"/v1/documents/{doc}")
    assert [s for s in levels.rows(Suggestion) if s.status == "open"] == []


# ---- reading again, erasing, folders -----------------------------------------------------------


def _no_ai(levels: Levels) -> list[bool]:
    from pipeline.api import _jobs

    jobs = list(_jobs.values())
    return [bool(j["params"].get("no_ai")) for j in jobs if j["type"] == "ingest_file"]


def test_a_private_file_goes_to_ai_only_when_advanced_mode_is_chosen(
    levels: Levels, acme: str, kinds: dict[str, str]
) -> None:
    ann = levels.person("ann", "kb.org_member", *levels.at())
    mine = ann.private()
    assert ann.add(mine, "Plain words.", "basic.md").status_code == 202
    assert _no_ai(levels) == [True]
    levels.settle()
    gw = _model(turn(TENDER, JANE, CONTACT, FINISH))
    assert ann.add(mine, TEXT, "advanced.md", mode="advanced").status_code == 202
    assert _no_ai(levels) == [False]
    levels.settle()
    assert len(gw.calls) == 1
    assert {e.title for e in levels.rows(Entry)} == {"Website relaunch", "Jane Doe"}


def test_a_basic_document_can_be_read_for_entries_later(
    levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(turn(TENDER, JANE, CONTACT, FINISH))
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
