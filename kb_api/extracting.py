"""Advanced reading: the reader, an agent, reads a document for the entries it holds.

Someone adds a file in Advanced mode (or asks for a document to be read again). Once the
pipeline has read it (``ok``), an :class:`~kb_api.db.Extraction` begins, and kb_api/worker.py
takes it on turn by turn:

1. **A turn.** :func:`turn_body` is what the pipeline needs for the reader's next turn
   (pipeline/reading.py): the types entries here can have, kb-api's tools, the conversation so
   far, and the second opinion when the reader asked for one.
2. **The tools.** :func:`take_turn` keeps what the model answered and runs the tools it called
   (kb_api/reading_tools.py): looking up entries and reading the document, staging entries and
   links, checking them. Their answers are the next turn's news.
3. **The end.** When the reader calls ``finish`` (refused once while something staged cannot
   be saved, or while a second opinion its version wants is missing), or when its budget is
   spent, what it staged is saved with decisions (kb_api/reading_save.py). The report says what
   became of every entry and link, and what waits for a person.

The reader decides what to do and in what order; what it may look at, what is saved and what
it may spend is decided here. The entries are made in the name of whoever had the document
read, and only while they may still write in its space. A test reading (the Agent editor)
saves nothing and puts nothing to anyone: its report says what would have been.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from typing import Any, Literal

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from kb_api import reading_save
from kb_api.access import Access
from kb_api.db import (
    Document,
    Entry,
    EntrySource,
    EntryType,
    Extraction,
    ReadingTurn,
    Space,
    now,
)
from kb_api.fields import Definition, definition
from kb_api.pipeline_client import Run
from kb_api.reading_tools import (
    DEFAULT_TOOLS,
    FINISH,
    SECOND_OPINION,
    Near,
    Tools,
    Working,
    answer_text,
    definitions,
)
from kb_api.spaces import new_id
from kb_api.types import available

Mode = Literal["basic", "advanced"]
OPEN = ("waiting", "asking")
ATTEMPTS = 3  # of one turn, before the reading stops
ERROR_MAX = 300
# What a version of the reader that says nothing sets (pipeline/agents/effective.py).
AUTO, SUGGEST = 0.8, 0.4
MAX_TURNS, MAX_COST, REVIEW_MANY = 60, 1.0, 15
# The conversation after its beginning, at most: past it, the model would forget its start.
CHARS_MAX = 600_000
NEAR = 0.8  # of the budget, after which the reader is told to finish
QUERIES_MAX = 10  # searches by meaning in one turn
NUDGE = (
    "Go on with the tools: look up and stage what the document holds, check it, and call "
    "finish when you are done."
)
_LINES_LOGGED = 60


# ---- beginning -----------------------------------------------------------------------------


def begin(s: Session, doc: Document, by: str, *, test: bool = False) -> Extraction:
    """A new reading of *doc*, in place of the one before: a document has its last reading
    alone (what its entries came from stays with them, kb_api.db.EntrySource). *test*: a test
    of the reader's dev version, in place of the last test alone."""
    s.execute(delete(Extraction).where(Extraction.document_id == doc.id, Extraction.test.is_(test)))
    x = Extraction(
        id=new_id("ext"),
        document_id=doc.id,
        space_id=doc.space_id,
        status="waiting",
        started_at=now(),
        started_by=by,
        finished_at=None,
        test=test,
    )
    s.add(x)
    return x


def latest(s: Session, document_ids: list[str]) -> dict[str, Extraction]:
    """The reading of each document that had one (not a test)."""
    query = select(Extraction).where(
        Extraction.document_id.in_(document_ids), Extraction.test.is_(False)
    )
    return {x.document_id: x for x in s.scalars(query)}


def test_of(s: Session, document_id: str) -> Extraction | None:
    """The document's last test reading, if it had one."""
    query = select(Extraction).where(
        Extraction.document_id == document_id, Extraction.test.is_(True)
    )
    return s.scalars(query).first()


def unfinished(s: Session) -> list[Extraction]:
    query = select(Extraction).where(Extraction.status.in_(OPEN))
    return list(s.scalars(query.order_by(Extraction.started_at)))


def forget_ended(s: Session) -> None:
    """The conversation of a reading is kept only while it is under way. It holds what the reader
    was shown of entries, which erasing an entry must not leave behind: once the reading is done
    or failed, only the pipeline's log keeps the texts, and that log blanks an erased entry's.
    (A reading read again, or of an erased document, goes with its rows: ON DELETE CASCADE.)"""
    under_way = select(Extraction.id).where(Extraction.status.in_(OPEN))
    s.execute(delete(ReadingTurn).where(ReadingTurn.extraction_id.not_in(under_way)))


# ---- what the pipeline is asked ------------------------------------------------------------


def _type_spec(row: EntryType, of: Definition, space: Space) -> dict[str, Any]:
    return {
        "key": row.key,
        "name": of.name,
        "plural": of.plural,
        "about": of.about,
        "title_label": of.title_label,
        "fields": [
            {
                "key": f.key,
                "label": f.label,
                "kind": f.kind,
                "hint": f.hint,
                "choices": list(f.choices),
                "to": list(f.to),
                "required": f.required,
                "long": f.long,
            }
            for f in of.here(space.kind)
            if f.kind != "file"
        ],
    }


def type_specs(s: Session, space: Space) -> list[dict[str, Any]]:
    return [
        _type_spec(row, definition(row.definition), space)
        for row in available(s, space)
        if not row.retired
    ]


def conversation(s: Session, x: Extraction) -> list[dict[str, Any]]:
    query = select(ReadingTurn).where(ReadingTurn.extraction_id == x.id)
    return [json.loads(t.message) for t in s.scalars(query.order_by(ReadingTurn.n))]


def turn_body(s: Session, space: Space, doc: Document, x: Extraction) -> dict[str, Any]:
    """The body of the pipeline's /reading/turn for the reading's next turn."""
    w = Working.of(x)
    if not w.types:
        # The first turn: the types and tools stay as they are now for the whole reading.
        w.types = type_specs(s, space)
        w.tools = definitions(w.types)
        x.working = w.dump()
    review = None
    if w.review is not None:
        review = {"call_id": w.review["call_id"], "focus": w.review["focus"], "staged": w.staged()}
    return {
        "project": space.project,
        "doc_id": doc.doc_id,
        "file_name": doc.name[:200],
        "path": doc.path[:500],
        "turn": x.turns + 1,
        "types": w.types,
        "tools": w.tools,
        "messages": conversation(s, x),
        "review": review,
        # The reading's turns are one run of the pipeline's log, named after it.
        "run_id": x.id,
        # Its first turn was given a version of the reader: the others run it too.
        "agent_version": x.agent_version_id,
        # A test runs the dev version, and is its own kind of run in the log.
        "test": x.test,
    }


def pinned(x: Extraction, agent: dict[str, Any]) -> None:
    """The version of the reader the pipeline gave the reading's first turn: every later turn
    runs it too, and kb-api applies its tools, thresholds and budget."""
    if x.agent_version_id is not None or not agent:
        return
    version = agent.get("version_id")
    x.agent_version_id = version if isinstance(version, int) else None
    x.settings = json.dumps({k: v for k, v in agent.items() if v is not None})


def settings_of(x: Extraction) -> dict[str, Any]:
    try:
        out = json.loads(x.settings or "{}")
    except ValueError:
        return {}
    return out if isinstance(out, dict) else {}


def _number(given: dict[str, Any], key: str, default: float) -> float:
    value = given.get(key)
    return float(value) if isinstance(value, (int, float)) and value >= 0 else default


def attempts_of(x: Extraction) -> int:
    """How often a turn may come to nothing before the reading stops."""
    given = settings_of(x).get("attempts")
    return given if isinstance(given, int) and given >= 1 else ATTEMPTS


def thresholds(given: dict[str, Any]) -> tuple[float, float]:
    """auto and suggest (kb_api/reading_save.py)."""
    auto = _number(given, "auto_confidence", AUTO)
    return auto, min(auto, _number(given, "suggest_confidence", SUGGEST))


def run_of(x: Extraction, space: Space, doc: Document) -> Run:
    """The reading's run of the pipeline's log, which its turns are in too."""
    return Run(
        id=x.id,
        kind="reading_test" if x.test else "entry_reading",
        title=doc.name[:300],
        project=space.project,
        doc_id=doc.doc_id or None,
        actor=x.started_by,
    )


def count(x: Extraction, result: dict[str, Any]) -> None:
    """What a turn's calls used, added to the reading's."""
    usage = result.get("usage") or {}
    x.input_tokens += int(usage.get("input_tokens") or 0)
    x.output_tokens += int(usage.get("output_tokens") or 0)
    x.cached_tokens += int(usage.get("cached_tokens") or 0)
    cost = usage.get("cost")
    if isinstance(cost, (int, float)):
        x.cost = str(round(float(x.cost or 0) + float(cost), 6))
        x.currency = str(usage.get("currency") or x.currency or "")
    x.model = str(result.get("model") or x.model)


# ---- a turn's answer -----------------------------------------------------------------------


@dataclass
class _Reading:
    """A reading as one turn of it is taken: what its tools and its end work on."""

    s: Session
    access: Access
    space: Space
    doc: Document
    x: Extraction
    w: Working
    given: dict[str, Any]  # the version's settings (:func:`settings_of`)
    body: str

    def save(self, *, trial: bool, refs: set[str] | None = None) -> reading_save.Decided:
        auto, suggest = thresholds(self.given)
        return reading_save.save(
            self.s,
            self.access,
            self.space,
            self.doc,
            self.x,
            self.w,
            self.body,
            auto=auto,
            suggest=suggest,
            trial=trial,
            refs=refs,
        )


def _keep(s: Session, x: Extraction, messages: list[dict[str, Any]]) -> int:
    """Add *messages* to the conversation; how many characters they hold."""
    last = s.scalar(select(func.max(ReadingTurn.n)).where(ReadingTurn.extraction_id == x.id))
    n, size = (last or 0) + 1, 0
    for message in messages:
        text = json.dumps(message, ensure_ascii=False)
        s.add(ReadingTurn(extraction_id=x.id, n=n, message=text))
        n, size = n + 1, size + len(text)
    return size


def _arguments(text: Any) -> dict[str, Any] | None:
    try:
        out = json.loads(text or "{}")
    except (TypeError, ValueError):
        return None
    return out if isinstance(out, dict) else None


def take_turn(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    result: dict[str, Any],
    *,
    body: str,
    meant: dict[str, list[str]],
    near: dict[str, list[Near]] | None = None,
) -> list[dict[str, Any]]:
    """What the model answered in a turn: its tools run, their answers kept for the next turn;
    or, at the end, what it staged saved. The steps of the reading's run that say so. *meant*
    and *near*: what searches of the pipeline found for the turn's find_entries and
    search_passages, by query (asked before, outside the transaction)."""
    w, given = Working.of(x), settings_of(x)
    count(x, result)
    x.turns += 1
    x.job_id, x.attempts = "", 0
    if x.turns == 1:
        w.as_pdf, w.doc_chars = bool(result.get("as_pdf")), int(result.get("doc_chars") or 0)
    added = [m for m in result.get("added") or [] if isinstance(m, dict)]
    if w.review is not None:  # the pipeline answered the second opinion asked for
        w.reviews += 1
        w.issues = list((result.get("review") or {}).get("issues") or [])[:100]
        w.review = None
    said = str(result.get("text") or "").strip()
    if said and not w.plan:
        w.plan = said[:2000]

    here = _Reading(s, access, space, doc, x, w, given, body)
    tools = Tools(s, access, space, w, given, body, meant, near, doc.id)
    types = {t["key"]: t for t in w.types}
    allowed = set(given.get("tools") or DEFAULT_TOOLS)
    answers: list[tuple[str, dict[str, Any]]] = []
    steps: list[dict[str, Any]] = []
    done = False
    calls = [c for c in result.get("tool_calls") or [] if isinstance(c, dict)]
    for call in calls:
        w.calls += 1
        name, call_id = str(call.get("name") or ""), str(call.get("id") or "")
        args = _arguments(call.get("arguments"))
        if args is None:
            answer: dict[str, Any] = {"error": "Its arguments are not a JSON object."}
        elif name not in allowed:
            answer = {"error": f"There is no tool “{name}”."}
        elif name == SECOND_OPINION:
            if w.review is None:
                w.review = {"call_id": call_id, "focus": str(args.get("focus") or "")[:2000]}
                steps.append(
                    {"kind": "tool", "name": name, "request": args, "response": {"asked": True}}
                )
                continue  # the pipeline answers it, at the start of the next turn
            answer = {"error": "A second opinion was asked for in this turn already."}
        elif name == FINISH:
            answer, done = _finish(here, args)
        else:
            answer = _run(here, tools, name, args, types)
        answers.append((call_id, answer))
        steps.append(
            {
                "kind": "tool",
                "name": name,
                "request": args,
                "response": answer,
                "status": "error" if "error" in answer else "ok",
            }
        )
        if done:
            break

    news: list[dict[str, Any]] = []
    if not done and not calls:
        if w.nudged:
            w.stopped = "words"
            done = True
        else:
            w.nudged = True
            news.append({"role": "user", "content": NUDGE})
    over = "" if done else _over(x, w, given)
    if over:
        w.stopped, done = over, True
    elif not done and answers and _near(x, w, given):
        left = int(_number(given, "max_turns", MAX_TURNS)) - x.turns
        answers[-1][1]["budget"] = (
            f"This reading's budget is nearly spent ({max(left, 0)} turns left): check what "
            "you staged and call finish."
        )
    news = [
        *(
            {"role": "tool", "tool_call_id": call_id, "content": answer_text(answer)}
            for call_id, answer in answers
        ),
        *news,
    ]
    w.chars += _keep(s, x, [*added, *news])
    if done:
        steps += _commit(here)
    x.working = w.dump()
    if not done:
        x.status = "waiting"
    return steps


def _run(
    here: _Reading, tools: Tools, name: str, args: dict[str, Any], types: dict[str, dict[str, Any]]
) -> dict[str, Any]:
    if name == "find_entries":
        return tools.find_entries(str(args.get("query") or ""), args.get("type") or None)
    if name == "get_entry":
        return tools.get_entry(str(args.get("id") or ""))
    if name == "search_passages":
        return tools.search_passages(str(args.get("query") or ""))
    if name == "read_document":
        start, length = args.get("start"), args.get("length")
        return tools.read_document(
            start if isinstance(start, int) else 0, length if isinstance(length, int) else None
        )
    if name == "find_in_document":
        return tools.find_in_document(str(args.get("text") or ""))
    if name == "put_entry":
        out = tools.put_entry(args, types)
        if "staged" in out:
            decided = here.save(trial=True, refs={out["staged"]})
            would = _would(decided.lines[0]) if decided.lines else {}
            left_out = {**out.get("left_out", {}), **would.get("left_out", {})}
            out.update(would, **({"left_out": left_out} if left_out else {}))
        return out
    if name == "link":
        return tools.link(args, types)
    if name == "drop":
        return tools.drop(str(args.get("what") or ""))
    if name == "check":
        return _checked(here.save(trial=True))
    return {"error": f"There is no tool “{name}”."}


_WOULD = {
    "made": "It would be made.",
    "completed": "The entry already there would be given what it lacks.",
    "same": "The entry already there holds all of it.",
    "linked": "It is an entry of a space above: it would be linked to, and left as it is.",
    "waiting": "A person would decide.",
    "not_saved": "It could not be saved.",
    "reported": "Too unsure to save: it would only be reported.",
    "unknown": "There is no such type here.",
}


def _would(line: reading_save.Line) -> dict[str, Any]:
    """What saving a staged entry would do, as the reader is told it."""
    out: dict[str, Any] = {"would": line.what, "meaning": _WOULD.get(line.what, "")}
    if line.entry:
        out["entry"] = line.entry
    if line.where:
        out["in"] = line.where
    if line.suggested:
        out["to_a_person"] = line.suggested
    if line.left_out:
        out["left_out"] = line.left_out
    if line.note:
        out["note"] = line.note
    return out


def _checked(decided: reading_save.Decided) -> dict[str, Any]:
    links: dict[str, int] = {}
    for one in decided.links:
        links[one.what] = links.get(one.what, 0) + 1
    out: dict[str, Any] = {
        "entries": [
            {"ref": line.ref, "title": line.title, **_would(line)} for line in decided.lines
        ],
        "links": links,
        "links_not_saved": [
            {"id": one.id, "note": one.note} for one in decided.links if one.what == "not_saved"
        ],
        "to_a_person": len(decided.suggestions),
    }
    if decided.problems:
        out["problems"] = decided.problems[:50]
    return out


def _review_wanted(w: Working, given: dict[str, Any]) -> bool:
    """Whether the version wants a second opinion before the reading ends."""
    if SECOND_OPINION not in (given.get("tools") or []):
        return False
    when = given.get("review_required") or "never"
    auto, _ = thresholds(given)
    staged = len(w.entries) + len(w.links)
    many = int(_number(given, "review_many", REVIEW_MANY))
    return bool(
        when == "always"
        or (when == "many" and staged > many)
        or (when == "unsure" and any(c < auto for c in w.confidences()))
    )


def _finish(here: _Reading, args: dict[str, Any]) -> tuple[dict[str, Any], bool]:
    """The gate: refused once while something cannot be saved, and once while a second
    opinion the version wants is missing."""
    w = here.w
    w.summary = str(args.get("summary") or "")[:2000]
    decided = here.save(trial=True)
    if decided.problems and "problems" not in w.refused:
        w.refused.append("problems")
        return {
            "error": "Not finished: some of it cannot be saved as it is. Fix it and finish, "
            "or finish again to save what can be.",
            "problems": decided.problems[:50],
        }, False
    if _review_wanted(w, here.given) and w.reviews == 0 and "review" not in w.refused:
        w.refused.append("review")
        return {"error": "Not finished: ask for a second opinion first (second_opinion)."}, False
    return {"finished": True}, True


def _over(x: Extraction, w: Working, given: dict[str, Any]) -> str:
    """What of the budget is spent: turns, cost, length; blank: none."""
    if x.turns >= int(_number(given, "max_turns", MAX_TURNS)):
        return "turns"
    most = _number(given, "max_cost", MAX_COST)
    if most and float(x.cost or 0) >= most:
        return "cost"
    return "length" if w.chars >= CHARS_MAX else ""


def _near(x: Extraction, w: Working, given: dict[str, Any]) -> bool:
    turns = int(_number(given, "max_turns", MAX_TURNS))
    most = _number(given, "max_cost", MAX_COST)
    return (
        turns - x.turns <= 3
        or bool(most and float(x.cost or 0) >= NEAR * most)
        or w.chars >= NEAR * CHARS_MAX
    )


# ---- the end -------------------------------------------------------------------------------


def _commit(here: _Reading) -> list[dict[str, Any]]:
    """Save what was staged (a test's, on trial): the reading is done. The steps that say so."""
    x = here.x
    decided = here.save(trial=x.test)
    x.report = json.dumps(report(here.s, here.space, x, here.w, decided), ensure_ascii=False)
    x.status, x.finished_at, x.job_id = "done", now(), ""
    x.working = here.w.dump()
    return _decisions(x, decided)


def stop(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    error: str,
    *,
    body: str | None,
) -> list[dict[str, Any]]:
    """A turn went wrong for good: what was staged is saved all the same, as at the end of the
    budget; with nothing staged, the reading failed."""
    w = Working.of(x)
    if body is None or not (w.entries or w.links):
        failed(x, error)
        spent = {"turns": x.turns, "attempts": x.attempts}
        return [
            {
                "kind": "decision",
                "name": "failed",
                "status": "error",
                "response": spent,
                "error": x.error,
            }
        ]
    w.stopped = "error"
    x.error = error[:ERROR_MAX]
    return _commit(_Reading(s, access, space, doc, x, w, settings_of(x), body))


def failed(x: Extraction, error: str) -> None:
    x.status, x.error, x.finished_at, x.job_id = "failed", error[:ERROR_MAX], now(), ""


def _labels(s: Session, space: Space) -> dict[str, tuple[str, dict[str, str]]]:
    """type key -> its name, and its fields' labels by key (the title's too)."""
    out = {}
    for row in available(s, space):
        of = definition(row.definition)
        out[row.key] = (of.name, {"title": of.title_label, **{f.key: f.label for f in of.fields}})
    return out


def report(
    s: Session, space: Space, x: Extraction, w: Working, decided: reading_save.Decided
) -> dict[str, Any]:
    labels = _labels(s, space)
    every = {k: v for _, (_, fields) in labels.items() for k, v in fields.items()}
    lines = []
    for line in decided.lines:
        name, label = labels.get(line.type, (line.type, {}))
        lines.append(
            {
                **asdict(line),
                "type_name": name,
                "left_out": {label.get(k, k): why for k, why in line.left_out.items()},
                "suggested": {label.get(k, k): v for k, v in line.suggested.items()},
            }
        )
    return {
        "agent": True,  # the reader as an agent wrote it (not the fixed reader's rounds)
        "summary": w.summary,
        "plan": w.plan,
        "types": sorted({line.type for line in decided.lines if line.what != "unknown"}),
        "entries": lines,
        "links": [
            {**asdict(one), "field_label": every.get(one.field, one.field)} for one in decided.links
        ],
        "suggestions": len(decided.suggestions),
        "problems": decided.problems[:50],
        "issues": w.issues[:50],
        "reviews": w.reviews,
        "turns": x.turns,
        "calls": w.calls,
        "stopped": w.stopped,
        "error": x.error,
        "test": x.test,  # nothing was saved: what would have been
    }


def _decisions(x: Extraction, decided: reading_save.Decided) -> list[dict[str, Any]]:
    """The decisions of the end, as steps of the reading's run."""
    counted: dict[str, int] = {}
    for line in decided.lines:
        counted[line.what] = counted.get(line.what, 0) + 1
    steps: list[dict[str, Any]] = [
        {
            "kind": "decision",
            "name": "would have saved" if x.test else "saved",
            "response": {
                "entries": counted,
                "links": len(decided.links),
                "to_a_person": len(decided.suggestions),
                "turns": x.turns,
            },
        },
    ]
    for line in decided.lines[:_LINES_LOGGED]:
        steps.append(
            {
                "kind": "decision",
                "name": f"{line.what}: {line.title}"[:128],
                "response": {
                    "type": line.type,
                    "entry": line.entry,
                    "confidence": line.confidence,
                    "why": line.why,
                    "note": line.note,
                    "left_out": line.left_out,
                    "to_a_person": line.suggested,
                },
            }
        )
    for one in decided.links[:_LINES_LOGGED]:
        steps.append(
            {
                "kind": "decision",
                "name": f"{one.what}: {one.source} › {one.field} → {one.target}"[:128],
                "response": {
                    "to": one.target,
                    "confidence": one.confidence,
                    "why": one.why,
                    "note": one.note,
                },
            }
        )
    return steps


# ---- what is shown -------------------------------------------------------------------------


def shown(x: Extraction | None, *, full: bool = False) -> dict[str, Any] | None:
    if x is None:
        return None
    out: dict[str, Any] = {
        "id": x.id,
        "status": x.status,
        "round": x.round,
        "turns": x.turns,
        "error": x.error,
        "started_at": x.started_at,
        "finished_at": x.finished_at,
        "test": x.test,
    }
    if full:
        out.update(
            model=x.model,
            input_tokens=x.input_tokens,
            output_tokens=x.output_tokens,
            cached_tokens=x.cached_tokens,
            cost=x.cost,
            currency=x.currency,
            report=json.loads(x.report) if x.report else None,
        )
    return out


def sources(s: Session, entry: Entry) -> list[dict[str, Any]]:
    """The documents of the entry's space that it was made or completed from."""
    query = (
        select(EntrySource, Document)
        .join(Document, Document.id == EntrySource.document_id)
        .where(EntrySource.entry_id == entry.id, Document.space_id == entry.space_id)
        .order_by(EntrySource.at)
    )
    return [
        {"document": doc.id, "name": doc.name, "path": doc.path, "what": src.what, "at": src.at}
        for src, doc in s.execute(query).all()
    ]
