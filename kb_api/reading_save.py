"""Saving what the reader staged (kb_api/reading_tools.py): once, at the end, with decisions.

Each decision of the reader comes with how sure it is, from 0 to 1. Its version sets two
thresholds, *auto* and *suggest*:

- at or above *auto*, a decision is applied;
- from *suggest* up to *auto*, a person decides: it becomes a suggestion on the document's page
  (kb_api/suggestions.py);
- below *suggest*, it is only reported.

Which entry a staged one is:

1. The one the reader names as the same (``same_as``), as sure as *auto*; less sure, a person
   decides.
2. Else one of its type in the document's space with the same email address, then one with the
   same title (people can share a name, not an address).
3. Else the one of its type in a space above (kb_api.reading_tools.scope) with that address or
   title, if there is just one: it is linked to, and nothing is written there.
4. Else a new entry, in the document's space.

An entry there already gets what it lacks: empty fields filled, tags added (at most 30), links
added. A value other than its own is never written over, and nothing is written in a space
above: a person decides. Values and links are saved only with their quote found in the
document, its file name or its path (unless the model was given the PDF as it is, and may have
read what the text lacks).
"""

from __future__ import annotations

import json
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import entries
from kb_api.access import Access
from kb_api.db import Document, Entry, EntrySource, EntryType, Extraction, Space, Suggestion, now
from kb_api.errors import Refused
from kb_api.fields import LINKS_MAX, FieldDef, definition, fold, plain, tidy
from kb_api.importing import Cells, Row, There
from kb_api.reading_tools import Working, norm, scope
from kb_api.spaces import new_id
from kb_api.types import available

TAGS_MAX = 30
_SHORT = 80


@dataclass
class Line:
    """What became of a staged entry.

    made: a new entry; completed: one there already, given what it lacked; same: one there
    already, with nothing to add; linked: one of a space above, linked to and left as it is;
    waiting: a person decides; not_saved: it could not be saved; reported: too unsure to save;
    unknown: no such type here."""

    ref: str
    type: str
    title: str
    what: str = ""
    entry: str = ""
    where: str = ""  # the space above it is in; blank: the document's
    confidence: float = 0.0
    why: str = ""
    left_out: dict[str, str] = field(default_factory=dict)  # field key ("title") -> why
    suggested: dict[str, str] = field(default_factory=dict)  # field key -> the value proposed
    note: str = ""


@dataclass
class LinkLine:
    """What became of a staged link: linked; there (already); waiting; not_saved; reported."""

    id: str
    source: str  # the title of the entry it leads from
    field: str
    target: str
    what: str = ""
    # The entries there already at either end, by id: a report does not name them to someone
    # who may not read them.
    source_entry: str = ""
    target_entry: str = ""
    confidence: float = 0.0
    why: str = ""
    note: str = ""


@dataclass
class Suggested:
    kind: str  # same_as | entry | relation | value
    entry_id: str | None
    payload: dict[str, Any]
    confidence: float
    why: str
    quote: str


@dataclass
class Decided:
    lines: list[Line] = field(default_factory=list)
    links: list[LinkLine] = field(default_factory=list)
    suggestions: list[Suggested] = field(default_factory=list)
    # What the reader is to fix before it finishes: it cannot be saved as it is.
    problems: list[str] = field(default_factory=list)


@dataclass
class _Waiting:
    """A staged entry that waits for a person's decision: the links to it wait with it."""

    suggestion: Suggested


_SEVERAL = object()  # more than one entry of the spaces above could be the one


def save(
    s: Session,
    access: Access,
    space: Space,
    doc: Document,
    x: Extraction,
    working: Working,
    body: str,
    *,
    auto: float,
    suggest: float,
    trial: bool,
    refs: set[str] | None = None,
) -> Decided:
    """Save the working set; on *trial*, only say what would become of it. *refs*: only these
    staged entries, without links (what saving one would do)."""
    point = s.begin_nested() if trial else None
    try:
        saving = _Saving(s, access, space, doc, x, working, body, auto, suggest)
        decided = saving.run(refs, record=not trial)
    finally:
        if point is not None:
            point.rollback()
    if trial:
        _taken_back(s, decided)
    return decided


def _taken_back(s: Session, decided: Decided) -> None:
    """What a trial made was taken back: its lines name no entry, as none is there (nor will
    be by that id)."""
    ids = {line.entry for line in decided.lines if line.entry}
    ids |= {x for one in decided.links for x in (one.source_entry, one.target_entry) if x}
    if not ids:
        return
    there = set(s.scalars(select(Entry.id).where(Entry.id.in_(ids))))
    for line in decided.lines:
        if line.entry not in there:
            line.entry = ""
    for one in decided.links:
        if one.source_entry not in there:
            one.source_entry = ""
        if one.target_entry not in there:
            one.target_entry = ""


class _Saving:
    def __init__(
        self,
        s: Session,
        access: Access,
        space: Space,
        doc: Document,
        x: Extraction,
        working: Working,
        body: str,
        auto: float,
        suggest: float,
    ) -> None:
        self.s, self.access, self.space, self.doc, self.x = s, access, space, doc, x
        self.working, self.auto, self.suggest = working, auto, suggest
        self.usable = {row.key: row for row in available(s, space) if not row.retired}
        self.reader = entries.Reader(s, access)
        self.scope = {x.id: x for x in scope(s, access, space)}
        self.wider = [x for x in self.scope.values() if x.id != space.id]
        self.sources = [norm(body), norm(doc.name), norm(doc.path)]
        self.there: dict[str, There] = {}
        self.resolved: dict[str, Entry | _Waiting | None] = {}
        self.out = Decided()

    # ---- the whole -------------------------------------------------------------------------

    def run(self, refs: set[str] | None, *, record: bool) -> Decided:
        for ref, staged in self.working.entries.items():
            if refs is None or ref in refs:
                self.out.lines.append(self._entry(ref, staged))
        if refs is None:
            self._links()
        if record:
            self._remember()
            for one in self.out.suggestions:
                self.s.add(
                    Suggestion(
                        id=new_id("sug"),
                        extraction_id=self.x.id,
                        document_id=self.doc.id,
                        space_id=self.space.id,
                        kind=one.kind,
                        entry_id=one.entry_id,
                        payload=json.dumps(one.payload, ensure_ascii=False),
                        confidence=one.confidence,
                        why=one.why,
                        quote=one.quote,
                        status="open",
                        made_at=now(),
                    )
                )
        return self.out

    def quoted(self, quote: str) -> bool:
        if self.working.as_pdf:
            return True
        wanted = norm(quote)
        return bool(wanted) and any(wanted in source for source in self.sources)

    def _problem(self, line: Line, why: str) -> None:
        self.out.problems.append(f"“{line.title}” ({line.ref}): {why}")

    def _visible(self, entry_id: str) -> Entry | None:
        entry = self.s.get(Entry, entry_id) if entry_id else None
        ok = entry is not None and entry.status == "active" and entry.space_id in self.scope
        return entry if ok else None

    def _key(self, entry: Entry) -> str:
        return self.reader.type(entry.type_id).key

    # ---- an entry --------------------------------------------------------------------------

    def _entry(self, ref: str, staged: dict[str, Any]) -> Line:
        line = Line(ref, staged["type"], staged["title"])
        line.confidence, line.why = float(staged["confidence"]), str(staged["why"])
        self.resolved[ref] = None
        row = self.usable.get(staged["type"])
        if row is None:
            line.what, line.note = "unknown", f"There is no type “{staged['type']}” here."
            self._problem(line, line.note)
            return line
        here = {f.key: f for f in definition(row.definition).here(self.space.kind)}
        title = tidy(staged["title"])
        if not (self.quoted(staged["quote"]) or self.quoted(title)):
            line.what = "not_saved"
            line.note = f"Its quote “{staged['quote'][:_SHORT]}” is not in the document."
            self._problem(line, line.note)
            return line
        cells, quotes = self._cells(line, staged, here)
        reading = Cells(
            self.s,
            self.access,
            self.space,
            here.values(),
            [Row(title, cells)],
            titled=defaultdict(list),
        )
        values, unread = reading.read(Row(title, cells))
        for key, why in unread.items():
            line.left_out[key] = why
            self._problem(line, f"{here[key].label}: {why}")

        target: Entry | None = None
        same_as = staged.get("same_as")
        if same_as:
            known = self._visible(same_as["entry"])
            sure = float(same_as["confidence"])
            if known is None or self._key(known) != row.key:
                why = f"same_as names no {row.key} entry here or in the spaces above."
                line.left_out["same_as"] = why
                self._problem(line, why)
            elif sure >= self.auto:
                target = known
            elif sure >= self.suggest and line.confidence >= self.suggest:
                return self._wait_same(line, staged, known, cells, quotes, sure)
            else:
                line.note = "Perhaps the same as the entry it names, too unsure to say."
        if target is None:
            found = self._match(row, here, title, values)
            if found is _SEVERAL:
                line.what = "not_saved"
                line.note = (
                    "More than one entry of the spaces above could be it: name the one with "
                    "same_as."
                )
                self._problem(line, line.note)
                return line
            target = found if isinstance(found, Entry) else None

        if line.confidence < self.suggest:
            line.what, line.entry = "reported", target.id if target else ""
            line.note = line.note or "Too unsure to save."
            self.resolved[ref] = target  # what is there anyway can still be linked to
            return line
        if target is None:
            return self._new(line, row, title, values, cells, quotes)
        line.entry = target.id
        self.resolved[ref] = target
        if target.space_id == self.space.id:
            self._complete(line, target, here, values, quotes)
        else:
            line.what, line.where = "linked", self.scope[target.space_id].name
            self._propose(line, target, here, values, quotes, fill=True)
        return line

    def _cells(
        self, line: Line, staged: dict[str, Any], here: dict[str, FieldDef]
    ) -> tuple[dict[str, str], dict[str, str]]:
        """The staged values by field, with their quotes; those not quoted left out."""
        cells: dict[str, str] = {}
        quotes: dict[str, str] = {}
        for cell in staged["cells"]:
            key, text = cell["field"], cell["text"]
            one = here.get(key)
            if one is None or one.kind in ("link", "file"):
                line.left_out[key] = "There is no such field to fill here."
                continue
            if not self.quoted(cell["quote"]):
                why = f"Its quote “{cell['quote'][:_SHORT]}” is not in the document."
                line.left_out[key] = why
                self._problem(line, f"{one.label}: {why}")
                continue
            if key not in cells:
                cells[key], quotes[key] = text, cell["quote"]
            elif one.kind == "tags":
                cells[key] = f"{cells[key]}, {text}"
            else:
                line.left_out[key] = "It was given twice; the first was kept."
        return cells, quotes

    def _match(
        self, row: EntryType, here: dict[str, FieldDef], title: str, values: dict[str, Any]
    ) -> Entry | object | None:
        """The entry there already that this is: in the document's space by its email address,
        then by its title; else the one in a space above; :data:`_SEVERAL` if more than one."""
        emails = [f.key for f in here.values() if f.kind == "email"][:1]
        email = fold(str(values.get(emails[0]) or "")) if emails else ""
        if email:
            found = self._by_email(row.key, emails[0], email, [self.space.id])
            if found:
                return found[0]
        there = self.there.get(row.id)
        if there is None:
            there = self.there[row.id] = There(self.s, self.space, row.id, here.values())
        entry = there.find(title, values)
        if entry is not None or not self.wider:
            return entry
        wider = [x.id for x in self.wider]
        found = self._by_email(row.key, emails[0], email, wider) if email else []
        if not found:
            query = select(Entry).where(
                Entry.space_id.in_(wider), Entry.status == "active", *entries.with_words(title)
            )
            found = [
                e
                for e in self.s.scalars(query.limit(200))
                if fold(e.title) == fold(title)
                and self._key(e) == row.key
                and not self._other_email(e, emails, email)
            ]
        if len(found) > 1:
            return _SEVERAL
        return found[0] if found else None

    def _by_email(self, type_key: str, key: str, email: str, places: list[str]) -> list[Entry]:
        query = select(Entry).where(
            Entry.space_id.in_(places), Entry.status == "active", *entries.with_words(email)
        )
        return [
            e
            for e in self.s.scalars(query.order_by(Entry.created_at).limit(200))
            if self._key(e) == type_key and fold(str(json.loads(e.data).get(key) or "")) == email
        ]

    def _other_email(self, entry: Entry, keys: list[str], email: str) -> bool:
        theirs = fold(str(json.loads(entry.data).get(keys[0]) or "")) if keys else ""
        return bool(email and theirs and theirs != email)

    def _new(
        self,
        line: Line,
        row: EntryType,
        title: str,
        values: dict[str, Any],
        cells: dict[str, str],
        quotes: dict[str, str],
    ) -> Line:
        if line.confidence < self.auto:
            payload = {
                "ref": line.ref,
                "type": row.key,
                "title": title,
                "cells": cells,
                "quotes": quotes,
                "links": [],
            }
            line.what = "waiting"
            self.resolved[line.ref] = _Waiting(self._suggest("entry", None, payload, line))
            return line
        try:
            with self.s.begin_nested():  # an entry that is refused leaves nothing behind
                entry = entries.add(
                    self.s, self.access, self.space.id, row.id, entries.Filled(title, values)
                )
        except Refused as exc:
            if exc.status != 422:
                raise
            line.what = "not_saved"
            line.left_out.update(exc.fields or {"title": exc.message})
            for key, why in (exc.fields or {"title": exc.message}).items():
                self._problem(line, f"{key}: {why}")
            return line
        there = self.there.get(row.id)
        if there is not None:
            there.put(entry.id, title, values)
        line.what, line.entry = "made", entry.id
        self.resolved[line.ref] = entry
        return line

    def _wait_same(
        self,
        line: Line,
        staged: dict[str, Any],
        known: Entry,
        cells: dict[str, str],
        quotes: dict[str, str],
        sure: float,
    ) -> Line:
        """A person decides whether it is the entry the reader thinks: if so, that one gets
        what it lacks; if not, a new one is made."""
        payload = {
            "ref": line.ref,
            "type": staged["type"],
            "title": tidy(staged["title"]),
            "cells": cells,
            "quotes": quotes,
            "links": [],
            "same_as_why": staged["same_as"]["why"],
        }
        line.what, line.entry = "waiting", known.id
        line.note = "Whether it is that entry, a person decides."
        suggestion = self._suggest("same_as", known.id, payload, line, confidence=sure)
        self.resolved[line.ref] = _Waiting(suggestion)
        return line

    def _complete(
        self,
        line: Line,
        entry: Entry,
        here: dict[str, FieldDef],
        values: dict[str, Any],
        quotes: dict[str, str],
    ) -> None:
        """Fill what the entry of the document's space lacks; what differs goes to a person."""
        fill, differs = self._compare(line, entry, here, values)
        if fill and line.confidence >= self.auto:
            before = entry.version
            try:
                with self.s.begin_nested():
                    entries.change(
                        self.s, self.access, entry.id, before, entries.Filled(entry.title, fill)
                    )
            except Refused as exc:
                if exc.status not in (409, 422):
                    raise
                line.left_out.update(exc.fields or dict.fromkeys(fill, exc.message))
            line.what = "completed" if entry.version != before else "same"
        elif fill:
            differs.update(fill)  # not sure enough: a person decides
            line.what = "same"
        else:
            line.what = "same"
        self._values(line, entry, here, differs, quotes)
        if differs and line.what == "same":
            line.what = "waiting"

    def _propose(
        self,
        line: Line,
        entry: Entry,
        here: dict[str, FieldDef],
        values: dict[str, Any],
        quotes: dict[str, str],
        *,
        fill: bool,
    ) -> None:
        """What is new about an entry of a space above: a person decides."""
        more, differs = self._compare(line, entry, here, values)
        self._values(line, entry, here, {**(more if fill else {}), **differs}, quotes)

    def _compare(
        self, line: Line, entry: Entry, here: dict[str, FieldDef], values: dict[str, Any]
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """Of *values*, what the entry lacks (with tags added up) and what differs."""
        kept = json.loads(entry.data)
        fill: dict[str, Any] = {}
        differs: dict[str, Any] = {}
        for key, value in values.items():
            one, before = here[key], kept.get(key)
            if before is None:
                fill[key] = value
            elif one.kind == "tags":
                union, past = tags_added(before, value)
                if past:
                    line.left_out[key] = f"At most {TAGS_MAX} tags; left out: {', '.join(past)}"
                if union != before:
                    fill[key] = union
            elif not same_value(before, value, one):
                differs[key] = value
        return fill, differs

    def _values(
        self,
        line: Line,
        entry: Entry,
        here: dict[str, FieldDef],
        proposed: dict[str, Any],
        quotes: dict[str, str],
    ) -> None:
        kept = json.loads(entry.data)
        for key, value in proposed.items():
            line.suggested[key] = plain(value)[:200]
            payload = {
                "field": key,
                "label": here[key].label,
                "value": value,
                "before": kept.get(key),
                "entry_title": entry.title,
            }
            self._suggest("value", entry.id, payload, line, quote=quotes.get(key, ""))

    def _suggest(
        self,
        kind: str,
        entry_id: str | None,
        payload: dict[str, Any],
        line: Line,
        *,
        confidence: float | None = None,
        quote: str = "",
    ) -> Suggested:
        staged = self.working.entries.get(line.ref) or {}
        one = Suggested(
            kind=kind,
            entry_id=entry_id,
            payload=payload,
            confidence=line.confidence if confidence is None else confidence,
            why=line.why,
            quote=(quote or str(staged.get("quote") or ""))[:2000],
        )
        self.out.suggestions.append(one)
        return one

    # ---- links -----------------------------------------------------------------------------

    def _end(self, given: str) -> Entry | _Waiting | None:
        if given in self.working.entries:
            return self.resolved.get(given)
        return self._visible(given)

    def _title_of(self, given: str) -> str:
        if given in self.working.entries:
            return str(self.working.entries[given]["title"])
        entry = self._visible(given)
        return entry.title if entry is not None else given

    def _links(self) -> None:
        adding: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
        waiting_on: dict[str, list[LinkLine]] = defaultdict(list)
        for staged in self.working.links:
            one = LinkLine(
                id=staged["id"],
                source=self._title_of(staged["from"]),
                field=staged["field"],
                target=self._title_of(staged["to"]),
                confidence=float(staged["confidence"]),
                why=str(staged["why"]),
            )
            self.out.links.append(one)
            source, target = self._end(staged["from"]), self._end(staged["to"])
            one.source_entry = source.id if isinstance(source, Entry) else ""
            one.target_entry = target.id if isinstance(target, Entry) else ""
            if not self.quoted(staged["quote"]):
                one.what = "not_saved"
                one.note = f"Its quote “{staged['quote'][:_SHORT]}” is not in the document."
                self.out.problems.append(f"Link {one.id}: {one.note}")
            elif source is None or target is None:
                one.what = "not_saved"
                gone = one.source if source is None else one.target
                one.note = f"“{gone}” is not saved."
            elif one.confidence < self.suggest:
                one.what, one.note = "reported", "Too unsure to link."
            elif isinstance(source, _Waiting) and isinstance(target, _Waiting):
                one.what, one.note = "reported", "Both ends wait for a person's decision."
            elif isinstance(source, _Waiting) or isinstance(target, _Waiting):
                self._link_waits(one, staged, source, target)
            elif (why := self._wrong_link(source, staged["field"], target)) is not None:
                one.what, one.note = "not_saved", why
                self.out.problems.append(f"Link {one.id}: {why}")
            elif source.space_id != self.space.id or one.confidence < self.auto:
                one.what = "waiting"
                payload = {
                    "from": source.id,
                    "field": staged["field"],
                    "to": target.id,
                    "from_title": source.title,
                    "to_title": target.title,
                }
                self.out.suggestions.append(
                    Suggested(
                        "relation",
                        source.id,
                        payload,
                        one.confidence,
                        one.why,
                        str(staged["quote"])[:2000],
                    )
                )
            elif target.id in entries.links_of(self.s, source).get(staged["field"], []):
                one.what = "there"
            else:
                adding[source.id][staged["field"]].append(target.id)
                waiting_on[source.id].append(one)
        for source_id, more in adding.items():
            self._add_links(source_id, more, waiting_on[source_id])

    def _link_waits(
        self,
        one: LinkLine,
        staged: dict[str, Any],
        source: Entry | _Waiting,
        target: Entry | _Waiting,
    ) -> None:
        """A link to or from an entry that waits for a person: it waits with it."""
        if isinstance(source, Entry) and source.space_id != self.space.id:
            one.what, one.note = "reported", "It leads from a space above to what waits."
            return
        waits = source if isinstance(source, _Waiting) else target
        assert isinstance(waits, _Waiting)
        link = {
            "from": "self" if isinstance(source, _Waiting) else source.id,
            "field": staged["field"],
            "to": "self" if isinstance(target, _Waiting) else target.id,
            "quote": str(staged["quote"])[:2000],
        }
        waits.suggestion.payload["links"].append(link)
        one.what = "waiting"

    def _wrong_link(self, source: Entry, key: str, target: Entry) -> str | None:
        of = definition(self.reader.type(source.type_id).definition)
        one, kind = of.field(key), self.scope[source.space_id].kind
        if one is None or one.kind != "link" or one not in of.here(kind):
            return f"“{source.title}” has no link field “{key}”."
        if one.to and self._key(target) not in one.to:
            return f"{one.label} does not lead to “{target.title}”."
        return None

    def _add_links(self, source_id: str, more: dict[str, list[str]], lines: list[LinkLine]) -> None:
        entry = self.s.get_one(Entry, source_id)
        had = entries.links_of(self.s, entry)
        union = {
            key: list(dict.fromkeys([*had.get(key, []), *ids]))[:LINKS_MAX]
            for key, ids in more.items()
        }
        try:
            with self.s.begin_nested():
                entries.change(
                    self.s, self.access, entry.id, entry.version, entries.Filled(entry.title, union)
                )
        except Refused as exc:
            if exc.status not in (409, 422):
                raise
            for one in lines:
                one.what, one.note = "not_saved", str(exc.fields or exc.message)[:300]
            return
        for one in lines:
            one.what = "linked"
        for line in self.out.lines:
            if line.entry == entry.id and line.what == "same":
                line.what = "completed"

    # ---- what came from the document -------------------------------------------------------

    def _remember(self) -> None:
        names = {"made": "added", "completed": "filled", "same": "same", "waiting": "same"}
        at = now()
        for line in self.out.lines:
            if line.what not in names or not line.entry:
                continue
            entry = self.s.get(Entry, line.entry)
            if entry is None or entry.space_id != self.space.id:
                continue
            source = self.s.get(EntrySource, (line.entry, self.doc.id))
            if source is None:
                source = EntrySource(entry_id=line.entry, document_id=self.doc.id)
                self.s.add(source)
            if source.what != "added":  # once made from it, it stays so
                source.what = names[line.what]
            source.extraction_id, source.at = self.x.id, at


def _plural(one: str, other: str) -> bool:
    """Whether *other* is *one* in the plural: with s or es, or y as ies. Not of a word shorter
    than three letters, which is more often an abbreviation (IT is not ITS)."""
    if len(one) < 3:
        return False
    return other in (f"{one}s", f"{one}es") or (one.endswith("y") and other == f"{one[:-1]}ies")


def same_tag(a: str, b: str) -> bool:
    """One tag in another form: case-blind, a singular the same as its plural (link budget,
    Link budgets)."""
    a, b = a.casefold(), b.casefold()
    return a == b or _plural(a, b) or _plural(b, a)


def tags_added(before: Any, more: Any) -> tuple[list[str], list[str]]:
    """The tags added up, at most :data:`TAGS_MAX`, and those past it. A tag the entry has in
    another form (:func:`same_tag`) is not added again: the entry keeps its own."""
    have = [str(t) for t in before] if isinstance(before, list) else []
    added: list[str] = []
    for tag in more if isinstance(more, list) else []:
        if not any(same_tag(str(tag), t) for t in (*have, *added)):
            added.append(str(tag))
    room = max(0, TAGS_MAX - len(have))
    return [*have, *added[:room]], added[room:]


def same_value(before: Any, value: Any, one: FieldDef) -> bool:
    if before == value:
        return True
    if isinstance(before, str) and isinstance(value, str):
        if one.long:
            return norm(value) in norm(before)
        return norm(before) == norm(value)
    return False
