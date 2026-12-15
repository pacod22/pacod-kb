"""Advanced reading: a document is read for the entries it holds, which are then saved.

Someone adds a file in Advanced mode (or asks for a document to be read again). Once the
pipeline has read it (``ok``), an :class:`~kb_api.db.Extraction` begins, and kb_api/worker.py
takes it on in rounds:

1. **Asking.** :func:`request_for` says what the pipeline needs (pipeline/extraction.py): the
   types entries here can have, the entries already there (the pipeline sends the model only
   those the document names), and from the second round on the last proposal with what was
   wrong with it.
2. **Judging.** :func:`take` tries the proposal exactly as it would be saved, and undoes that
   (:func:`apply` in a savepoint): unknown types and fields, values that cannot be read, a
   missing title or needed field, links that lead nowhere. With the quotes the pipeline could
   not find and the second opinion's issues, that is what the next round is told to fix.
3. **Saving.** With nothing wrong, after the last round, or when a round changed nothing, what
   can be saved is: new entries are made; an entry that is there already (the same title; for
   people, not another email address) only has its empty fields filled and links added, so
   nothing a person entered is overwritten. Each is recorded as coming from the document
   (:class:`~kb_api.db.EntrySource`). The report says what became of every entry, what was left
   out and why, and which values the checks doubted.

The entries are made in the name of whoever had the document read, and only while they may
still write in its space. Values are read as an imported CSV file's cells are
(kb_api/importing.py).
"""

from __future__ import annotations

import json
from collections import defaultdict
from dataclasses import asdict, dataclass, field
from typing import Any, Literal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from kb_api import entries
from kb_api.access import Access
from kb_api.db import Document, Entry, EntrySource, EntryType, Extraction, Space, now
from kb_api.errors import Refused
from kb_api.fields import LINKS_MAX, Definition, definition, fold, tidy
from kb_api.importing import Cells, Row, There, Titled, linkable
from kb_api.pipeline_client import Run
from kb_api.spaces import new_id
from kb_api.types import available

Mode = Literal["basic", "advanced"]
OPEN = ("waiting", "asking")
ROUNDS = 3  # at most, unless KB_EXTRACT_ROUNDS says otherwise
ATTEMPTS = 3  # of one round, before the reading fails
KNOWN_MAX = 5000  # entries the pipeline is told of, the latest changed first
_PROBLEM_MAX = 1000
_PROBLEMS_MAX = 500
ERROR_MAX = 300


# ---- beginning -----------------------------------------------------------------------------


def begin(s: Session, doc: Document, by: str, *, test: bool = False) -> Extraction:
    """A new reading of *doc*, in place of the one before: a document has its last reading
    alone (what its entries came from stays with them, kb_api.db.EntrySource). *test*: a test
    of the reading agent's dev version, in place of the last test alone."""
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


def _email(of: Definition, values: dict[str, Any]) -> str:
    key = next((f.key for f in of.fields if f.kind == "email"), "")
    value = values.get(key) if key else None
    return value if isinstance(value, str) else ""


def request_for(
    s: Session, access: Access, space: Space, doc: Document, x: Extraction
) -> dict[str, Any]:
    """The body of the pipeline's /extract for the extraction's next round."""
    types = [
        _type_spec(row, definition(row.definition), space)
        for row in available(s, space)
        if not row.retired
    ]
    reader = entries.Reader(s, access)
    query = (
        select(Entry)
        .where(Entry.space_id.in_(reader.spaces), Entry.status == "active")
        .order_by(Entry.changed_at.desc())
        .limit(KNOWN_MAX)
    )
    known = []
    for entry in s.scalars(query):
        row = reader.type(entry.type_id)
        email = _email(definition(row.definition), json.loads(entry.data))
        known.append({"id": entry.id, "type": row.key, "title": entry.title, "email": email})
    later = x.round > 1 and bool(x.proposal)
    picked = routed_of(x)
    routed = None
    if picked is not None:
        every = picked.get("widened") or picked.get("by") != "model"
        routed = [t["key"] for t in types] if every else [t["key"] for t in picked["types"]]
    return {
        "project": space.project,
        "doc_id": doc.doc_id,
        "file_name": doc.name[:200],
        "path": doc.path,
        "round": x.round,
        "types": types,
        "known": known,
        "previous": json.loads(x.proposal) if later else None,
        "problems": [p[:_PROBLEM_MAX] for p in json.loads(x.problems)][:_PROBLEMS_MAX]
        if later
        else [],
        # The reading's rounds are one run of the pipeline's log, named after it.
        "run_id": x.id,
        # Its first round was given a version of the reading agent: the others run it too.
        "agent_version": x.agent_version_id,
        # And picked the types to read for, if the version has that step on.
        "routed": routed,
        # A test runs the dev version, and is its own kind of run in the log.
        "test": x.test,
    }


def routed_of(x: Extraction) -> dict[str, Any] | None:
    """What the reading's first round picked, when it did."""
    try:
        out = json.loads(x.routed) if x.routed else None
    except ValueError:
        return None
    ok = isinstance(out, dict) and isinstance(out.get("types"), list)
    return out if ok else None


def _picked(x: Extraction, result: dict[str, Any]) -> None:
    """Keep what the first round picked; once the second opinion found something of a type
    left out, the next rounds read for every type."""
    routed = result.get("routed")
    if not x.routed and isinstance(routed, dict) and isinstance(routed.get("types"), list):
        x.routed = json.dumps(routed, ensure_ascii=False)
    picked = routed_of(x)
    if result.get("widen") and picked is not None and not picked.get("widened"):
        x.routed = json.dumps({**picked, "widened": True}, ensure_ascii=False)


def pinned(x: Extraction, agent: dict[str, Any]) -> None:
    """The version of the reading agent the pipeline gave the reading's first round: its
    later rounds, and every try of a round, run it too."""
    if x.agent_version_id is not None or not agent:
        return
    version = agent.get("version_id")
    x.agent_version_id = version if isinstance(version, int) else None
    keep = ("max_rounds", "attempts", "stop_when_unchanged")
    x.settings = json.dumps({k: agent[k] for k in keep if agent.get(k) is not None})


def settings_of(x: Extraction) -> dict[str, Any]:
    try:
        out = json.loads(x.settings or "{}")
    except ValueError:
        return {}
    return out if isinstance(out, dict) else {}


def attempts_of(x: Extraction) -> int:
    """How often a round may come to nothing before the reading fails."""
    given = settings_of(x).get("attempts")
    return given if isinstance(given, int) and given >= 1 else ATTEMPTS


def logged(x: Extraction, space: Space, doc: Document) -> tuple[Run, list[dict[str, Any]]]:
    """What became of a round, as steps of the reading's run in the pipeline's log: the trial
    save's verdict, and the decision taken (another round, saved, or failed)."""
    run = Run(
        id=x.id,
        kind="reading_test" if x.test else "entry_reading",
        title=doc.name[:300],
        project=space.project,
        doc_id=doc.doc_id or None,
        actor=x.started_by,
    )
    if x.status == "failed":
        failed = {"round": x.round, "attempts": x.attempts}
        return run, [
            {"kind": "decision", "name": "failed", "status": "error", "response": failed,
             "error": x.error},
        ]  # fmt: skip
    problems = json.loads(x.problems or "[]")
    judged = x.round if x.status == "done" else x.round - 1
    steps: list[dict[str, Any]] = [
        {"kind": "check", "name": "trial save", "status": "problems" if problems else "ok",
         "response": {"round": judged, "problems": problems}},
    ]  # fmt: skip
    if x.status == "waiting":
        steps.append({"kind": "decision", "name": "another round", "response": {"round": x.round}})
    elif x.status == "done":
        report = json.loads(x.report or "{}")
        name = "would have saved" if x.test else "saved"
        steps.append({"kind": "decision", "name": name, "response": report})
    return run, steps


# ---- what the pipeline proposes -------------------------------------------------------------


@dataclass
class Found:
    """An entry the document holds, as the model wrote it."""

    type: str
    title: str
    cells: list[tuple[str, str]]  # field key, text


def found_in(proposal: dict[str, Any]) -> list[Found]:
    out = []
    for item in proposal.get("entries") or []:
        if not isinstance(item, dict):
            continue
        cells = [
            (str(c.get("field") or ""), str(c.get("text") or ""))
            for c in item.get("cells") or []
            if isinstance(c, dict)
        ]
        out.append(Found(str(item.get("type") or ""), str(item.get("title") or ""), cells))
    return out


@dataclass
class Made:
    """What became of an entry the document holds."""

    type: str  # the type's key
    title: str
    # add: made; fill: there already, empty fields filled or links added; same: there already,
    # with nothing to add; wrong: could not be saved; unknown: no such type here.
    what: str
    entry: str = ""  # its id
    left_out: dict[str, str] = field(default_factory=dict)  # field key ("title") -> why


@dataclass
class _Pending:
    found: Found
    row: EntryType
    of: Definition
    cells: dict[str, str]
    links: set[str]
    left_out: dict[str, str]


def _joined(one_kind: str, before: str, more: str) -> str | None:
    """Two cells for one field: links and tags add up; of anything else the first counts."""
    if one_kind == "link":
        return f"{before}; {more}"
    if one_kind == "tags":
        return f"{before}, {more}"
    return None


def _pending(found: Found, row: EntryType, space: Space) -> _Pending:
    of = definition(row.definition)
    here = {f.key: f for f in of.here(space.kind) if f.kind != "file"}
    cells: dict[str, str] = {}
    left_out: dict[str, str] = {}
    for key, text in found.cells:
        if not text.strip():
            continue
        one = here.get(key)
        if one is None:
            left_out[key] = f"A {of.name} has no field “{key}” here."
        elif key not in cells:
            cells[key] = text
        elif (joined := _joined(one.kind, cells[key], text)) is not None:
            cells[key] = joined
        else:
            left_out[key] = "It was given twice; the first was kept."
    links = {k for k in cells if here[k].kind == "link"}
    return _Pending(found, row, of, cells, links, left_out)


def apply(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    proposal: list[Found],
    *,
    trial: bool,
) -> list[Made]:
    """Save what the document holds; on *trial*, only say what would become of it."""
    point = s.begin_nested() if trial else None
    try:
        return _apply(s, access, space, doc, x, proposal, record=not trial)
    finally:
        if point is not None:
            point.rollback()


def _apply(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    proposal: list[Found],
    *,
    record: bool,
) -> list[Made]:
    usable = {row.key: row for row in available(s, space) if not row.retired}
    made: list[Made | None] = []
    pending: list[tuple[int, _Pending]] = []
    for found in proposal:
        row = usable.get(found.type)
        if row is None:
            why = {"type": f"There is no type “{found.type}” here."}
            made.append(Made(found.type, found.title, "unknown", left_out=why))
            continue
        pending.append((len(made), _pending(found, row, space)))
        made.append(None)

    reader = entries.Reader(s, access)
    titled: Titled = linkable(s, reader)  # what links can lead to, shared by all types
    by_type: dict[str, list[_Pending]] = defaultdict(list)
    for _, p in pending:
        by_type[p.row.id].append(p)
    cells: dict[str, Cells] = {}
    there: dict[str, There] = {}
    for type_id, group in by_type.items():
        here = [f for f in group[0].of.here(space.kind) if f.kind != "file"]
        rows = [Row(p.found.title, p.cells) for p in group]
        cells[type_id] = Cells(s, access, space, here, rows, titled=titled)
        there[type_id] = There(s, space, type_id, here)

    # Those without links first: what the others lead to is then made already.
    ordered = sorted(pending, key=lambda item: bool(item[1].links))
    later: list[tuple[_Pending, Made, dict[str, str]]] = []
    for index, p in ordered:
        one = _save(s, access, space, p, cells[p.row.id], there[p.row.id], titled)
        made[index] = one
        unresolved = {k: p.cells[k] for k in p.links if k in one.left_out}
        if unresolved and one.entry:
            # Links to an entry made after this one: tried once more, below.
            for key in unresolved:
                one.left_out.pop(key)
            later.append((p, one, unresolved))
    for p, one, unresolved in later:
        _link_later(s, access, p, one, unresolved, cells[p.row.id])
    done = [m for m in made if m is not None]
    if record:
        _remember(s, doc, x, done)
    return done


def _save(
    s: Session,
    access: Access,
    space: Space,
    p: _Pending,
    cells: Cells,
    there: There,
    titled: Titled,
) -> Made:
    title = tidy(p.found.title)
    values, unread = cells.read(Row(title, p.cells))
    left_out = {**p.left_out, **unread}
    entry = there.find(title, values) if title else None
    key = p.row.key
    try:
        with s.begin_nested():  # an entry that is refused leaves nothing behind
            if entry is None:
                filled = entries.Filled(title, values)
                entry, what = entries.add(s, access, space.id, p.row.id, filled), "add"
            else:
                before = entry.version
                more = _missing(s, entry, values, p.links)
                if more:
                    filled = entries.Filled(entry.title, more)
                    entry = entries.change(s, access, entry.id, before, filled)
                what = "fill" if entry.version != before else "same"
    except Refused as exc:
        if exc.status != 422:
            raise
        wrong = exc.fields or {"title": exc.message}
        return Made(key, title, "wrong", left_out={**wrong, **left_out})
    if what == "add":
        there.put(entry.id, title, values)
        titled[fold(entry.title)].append(entry)
    return Made(key, entry.title, what, entry.id, left_out)


def _missing(s: Session, entry: Entry, values: dict[str, Any], links: set[str]) -> dict[str, Any]:
    """Of *values*, what the entry has not: empty fields, and links it does not have yet."""
    kept, linked = json.loads(entry.data), entries.links_of(s, entry)
    more: dict[str, Any] = {}
    for key, value in values.items():
        if key in links:
            had = linked.get(key, [])
            union = list(dict.fromkeys([*had, *value]))[:LINKS_MAX]
            if union != had:
                more[key] = union
        elif key not in kept:
            more[key] = value
    return more


def _link_later(
    s: Session,
    access: Access,
    p: _Pending,
    one: Made,
    unresolved: dict[str, str],
    cells: Cells,
) -> None:
    values, unread = cells.read(Row(one.title, unresolved))
    one.left_out.update(unread)
    entry = s.get(Entry, one.entry)
    if not values or entry is None:
        return
    more = _missing(s, entry, values, p.links)
    if not more:
        return
    before = entry.version
    try:
        with s.begin_nested():
            entries.change(s, access, entry.id, before, entries.Filled(entry.title, more))
    except Refused as exc:
        if exc.status != 422:
            raise
        one.left_out.update(exc.fields or dict.fromkeys(more, exc.message))
        return
    if one.what == "same":
        one.what = "fill"


def _remember(s: Session, doc: Document, x: Extraction, made: list[Made]) -> None:
    """Which entries came from the document."""
    names = {"add": "added", "fill": "filled", "same": "same"}
    at = now()
    for one in made:
        if one.what not in names or not one.entry:
            continue
        source = s.get(EntrySource, (one.entry, doc.id))
        if source is None:
            source = EntrySource(entry_id=one.entry, document_id=doc.id)
            s.add(source)
        # Once made from it, it stays so.
        if source.what != "added":
            source.what = names[one.what]
        source.extraction_id, source.at = x.id, at


# ---- judging a round -----------------------------------------------------------------------


def _labels(s: Session, space: Space) -> dict[str, tuple[str, dict[str, str]]]:
    """type key -> its name, and its fields' labels by key (the title's too)."""
    out = {}
    for row in available(s, space):
        of = definition(row.definition)
        out[row.key] = (of.name, {"title": of.title_label, **{f.key: f.label for f in of.fields}})
    return out


def problems(
    made: list[Made], result: dict[str, Any], labels: dict[str, tuple[str, dict[str, str]]]
) -> list[str]:
    """What the next round is to fix, in words."""
    out = []
    for one in made:
        name, label = labels.get(one.type, (one.type, {}))
        reasons = "; ".join(f"{label.get(k, k)}: {why}" for k, why in one.left_out.items())
        if one.what == "unknown":
            out.append(f"“{one.title}”: {one.left_out.get('type', '')}")
        elif one.what == "wrong":
            out.append(f"{name} “{one.title}” cannot be saved: {reasons}")
        elif one.left_out:
            out.append(f"{name} “{one.title}”, left out: {reasons}")
    for q in result.get("quote_problems") or []:
        out.append(f"“{q.get('entry', '')}”, {q.get('field', '')}: {q.get('detail', '')}")
    for issue in (result.get("review") or {}).get("issues") or []:
        where = f"“{issue.get('entry', '')}”" + (
            f", {issue['field']}" if issue.get("field") else ""
        )
        out.append(f"{where}: {issue.get('kind', '')}: {issue.get('detail', '')}")
    return [p[:_PROBLEM_MAX] for p in out][:_PROBLEMS_MAX]


def _doubts(result: dict[str, Any]) -> dict[tuple[str, str], str]:
    """(entry title, field key) -> what the checks of the last round doubted about it."""
    out: dict[tuple[str, str], str] = {}
    for q in result.get("quote_problems") or []:
        out[(fold(str(q.get("entry", ""))), str(q.get("field", "")))] = str(q.get("detail", ""))
    for issue in (result.get("review") or {}).get("issues") or []:
        if issue.get("field") and issue.get("kind") in ("wrong", "unsupported"):
            key = (fold(str(issue.get("entry", ""))), str(issue["field"]))
            out.setdefault(key, str(issue.get("detail", "")))
    return out


def count(x: Extraction, result: dict[str, Any]) -> None:
    """What a round's calls used, added to the reading's."""
    usage = result.get("usage") or {}
    x.input_tokens += int(usage.get("input_tokens") or 0)
    x.output_tokens += int(usage.get("output_tokens") or 0)
    cost = usage.get("cost")
    if isinstance(cost, (int, float)):
        x.cost = str(round(float(x.cost or 0) + float(cost), 6))
        x.currency = str(usage.get("currency") or x.currency or "")
    x.model = str(result.get("model") or x.model)


def take(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    result: dict[str, Any],
    *,
    rounds: int = ROUNDS,
) -> None:
    """A round's answer: another round, or the entries saved. *rounds*: at most, unless the
    reading agent's version says otherwise; as it may say whether a round that leaves the same
    problems is the last."""
    given = settings_of(x)
    if isinstance(given.get("max_rounds"), int) and given["max_rounds"] >= 1:
        rounds = given["max_rounds"]
    stop_when_unchanged = given.get("stop_when_unchanged") is not False
    count(x, result)
    _picked(x, result)
    proposal = result.get("proposal") or {}
    found = found_in(proposal)
    labels = _labels(s, space)
    tried = apply(s, access, space, doc, x, found, trial=True)
    wrong = problems(tried, result, labels)
    unchanged = stop_when_unchanged and x.round > 1 and wrong == json.loads(x.problems or "[]")
    x.proposal = json.dumps(proposal, ensure_ascii=False)
    x.job_id, x.attempts = "", 0
    if wrong and x.round < rounds and not unchanged:
        x.round += 1
        x.problems, x.status = json.dumps(wrong, ensure_ascii=False), "waiting"
        return
    # A test reading saves nothing: its report says what would have become of each entry.
    made = apply(s, access, space, doc, x, found, trial=x.test)
    x.problems = json.dumps(wrong, ensure_ascii=False)
    x.report = json.dumps(_report(made, proposal, result, labels, x), ensure_ascii=False)
    x.status, x.finished_at = "done", now()


def _report(
    made: list[Made],
    proposal: dict[str, Any],
    result: dict[str, Any],
    labels: dict[str, tuple[str, dict[str, str]]],
    x: Extraction,
) -> dict[str, Any]:
    doubts = _doubts(result)
    lines = []
    for one in made:
        name, label = labels.get(one.type, (one.type, {}))
        doubted = {
            label.get(key, key): why
            for (title, key), why in doubts.items()
            if title == fold(one.title)
        }
        lines.append(
            {
                **asdict(one),
                "type_name": name,
                "left_out": {label.get(k, k): why for k, why in one.left_out.items()},
                "doubts": doubted if one.what in ("add", "fill", "same") else {},
            }
        )
    issues = (result.get("review") or {}).get("issues") or []
    return {
        "summary": str(proposal.get("summary") or ""),
        "types": sorted({one.type for one in made if one.what != "unknown"}),
        "entries": lines,
        "missing": [
            str(i.get("detail") or i.get("entry") or "")
            for i in issues
            if i.get("kind") == "missing_entry"
        ],
        "rounds": x.round,
        "routed": _routed_report(x, labels),
        "truncated": bool(result.get("truncated")),
        "review_error": str(result.get("review_error") or ""),
        "test": x.test,  # nothing was saved: what would have been
    }


def _routed_report(
    x: Extraction, labels: dict[str, tuple[str, dict[str, str]]]
) -> dict[str, Any] | None:
    """Which types were read for, and why, as the report says it."""
    picked = routed_of(x)
    if picked is None:
        return None
    return {
        "types": [
            {
                "key": str(t.get("key") or ""),
                "name": labels.get(str(t.get("key") or ""), (str(t.get("key") or ""), {}))[0],
                "why": str(t.get("why") or ""),
            }
            for t in picked["types"]
            if isinstance(t, dict)
        ],
        "by": str(picked.get("by") or "model"),
        "widened": bool(picked.get("widened")),
    }


def failed(x: Extraction, error: str) -> None:
    x.status, x.error, x.finished_at, x.job_id = "failed", error[:ERROR_MAX], now(), ""


# ---- what is shown -------------------------------------------------------------------------


def shown(x: Extraction | None, *, full: bool = False) -> dict[str, Any] | None:
    if x is None:
        return None
    out: dict[str, Any] = {
        "id": x.id,
        "status": x.status,
        "round": x.round,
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
