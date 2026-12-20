"""A space's entries and their types as one file, and such a file taken into a space.

A file says what the space holds of its own: each entry's title, values and links, and the
definitions of the types they are of, the space's own included. It holds no files, documents,
history, proposals or news of watched pages, and not who wrote what. Those who curate a space
make one, and take one in; in a private space, its owner. As JSON::

    {"format": "pacod-kb space", "version": 1, "space": {...}, "types": [...],
     "entries": [...], "elsewhere": {id: title}}

``elsewhere`` names the entries in other spaces that the file's entries lead to.

Taking a file in, everything is looked at before anything is written:

* **Types**: the type with the same id (the folder's are ``std_<key>`` everywhere), else with the
  same key, that the space has; else one is made there like the file's, without what only an
  owner sees when the space is shared.
* **Values**: those the type has a field for, of the same kind. What cannot be read is left out,
  and said to be.
* **What is there already**: the same entry or a copy of it (its family); else, as an import
  from CSV goes, one of the type with the same title, and where both have one the same email
  address. It stays as it is, or gets what the file says. A new entry is of the family of the
  file's when that family is in the organisation and whoever takes it in may read one of it: a
  later import finds it, and erasing the original everywhere erases it too. Erasing everywhere
  reaches every space, so a family never crosses into another organisation.
* **Links** lead to the file's entries as they are here, and to entries elsewhere, by id, that
  whoever takes it in may read. Others are left out.
"""

from __future__ import annotations

import copy
import json
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import entries, types
from kb_api.access import Access
from kb_api.db import Entry, EntryLink, EntryType, Space, now, record
from kb_api.entries import DATA_MAX, Reader
from kb_api.errors import Refused, not_allowed
from kb_api.fields import (
    ELSEWHERE,
    TITLE_MAX,
    BadValue,
    Definition,
    FieldDef,
    definition,
    dump,
    tidy,
)
from kb_api.fields import read as read_value
from kb_api.importing import Existing, There
from kb_api.spaces import new_id, visible

FORMAT = "pacod-kb space"
VERSION = 1
ENTRIES_MAX = 10_000
TYPES_MAX = 500

NO_FIELD = "There is no such field here."


# ---- out -----------------------------------------------------------------------------------


def export(s: Session, access: Access, space_id: str) -> dict[str, Any]:
    """The space's entries and types, as a file says them."""
    space = visible(s, access, space_id, "define")
    reader = Reader(s, access)
    query = select(Entry).where(Entry.space_id == space.id, Entry.status == "active")
    held = list(s.scalars(query.order_by(Entry.created_at, Entry.id)))
    used = {e.type_id for e in held}
    rows = [
        t
        for t in types.available(s, space)
        if t.id in used or (t.space_id == space.id and not t.retired)
    ]
    # One no longer offered here, which entries still are of.
    rows += [reader.type(x) for x in used - {t.id for t in rows}]
    ids = {e.id for e in held}
    elsewhere: dict[str, str] = {}
    linked: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
    sources = select(Entry.id).where(Entry.space_id == space.id, Entry.status == "active")
    query_links = (
        select(EntryLink, Entry)
        .join(Entry, Entry.id == EntryLink.target_id)
        .where(EntryLink.entry_id.in_(sources))
        .order_by(EntryLink.position)
    )
    for link, target in s.execute(query_links):
        if target.id not in ids:
            if not reader.may_read(target):
                continue
            elsewhere[target.id] = target.title
        linked[link.entry_id][link.field].append(target.id)
    out = []
    shown_of: dict[str, list[FieldDef]] = {}
    for entry in held:
        if entry.type_id not in shown_of:
            of = definition(reader.type(entry.type_id).definition)
            shown_of[entry.type_id] = of.here(space.kind)
        shown = shown_of[entry.type_id]
        values = json.loads(entry.data)
        out.append(
            {
                "id": entry.id,
                "family": entry.family,
                "type": entry.type_id,
                "title": entry.title,
                "values": {
                    f.key: values[f.key]
                    for f in shown
                    if f.kind not in ELSEWHERE and f.key in values
                },
                "links": {
                    f.key: linked[entry.id][f.key]
                    for f in shown
                    if f.kind == "link" and linked[entry.id][f.key]
                },
                "created_at": entry.created_at,
                "changed_at": entry.changed_at,
            }
        )
    record(s, access.sub, "space.exported", space.id)
    return {
        "format": FORMAT,
        "version": VERSION,
        "exported_at": now(),
        "space": {"id": space.id, "name": space.name, "kind": space.kind},
        "types": [
            {
                "id": t.id,
                "key": t.key,
                "from": (
                    "installation"
                    if t.space_id is None
                    else "space"
                    if t.space_id == space.id
                    else "organisation"
                ),
                "retired": t.retired,
                "definition": json.loads(t.definition),
            }
            for t in rows
        ],
        "entries": out,
        "elsewhere": {x: elsewhere[x] for x in sorted(elsewhere)},
    }


# ---- in ------------------------------------------------------------------------------------


@dataclass(frozen=True)
class FileType:
    id: str
    key: str
    definition: dict[str, Any]


@dataclass(frozen=True)
class FileEntry:
    id: str
    type: str  # the id of one of the file's types
    title: str
    family: str = ""
    values: dict[str, Any] = field(default_factory=dict)
    links: dict[str, list[str]] = field(default_factory=dict)


@dataclass(frozen=True)
class File:
    types: list[FileType]
    entries: list[FileEntry]
    elsewhere: dict[str, str] = field(default_factory=dict)  # id -> title


@dataclass
class TypeOutcome:
    """What a type of the file is here: ``key``, and whether it was ``made``."""

    name: str
    key: str
    made: bool


@dataclass
class Outcome:
    """What became of an entry: ``add``, ``change``, ``same`` (nothing to change), ``skip``
    (there already) or ``wrong``; and what of it was left out, field -> why ("title": of the
    title). *type*: the key of its type here."""

    what: str
    title: str
    type: str
    left_out: dict[str, str] = field(default_factory=dict)


@dataclass
class Taken:
    types: list[TypeOutcome]
    entries: list[Outcome]


@dataclass
class _Type:
    source: Definition  # as the file says it
    row: EntryType  # the one here


@dataclass
class _Plan:
    """What is to become of one of the file's entries."""

    one: FileEntry
    outcome: Outcome
    entry: Entry | None = None  # the one here: there already, or made
    row: EntryType | None = None  # its type here
    of: Definition | None = None
    space_kind: str = ""
    values: dict[str, Any] = field(default_factory=dict)
    # Field -> what the file's entry leads to: ids of the file's entries, or of entries
    # elsewhere; then those of them it is to lead to.
    wanted: dict[str, list[str]] = field(default_factory=dict)
    links: dict[str, list[str]] = field(default_factory=dict)
    # Of an entry that is there already: field -> the ids it leads to and keeps, those the
    # file does not say and those that whoever takes it in does not see.
    kept: dict[str, list[str]] = field(default_factory=dict)


def take_in(
    s: Session, access: Access, space_id: str, file: File, existing: Existing
) -> Taken:
    """Take *file* into the space: see the module's docstring."""
    space = visible(s, access, space_id, "define")
    if not access.may("write", space):
        raise not_allowed()
    if len(file.entries) > ENTRIES_MAX:
        raise Refused(422, "too_many", f"A file has {ENTRIES_MAX} entries at most.")
    mapped, made = _types(s, access, space, file)
    plans = _plans(s, space, file, mapped, existing)
    reader = Reader(s, access)
    _resolve(s, reader, plans, file)
    _write(s, access, space, plans, _families(s, reader, space, file))
    record(s, access.sub, "space.imported", space.id)
    return Taken(
        [
            TypeOutcome(x.source.plural, x.row.key, x.row.id in made)
            for x in mapped.values()
        ],
        [p.outcome for p in plans],
    )


def _types(
    s: Session, access: Access, space: Space, file: File
) -> tuple[dict[str, _Type], set[str]]:
    """The file's types, by their id there, as they are here; and the ids of those made."""
    if len(file.types) > TYPES_MAX:
        raise Refused(422, "too_many", f"A file has {TYPES_MAX} types at most.")
    if len({t.id for t in file.types}) != len(file.types):
        raise Refused(422, "bad_file", "The file names a type twice.")
    available = types.available(s, space)
    there = [t for t in available if not t.retired]
    taken = {t.key for t in available}
    found: dict[str, EntryType | None] = {}
    here: dict[str, str] = {}  # the file's type id -> its key here
    sources: dict[str, Definition] = {}
    for one in file.types:
        sources[one.id] = types.parse(copy.deepcopy(one.definition))
        row = next((t for t in there if t.id == one.id), None) or next(
            (t for t in there if t.key == one.key), None
        )
        found[one.id] = row
        if row is not None:
            here[one.id] = row.key
    # Two of a file's types can have one key: an organisation's, and a workspace's of its own.
    for one in file.types:
        if found[one.id] is None:
            key = one.key if one.key not in taken else ""
            here[one.id] = key or types.key_from(sources[one.id].plural, taken)
            taken.add(here[one.id])
    keys: dict[str, str] = {}  # the file's key -> the key here, of the first type with it
    for one in file.types:
        keys.setdefault(one.key, here[one.id])
    out, made = {}, set()
    for one in file.types:
        row = found[one.id]
        if row is None:
            row = _make(s, access, space, one, sources[one.id], here[one.id], keys)
            made.add(row.id)
        out[one.id] = _Type(sources[one.id], row)
    return out, made


def _make(
    s: Session,
    access: Access,
    space: Space,
    one: FileType,
    source: Definition,
    key: str,
    keys: dict[str, str],
) -> EntryType:
    """A type in *space* like the file's *one*, of *key*; its links lead to the types they led to
    there."""
    shaped = types.as_here(source, space.kind).model_dump()
    for f in shaped["fields"]:
        f["to"] = [keys.get(x, x) for x in f["to"]]
    row = EntryType(
        id=new_id("typ"),
        space_id=space.id,
        key=key,
        definition=Definition.model_validate(shaped).model_dump_json(),
        changed_at=now(),
        changed_by=access.sub,
        copied_from=one.id if s.get(EntryType, one.id) is not None else None,
    )
    s.add(row)
    s.flush()
    record(s, access.sub, "type.added", space.id, row.id)
    return row


def _plans(
    s: Session, space: Space, file: File, mapped: dict[str, _Type], existing: Existing
) -> list[_Plan]:
    """What is to become of each of the file's entries, but for their links."""
    if len({e.id for e in file.entries}) != len(file.entries):
        raise Refused(422, "bad_file", "The file names an entry twice.")
    families = defaultdict(list)
    wanted = {e.family or e.id for e in file.entries}
    query = select(Entry).where(
        Entry.space_id == space.id, Entry.status == "active", Entry.family.in_(wanted)
    )
    for entry in s.scalars(query.order_by(Entry.created_at, Entry.id)):
        families[entry.family].append(entry)
    there: dict[str, There] = {}
    rows: dict[str, tuple[EntryType, Definition]] = {}  # by id: each read once
    claimed: set[str] = set()
    plans = []
    for one in file.entries:
        kind = mapped.get(one.type)
        title = tidy(one.title)
        plan = _Plan(one, Outcome("add", title, kind.row.key if kind else ""))
        plans.append(plan)
        if kind is None:
            plan.outcome.what = "wrong"
            plan.outcome.left_out["type"] = "Its type is not in the file."
            continue
        here = kind.row
        if here.id not in there:
            rows[here.id] = (here, definition(here.definition))
            there[here.id] = There(s, space, here.id, rows[here.id][1].here(space.kind))
        found = next(
            (e for e in families[one.family or one.id] if e.id not in claimed), None
        )
        if found is None:
            candidate = there[here.id].find(title, one.values)
            if candidate is not None and candidate.id not in claimed:
                found = candidate
        if found is not None:
            claimed.add(found.id)
            plan.entry = found
            if found.type_id not in rows:
                row = s.get_one(EntryType, found.type_id)
                rows[row.id] = (row, definition(row.definition))
            here = rows[found.type_id][0]
            if existing == "skip":
                plan.outcome.what = "skip"
                continue
            plan.outcome.what = "change"
        plan.row, plan.of = rows[here.id]
        _fill(plan, kind.source, space)
    return plans


def _fill(plan: _Plan, source: Definition, space: Space) -> None:
    """The plan's values, from the file's; what cannot be taken is left out."""
    assert plan.of is not None
    here = {f.key: f for f in plan.of.here(space.kind)}
    before = json.loads(plan.entry.data) if plan.entry is not None else {}
    values, left_out = dict(before), plan.outcome.left_out
    for key, given in plan.one.values.items():
        one, old = here.get(key), source.field(key)
        if one is None or one.kind in ELSEWHERE or not _fits(old, one):
            left_out[key] = NO_FIELD
            continue
        try:
            value = read_value(one, given, before.get(key))
        except BadValue as exc:
            left_out[key] = str(exc)
            continue
        if value is None:
            values.pop(key, None)
        else:
            values[key] = value
    for key, ids in plan.one.links.items():
        one, old = here.get(key), source.field(key)
        if one is None or one.kind != "link" or old is None or old.kind != "link":
            left_out[key] = NO_FIELD
        elif ids:
            plan.wanted[key] = list(dict.fromkeys(ids))
    plan.values, plan.space_kind = values, space.kind
    if not plan.outcome.title or len(plan.outcome.title) > TITLE_MAX:
        plan.outcome.left_out["title"] = f"This has 1 to {TITLE_MAX} characters."
        plan.outcome.what = "wrong"
    elif len(dump(values)) > DATA_MAX:
        plan.outcome.left_out["values"] = "That is too much text for one entry."
        plan.outcome.what = "wrong"
    for one in here.values():
        if one.required and one.kind != "link" and one.key not in values:
            plan.outcome.left_out[one.key] = "This is needed."
            plan.outcome.what = "wrong"


def _fits(old: FieldDef | None, new: FieldDef) -> bool:
    """Whether what a field *old* holds goes into *new*."""
    return old is not None and old.kind == new.kind and (new.long or not old.long)


def _resolve(s: Session, reader: Reader, plans: list[_Plan], file: File) -> None:
    """Where each entry is to lead (``plan.links``); the rest is left out. An entry whose required
    links would all be left out is not taken in, and links to it are then left out in turn."""
    by_id = {p.one.id: p for p in plans}
    outside = {x for p in plans for ids in p.wanted.values() for x in ids if x not in by_id}
    found = {e.id: e for e in s.scalars(select(Entry).where(Entry.id.in_(outside)))}
    readable = {x for x, e in found.items() if reader.may_read(e)}
    for plan in plans:
        if plan.outcome.what == "change" and plan.entry is not None:
            before = entries.links_of(s, plan.entry)
            targets = {x for ids in before.values() for x in ids}
            rows = {e.id: e for e in s.scalars(select(Entry).where(Entry.id.in_(targets)))}
            plan.kept = {
                key: [x for x in ids if key not in plan.wanted or not reader.may_read(rows[x])]
                for key, ids in before.items()
            }
    again = True
    while again:
        again = False
        for plan in plans:
            if plan.outcome.what not in ("add", "change"):
                continue
            assert plan.of is not None
            plan.links = {}
            for key, ids in plan.wanted.items():
                one = plan.of.field(key)
                assert one is not None
                kept = []
                for target in ids:
                    why = _why_not(reader, by_id, found, readable, plan, one, target)
                    if not why:
                        kept.append(target)
                        continue
                    name = by_id[target].outcome.title if target in by_id else ""
                    name = name or file.elsewhere.get(target, "")
                    plan.outcome.left_out[key] = f"“{name}”: {why}" if name else why
                if kept:
                    plan.links[key] = kept
            for one in plan.of.here(plan.space_kind):
                if one.required and one.kind == "link" and not (
                    plan.links.get(one.key) or plan.kept.get(one.key)
                ):
                    plan.outcome.left_out[one.key] = "This is needed."
                    plan.outcome.what, again = "wrong", True


def _why_not(
    reader: Reader,
    by_id: dict[str, _Plan],
    found: dict[str, Entry],
    readable: set[str],
    plan: _Plan,
    one: FieldDef,
    target: str,
) -> str:
    """Why the entry of *plan* is not to lead to *target* by field *one*; "" when it is."""
    if target == plan.one.id:
        return "An entry cannot lead to itself."
    if target in by_id:
        other = by_id[target]
        if other.outcome.what == "wrong":
            return "It is not taken in."
        if other.row is not None:
            key = other.row.key
        else:
            assert other.entry is not None
            key = reader.type(other.entry.type_id).key
    elif target in readable:
        key = reader.type(found[target].type_id).key
    else:
        return "It is not here."
    if one.to and key not in one.to:
        return "It is not something this can lead to."
    return ""


def _families(s: Session, reader: Reader, space: Space, file: File) -> set[str]:
    """Of the families of the file's entries, those a new entry may join: of the space's
    organisation, with an entry that whoever takes the file in may read."""
    wanted = {e.family or e.id for e in file.entries}
    query = (
        select(Entry)
        .join(Space, Space.id == Entry.space_id)
        .where(
            Entry.family.in_(wanted),
            Entry.status == "active",
            # A shared space is an organisation of its own here (they all have none).
            Space.id == space.id if space.kind == "shared"
            else Space.organisation_id == space.organisation_id,
        )
    )
    return {e.family for e in s.scalars(query) if reader.may_read(e)}


def _write(
    s: Session, access: Access, space: Space, plans: list[_Plan], families: set[str]
) -> None:
    """Make the new entries, then give every entry its links: they may lead to each other."""
    for plan in plans:
        if plan.outcome.what == "add":
            assert plan.row is not None
            family = plan.one.family or plan.one.id
            plan.entry = entries.create(
                s, space, plan.row, plan.outcome.title, plan.values, {}, access.sub,
                family if family in families else "",
            )  # fmt: skip
            record(s, access.sub, "entry.added", space.id, plan.entry.id)
    by_id = {p.one.id: p for p in plans}

    def _here(target: str) -> str:
        other = by_id.get(target)
        if other is None:
            return target
        assert other.entry is not None
        return other.entry.id

    for plan in plans:
        if plan.outcome.what not in ("add", "change"):
            continue
        assert plan.entry is not None and plan.of is not None
        linked = {key: list(ids) for key, ids in plan.kept.items()}
        for key, ids in plan.links.items():
            linked[key] = list(dict.fromkeys([*map(_here, ids), *linked.get(key, [])]))
        linked = {key: ids for key, ids in linked.items() if ids}
        if plan.outcome.what == "add":
            if linked:
                entries.lead(s, plan.entry, linked)
            continue
        title = plan.outcome.title
        if entries.save(s, plan.entry, space, plan.of, title, plan.values, linked, access.sub):
            record(s, access.sub, "entry.changed", space.id, plan.entry.id)
        else:
            plan.outcome.what = "same"
