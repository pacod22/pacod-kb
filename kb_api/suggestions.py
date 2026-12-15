"""What a reading found and left to a person (kb_api/reading_save.py), on the document's page.

- **same_as**: whether a staged entry is one there already. Accepted: that one gets what it
  lacks (in a space above: nothing is written there), and the links staged with it are made.
  Declined: a new entry is made of what was staged.
- **entry**: whether to make an entry the reader was not sure of. Accepted: made, and linked.
- **relation**: whether to link two entries. Accepted: linked.
- **value**: whether a value of an entry is to be the one the document gives. Accepted: the
  entry is changed, as by the person (its history keeps both).

Accepting is done with the rights of the person who accepts, then, on the entries as they are
then: an entry changed meanwhile is not changed over that (409). Who sees a suggestion: those
who may read the document, and, of one about an entry of another space, that entry too. Who
decides: those who may write in the document's space; for what is written elsewhere, there too.
"""

from __future__ import annotations

import json
from collections import defaultdict
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from kb_api import documents, entries
from kb_api.access import Access
from kb_api.db import Document, Entry, EntrySource, Space, Suggestion, now, record
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.fields import FieldDef, definition, plain
from kb_api.importing import Cells, Row
from kb_api.reading_save import same_value, tags_added
from kb_api.spaces import new_id
from kb_api.types import available

KINDS = ("same_as", "entry", "relation", "value")


# ---- what is shown -------------------------------------------------------------------------


def of_document(s: Session, access: Access, document_id: str) -> list[dict[str, Any]]:
    """The document's open suggestions that the person may see."""
    doc, space = documents.find(s, access, document_id)
    query = select(Suggestion).where(Suggestion.document_id == doc.id, Suggestion.status == "open")
    reader = entries.Reader(s, access)
    may_decide = access.may("write", space)
    out = []
    for one in s.scalars(query.order_by(Suggestion.made_at, Suggestion.id)):
        shown = _shown(s, reader, one)
        if shown is not None:
            out.append({**shown, "may_decide": may_decide})
    return out


def open_about(s: Session, access: Access, entry: Entry) -> list[dict[str, Any]]:
    """The documents with open suggestions about an entry, that the person may read."""
    query = (
        select(Suggestion.document_id, func.count())
        .where(Suggestion.entry_id == entry.id, Suggestion.status == "open")
        .group_by(Suggestion.document_id)
    )
    out = []
    for document_id, count in s.execute(query):
        doc = s.get(Document, document_id)
        if doc is None or doc.status == "erasing":
            continue
        space = s.get(Space, doc.space_id)
        if space is not None and access.may("read", space):
            out.append({"document": doc.id, "name": doc.name, "count": count})
    return out


def counts(s: Session, document_ids: list[str]) -> dict[str, int]:
    """How many suggestions of each document are open."""
    if not document_ids:
        return {}
    query = (
        select(Suggestion.document_id, func.count())
        .where(Suggestion.document_id.in_(document_ids), Suggestion.status == "open")
        .group_by(Suggestion.document_id)
    )
    return {document_id: int(n) for document_id, n in s.execute(query)}


def _brief(reader: entries.Reader, entry_id: str | None) -> dict[str, Any] | None:
    entry = reader.s.get(Entry, entry_id) if entry_id else None
    return reader.brief(entry) if entry is not None and reader.may_read(entry) else None


def _shown(s: Session, reader: entries.Reader, one: Suggestion) -> dict[str, Any] | None:
    """A suggestion as a person sees it; None: it is about what they may not read."""
    payload = json.loads(one.payload)
    told: dict[str, Any] = {
        "id": one.id,
        "kind": one.kind,
        "confidence": one.confidence,
        "why": one.why,
        "quote": one.quote,
        "made_at": one.made_at,
    }
    entry = _brief(reader, one.entry_id)
    if one.entry_id and entry is None:
        return None
    if one.kind == "value":
        told.update(entry=entry, field=payload["label"], value=plain(payload["value"]))
        told["before"] = plain(payload.get("before"))
    elif one.kind == "relation":
        target = _brief(reader, payload["to"])
        if target is None:
            return None
        told.update(entry=entry, field=_label(s, reader, one.entry_id, payload["field"]), to=target)
    else:
        space = s.get(Space, one.space_id)
        row = _type(s, space, payload["type"]) if space is not None else None
        told.update(
            entry=entry,
            type=payload["type"],
            type_name=definition(row.definition).name if row is not None else payload["type"],
            title=payload["title"],
            values=_values(s, one.space_id, payload),
            links=sum(
                1
                for link in payload.get("links") or []
                if all(
                    _brief(reader, link[end]) is not None
                    for end in ("from", "to")
                    if link[end] != "self"
                )
            ),
        )
    return told


def _label(s: Session, reader: entries.Reader, entry_id: str | None, key: str) -> str:
    entry = s.get(Entry, entry_id) if entry_id else None
    if entry is None:
        return key
    one = definition(reader.type(entry.type_id).definition).field(key)
    return one.label if one is not None else key


def _values(s: Session, space_id: str, payload: dict[str, Any]) -> dict[str, str]:
    """A staged entry's values by their fields' labels."""
    space = s.get(Space, space_id)
    row = _type(s, space, payload["type"]) if space is not None else None
    labels = {f.key: f.label for f in definition(row.definition).fields} if row else {}
    return {labels.get(k, k): str(v)[:300] for k, v in (payload.get("cells") or {}).items()}


# ---- deciding ------------------------------------------------------------------------------


def _open(s: Session, access: Access, suggestion_id: str) -> tuple[Suggestion, Document, Space]:
    one = s.get(Suggestion, suggestion_id, with_for_update=True)
    if one is None:
        raise not_found()
    doc, space = documents.find(s, access, one.document_id)
    if one.entry_id and _brief(entries.Reader(s, access), one.entry_id) is None:
        raise not_found()
    if one.status != "open":
        raise Refused(409, "decided", "Someone decided this meanwhile.")
    if not access.may("write", space):
        raise not_allowed()
    return one, doc, space


def decline(s: Session, access: Access, suggestion_id: str) -> dict[str, Any]:
    """Not so. A suggestion that an entry is one there already: a new one is made instead."""
    one, doc, space = _open(s, access, suggestion_id)
    made: Entry | None = None
    notes: list[str] = []
    if one.kind == "same_as":
        payload = json.loads(one.payload)
        made = _make(s, access, space, payload)
        notes = _link(s, access, made, payload.get("links") or [])
        _remember(s, one, doc, made, "added")
    _decided(s, access, one, space, "declined")
    return {"id": one.id, "status": one.status, "entry": made.id if made else None, "notes": notes}


def accept(s: Session, access: Access, suggestion_id: str) -> dict[str, Any]:
    one, doc, space = _open(s, access, suggestion_id)
    payload = json.loads(one.payload)
    notes: list[str] = []
    entry: Entry | None = None
    if one.kind == "entry":
        entry = _make(s, access, space, payload)
        notes = _link(s, access, entry, payload.get("links") or [])
        _remember(s, one, doc, entry, "added")
    elif one.kind == "same_as":
        entry = _there(s, access, one.entry_id)
        notes = _complete(s, access, one, doc, space, entry, payload)
        notes += _link(s, access, entry, payload.get("links") or [])
        if entry.space_id == space.id:
            _remember(s, one, doc, entry, "filled")
    elif one.kind == "relation":
        entry = _there(s, access, payload["from"])
        target = _there(s, access, payload["to"])
        _add_link(s, access, entry, payload["field"], target.id)
    elif one.kind == "value":
        entry = _there(s, access, one.entry_id)
        kept = json.loads(entry.data).get(payload["field"])
        if kept != payload.get("before"):
            raise Refused(409, "changed", "The entry was changed meanwhile: look at it again.")
        filled = entries.Filled(entry.title, {payload["field"]: payload["value"]})
        entry = entries.change(s, access, entry.id, entry.version, filled)
    _decided(s, access, one, space, "accepted")
    return {
        "id": one.id,
        "status": one.status,
        "entry": entry.id if entry else None,
        "notes": notes,
    }


def _decided(s: Session, access: Access, one: Suggestion, space: Space, status: str) -> None:
    one.status, one.decided_by, one.decided_at = status, access.sub, now()
    record(s, access.sub, f"suggestion.{status}", space.id, one.id)


def _there(s: Session, access: Access, entry_id: str | None) -> Entry:
    entry = s.get(Entry, entry_id) if entry_id else None
    if entry is None or not entries.Reader(s, access).may_read(entry):
        raise Refused(409, "gone", "The entry it is about is not there any more.")
    return entry


def _type(s: Session, space: Space, key: str) -> Any:
    return next((r for r in available(s, space) if r.key == key and not r.retired), None)


def _make(s: Session, access: Access, space: Space, payload: dict[str, Any]) -> Entry:
    """A new entry of what was staged, in the document's space."""
    row = _type(s, space, payload["type"])
    if row is None:
        raise Refused(409, "gone", f"There is no type “{payload['type']}” here any more.")
    here = [f for f in definition(row.definition).here(space.kind) if f.kind != "file"]
    cells = {k: v for k, v in (payload.get("cells") or {}).items() if k in {f.key for f in here}}
    reading = Cells(
        s, access, space, here, [Row(payload["title"], cells)], titled=defaultdict(list)
    )
    values, _ = reading.read(Row(payload["title"], cells))
    filled = entries.Filled(payload["title"], values)
    return entries.add(s, access, space.id, row.id, filled)


def _complete(
    s: Session,
    access: Access,
    one: Suggestion,
    doc: Document,
    space: Space,
    entry: Entry,
    payload: dict[str, Any],
) -> list[str]:
    """The entry there already gets what it lacks; what differs is put to the person anew, as
    is everything about an entry of another space."""
    there = s.get_one(Space, entry.space_id)
    here = {
        f.key: f
        for f in definition(entries.Reader(s, access).type(entry.type_id).definition).here(
            there.kind
        )
        if f.kind not in ("file", "link")
    }
    cells = {k: v for k, v in (payload.get("cells") or {}).items() if k in here}
    reading = Cells(
        s, access, space, here.values(), [Row(entry.title, cells)], titled=defaultdict(list)
    )
    values, _ = reading.read(Row(entry.title, cells))
    kept = json.loads(entry.data)
    fill: dict[str, Any] = {}
    differs: dict[str, Any] = {}
    for key, value in values.items():
        before = kept.get(key)
        if before is None:
            fill[key] = value
        elif here[key].kind == "tags":
            union, _ = tags_added(before, value)
            if union != before:
                fill[key] = union
        elif not same_value(before, value, here[key]):
            differs[key] = value
    if entry.space_id != space.id:
        differs, fill = {**fill, **differs}, {}
    if fill:
        entries.change(s, access, entry.id, entry.version, entries.Filled(entry.title, fill))
    for key, value in differs.items():
        _value_suggestion(s, one, doc, entry, here[key], kept.get(key), value, payload)
    return [f"{here[k].label}: “{plain(v)[:80]}” waits for a decision." for k, v in differs.items()]


def _value_suggestion(
    s: Session,
    one: Suggestion,
    doc: Document,
    entry: Entry,
    field: FieldDef,
    before: Any,
    value: Any,
    payload: dict[str, Any],
) -> None:
    s.add(
        Suggestion(
            id=new_id("sug"),
            extraction_id=one.extraction_id,
            document_id=doc.id,
            space_id=one.space_id,
            kind="value",
            entry_id=entry.id,
            payload=json.dumps(
                {
                    "field": field.key,
                    "label": field.label,
                    "value": value,
                    "before": before,
                    "entry_title": entry.title,
                },
                ensure_ascii=False,
            ),
            confidence=one.confidence,
            why=one.why,
            quote=str((payload.get("quotes") or {}).get(field.key) or one.quote),
            status="open",
            made_at=now(),
        )
    )


def _link(s: Session, access: Access, entry: Entry, links: list[dict[str, Any]]) -> list[str]:
    """The links staged with an entry that waited: what could not be made, in words."""
    notes = []
    for link in links:
        source = entry.id if link["from"] == "self" else link["from"]
        target = entry.id if link["to"] == "self" else link["to"]
        try:
            with s.begin_nested():
                _add_link(s, access, _there(s, access, source), link["field"], target)
        except Refused as exc:
            notes.append(f"A link was not made: {exc.message}")
    return notes


def _add_link(s: Session, access: Access, source: Entry, key: str, target: str) -> None:
    had = entries.links_of(s, source).get(key, [])
    if target in had:
        return
    filled = entries.Filled(source.title, {key: [*had, target]})
    entries.change(s, access, source.id, source.version, filled)


def _remember(s: Session, one: Suggestion, doc: Document, entry: Entry, what: str) -> None:
    if entry.space_id != doc.space_id:
        return
    source = s.get(EntrySource, (entry.id, doc.id))
    if source is None:
        source = EntrySource(entry_id=entry.id, document_id=doc.id, what=what)
        s.add(source)
    elif source.what != "added":
        source.what = what
    source.extraction_id, source.at = one.extraction_id, now()
