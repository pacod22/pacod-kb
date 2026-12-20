"""Entries: what people write down, one thing of a type at a time.

An entry has a title and values for the fields of its type (kb_api/fields.py). Links to other
entries and files are rows of their own (``EntryLink``, ``Document``). Each save is a version,
kept in ``entry_versions``; whoever saves says which version they saw, and is refused when there
is a newer one.

A link is shown only to someone who may read both ends. Saving leaves the others as they are: it
neither loses nor mentions them.
"""

from __future__ import annotations

import hashlib
import json
from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass, field
from decimal import Decimal
from typing import Any

from sqlalchemy import ColumnElement, delete, func, or_, select
from sqlalchemy.orm import Session

from kb_api import spaces
from kb_api.access import Access
from kb_api.db import (
    Document,
    Entry,
    EntryLink,
    EntryType,
    EntryVersion,
    Person,
    Proposal,
    Space,
    now,
    record,
)
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.fields import (
    ELSEWHERE,
    TITLE_MAX,
    BadValue,
    Definition,
    FieldDef,
    definition,
    dump,
    fold,
    index_text,
    links,
    plain,
    read,
    search_text,
    tidy,
)
from kb_api.spaces import new_id, visible
from kb_api.types import available, usable

PAGE_MAX = 500
DATA_MAX = 200_000  # characters of one entry's values
WORDS_MAX = 12  # of a search, that are looked for one by one
FOUND_MAX = 1000  # entries by a search's words, before the best are taken


# ---- finding -------------------------------------------------------------------------------


def find(
    s: Session, access: Access, entry_id: str, *, change: bool = False
) -> tuple[Entry, Space]:
    """The entry and its space, when the person may read it (404) and, to *change* it, write
    there (403)."""
    entry = s.get(Entry, entry_id, with_for_update=change or None)
    if entry is None or entry.status != "active":
        raise not_found()
    space = visible(s, access, entry.space_id)
    if change and not access.may("write", space):
        raise not_allowed()
    return entry, space


def with_words(words: str) -> list[ColumnElement[bool]]:
    """Conditions for the entries that have every one of *words* in them."""
    found = fold(words).split()[:WORDS_MAX]
    return [Entry.search_text.contains(word, autoescape=True) for word in found]


def type_of(s: Session, entry: Entry) -> tuple[EntryType, Definition]:
    row = s.get_one(EntryType, entry.type_id)
    return row, definition(row.definition)


# ---- what is shown -------------------------------------------------------------------------


class Reader:
    """Shows entries to one person."""

    def __init__(self, s: Session, access: Access) -> None:
        self.s, self.access = s, access
        # The levels' spaces and the shared ones: an entry of a shared space is its readers'.
        self.spaces = {x.id: x for x in (*spaces.readable(s, access), *spaces.shared(s, access))}
        self._types: dict[str, EntryType] = {}

    def type(self, type_id: str) -> EntryType:
        if type_id not in self._types:
            self._types[type_id] = self.s.get_one(EntryType, type_id)
        return self._types[type_id]

    def may_read(self, entry: Entry) -> bool:
        return entry.status == "active" and entry.space_id in self.spaces

    def brief(self, entry: Entry) -> dict[str, Any]:
        """An entry named somewhere: as a link, or as something to choose."""
        row = self.type(entry.type_id)
        of = definition(row.definition)
        return {
            "id": entry.id,
            "title": entry.title,
            "space": entry.space_id,
            "type": {"id": row.id, "key": row.key, "name": of.name, "icon": of.icon},
        }

    def links(self, entries: Iterable[Entry]) -> dict[str, dict[str, list[dict[str, Any]]]]:
        """entry -> field -> the entries it leads to, of those the person may read."""
        ids = [e.id for e in entries]
        out: dict[str, dict[str, list[dict[str, Any]]]] = defaultdict(lambda: defaultdict(list))
        query = (
            select(EntryLink, Entry)
            .join(Entry, Entry.id == EntryLink.target_id)
            .where(EntryLink.entry_id.in_(ids))
            .order_by(EntryLink.position)
        )
        for link, target in self.s.execute(query):
            if self.may_read(target):
                out[link.entry_id][link.field].append(self.brief(target))
        return out

    def linked_from(self, entry: Entry) -> list[dict[str, Any]]:
        """The entries that lead here, of those the person may read, and by which field."""
        query = (
            select(EntryLink.field, Entry)
            .join(Entry, Entry.id == EntryLink.entry_id)
            .where(EntryLink.target_id == entry.id)
        )
        out = []
        for key, source in self.s.execute(query):
            if not self.may_read(source):
                continue
            of = definition(self.type(source.type_id).definition)
            shown = of.field(key)
            if shown is None or shown not in of.here(self.spaces[source.space_id].kind):
                continue
            out.append({**self.brief(source), "by": shown.label})
        return sorted(out, key=lambda x: (x["by"], x["title"].casefold()))

    def many(self, entries: list[Entry]) -> list[dict[str, Any]]:
        """Entries with their values and links."""
        linked = self.links(entries)
        names = people(self.s, {x for e in entries for x in (e.created_by, e.changed_by)})
        out = []
        for entry in entries:
            shown = definition(self.type(entry.type_id).definition).here(
                self.spaces[entry.space_id].kind
            )
            values = json.loads(entry.data)
            out.append(
                {
                    **self.brief(entry),
                    "version": entry.version,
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
                    # Whether searches by meaning find it: not while it is new or held back.
                    "search": "held" if entry.held else "ready" if entry.indexed else "new",
                    "created_at": entry.created_at,
                    "created_by": names(entry.created_by),
                    "changed_at": entry.changed_at,
                    "changed_by": names(entry.changed_by),
                }
            )
        return out


def people(s: Session, subs: set[str]) -> Any:
    """What colleagues see each of *subs* as: a function that says it."""
    rows = s.scalars(select(Person).where(Person.sub.in_(subs)))
    known = {p.sub: p.name or p.email for p in rows}
    return lambda sub: {"sub": sub, "name": known.get(sub, "")}


# ---- lists ---------------------------------------------------------------------------------


@dataclass(frozen=True)
class Listing:
    """What a list of entries is to show."""

    type_id: str = ""
    words: str = ""
    where: tuple[tuple[str, str], ...] = ()  # field, and what it must hold
    sort: str = "title"  # a field, "title" or "changed"; with "-" before it, the other way round
    start: int = 0
    count: int = 100
    days: tuple[str, str] | None = None  # only what is between these two, both included


def listed(s: Session, access: Access, space: Space, wanted: Listing) -> tuple[list[Entry], int]:
    """A page of the entries of *space*, and how many there are in all. *days* need a type."""
    query = select(Entry).where(
        Entry.space_id == space.id, Entry.status == "active", *with_words(wanted.words)
    )
    shown: dict[str, FieldDef] = {}
    of: Definition | None = None
    if wanted.type_id:
        query = query.where(Entry.type_id == wanted.type_id)
        row = next((t for t in available(s, space) if t.id == wanted.type_id), None)
        if row is None:
            raise not_found()
        of = definition(row.definition)
        shown = {f.key: f for f in of.here(space.kind)}
    found = list(s.scalars(query))
    if wanted.days is not None:
        days, kind = wanted.days, space.kind
        found = [e for e in found if of and within(of.span(kind, json.loads(e.data)), days)]
    for key, value in wanted.where:
        if key not in shown:
            raise Refused(422, "bad_field", "There is no such field here.")
        found = [e for e in found if _holds(json.loads(e.data).get(key), value)]
    found.sort(key=lambda e: (e.title.casefold(), e.id))
    key, backwards = wanted.sort.removeprefix("-"), wanted.sort.startswith("-")
    if key == "changed":
        found.sort(key=lambda e: e.changed_at, reverse=backwards)
    elif key in shown and shown[key].kind not in ELSEWHERE:
        _sort(found, shown[key], backwards)
    elif key == "title" and backwards:
        found.reverse()
    return found[wanted.start : wanted.start + wanted.count], len(found)


def within(span: tuple[str, str] | None, days: tuple[str, str]) -> bool:
    """Whether a part of *span* is between the two *days*."""
    return span is not None and span[0] <= days[1] and span[1] >= days[0]


def _holds(value: Any, wanted: str) -> bool:
    if isinstance(value, list):
        return wanted.casefold() in (str(v).casefold() for v in value)
    return plain(value) == wanted if value is not None else wanted in ("", "no")


def _sort(entries: list[Entry], by: FieldDef, backwards: bool) -> None:
    """By a field's values; those without one come last, either way."""
    values = {e.id: json.loads(e.data).get(by.key) for e in entries}

    def _key(entry: Entry) -> Any:
        value = values[entry.id]
        if by.kind == "number":
            return Decimal(value)
        if by.kind == "money":
            return (value["currency"], Decimal(value["amount"]))
        if by.kind == "choice":
            return by.choices.index(value) if value in by.choices else len(by.choices)
        return plain(value).casefold()

    filled = [e for e in entries if values[e.id] is not None]
    blank = [e for e in entries if values[e.id] is None]
    filled.sort(key=_key, reverse=backwards)
    entries[:] = filled + blank


def choices(
    s: Session, access: Access, words: str, to: list[str], count: int
) -> list[dict[str, Any]]:
    """Entries a link may lead to: of any of the types *to* (any type, when that is empty)."""
    reader = Reader(s, access)
    query = (
        select(Entry)
        .join(EntryType, EntryType.id == Entry.type_id)
        .where(
            Entry.space_id.in_(reader.spaces), Entry.status == "active", *with_words(words)
        )
    )
    if to:
        query = query.where(EntryType.key.in_(to))
    query = query.order_by(func.lower(Entry.title)).limit(FOUND_MAX)
    found = sorted(s.scalars(query), key=lambda e: _title_first(e, words))
    return [reader.brief(e) for e in found[:count]]


def _title_first(entry: Entry, words: str) -> tuple[bool, str]:
    title = entry.title.casefold()
    return (not all(w in title for w in fold(words).split()), title)


def by_words(s: Session, chosen: list[Space], words: str, count: int) -> list[Entry]:
    """The entries of these spaces that have every one of *words* in them, the ones that have
    them in their title first."""
    conditions = with_words(words)
    if not conditions:
        return []
    query = select(Entry).where(
        Entry.space_id.in_([x.id for x in chosen]), Entry.status == "active", *conditions
    )
    query = query.order_by(func.lower(Entry.title)).limit(FOUND_MAX)
    return sorted(s.scalars(query), key=lambda e: _title_first(e, words))[:count]


# ---- saving --------------------------------------------------------------------------------


@dataclass
class Filled:
    """What someone filled in; fields it does not name stay as they are."""

    title: str
    values: dict[str, Any] = field(default_factory=dict)


def add(s: Session, access: Access, space_id: str, type_id: str, filled: Filled) -> Entry:
    space = visible(s, access, space_id, "write")
    row = usable(s, space, type_id)
    of = definition(row.definition)
    values, linked = _checked(s, access, space, of, filled, {}, {})
    entry = create(s, space, row, _title(filled.title), values, linked, access.sub)
    record(s, access.sub, "entry.added", space.id, entry.id)
    return entry


def create(
    s: Session,
    space: Space,
    row: EntryType,
    title: str,
    values: dict[str, Any],
    linked: dict[str, list[str]],
    by: str,
    family: str = "",
) -> Entry:
    """A new entry. *family*: of the entry it is a copy of."""
    stamp, entry_id = now(), new_id("ent")
    entry = Entry(
        id=entry_id,
        space_id=space.id,
        type_id=row.id,
        title=title,
        data=_packed(values),
        search_text="",
        wanted="",
        family=family or entry_id,
        created_at=stamp,
        created_by=by,
        changed_at=stamp,
        changed_by=by,
    )
    refresh(entry, space, definition(row.definition))
    s.add(entry)
    s.flush()
    _put_links(s, entry, linked)
    _keep_version(s, entry, linked)
    return entry


def change(s: Session, access: Access, entry_id: str, version: int, filled: Filled) -> Entry:
    entry, space = find(s, access, entry_id, change=True)
    if entry.version != version:
        raise Refused(409, "changed", "Someone changed this meanwhile.")
    _, of = type_of(s, entry)
    before, linked_before = json.loads(entry.data), links_of(s, entry)
    values, linked = _checked(s, access, space, of, filled, before, linked_before)
    if save(s, entry, space, of, _title(filled.title), values, linked, access.sub):
        record(s, access.sub, "entry.changed", space.id, entry.id)
    return entry


def save(
    s: Session,
    entry: Entry,
    space: Space,
    of: Definition,
    title: str,
    values: dict[str, Any],
    linked: dict[str, list[str]],
    by: str,
) -> bool:
    """Give the entry its next version; False when that would be the one it has."""
    linked_before = links_of(s, entry)
    if (title, values, linked) == (entry.title, json.loads(entry.data), linked_before):
        return False
    entry.title, entry.data, entry.version = title, _packed(values), entry.version + 1
    entry.changed_at, entry.changed_by = now(), by
    refresh(entry, space, of)
    s.flush()
    if linked != linked_before:
        s.execute(delete(EntryLink).where(EntryLink.entry_id == entry.id))
        _put_links(s, entry, linked)
    _keep_version(s, entry, linked)
    return True


def refresh(entry: Entry, space: Space, of: Definition) -> None:
    """Bring what searches go by into step with the entry and its type."""
    values, shown = json.loads(entry.data), of.here(space.kind)
    entry.search_text = search_text(entry.title, values, shown)
    entry.wanted = fingerprint(text_for_index(entry, space, of))


def text_for_index(entry: Entry, space: Space, of: Definition) -> str:
    return index_text(of.name, entry.title, json.loads(entry.data), of.here(space.kind))


def fingerprint(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def _title(given: str) -> str:
    title = tidy(given)
    if not title or len(title) > TITLE_MAX:
        message = f"This has 1 to {TITLE_MAX} characters."
        raise Refused(422, "bad_fields", message, {"title": message})
    return title


def _packed(values: dict[str, Any]) -> str:
    data = dump(values)
    if len(data) > DATA_MAX:
        raise Refused(422, "too_long", "That is too much text for one entry. Put it in a file.")
    return data


def _checked(
    s: Session,
    access: Access,
    space: Space,
    of: Definition,
    filled: Filled,
    before: dict[str, Any],
    linked_before: dict[str, list[str]],
) -> tuple[dict[str, Any], dict[str, list[str]]]:
    """The values and links the entry is to have."""
    here = {f.key: f for f in of.here(space.kind)}
    values, linked = dict(before), dict(linked_before)
    wrong: dict[str, str] = {}
    for key, given in filled.values.items():
        one = here.get(key)
        try:
            if one is None:
                raise BadValue("There is no such field here.")
            if one.kind == "file":
                raise BadValue("Files are added to the entry once it is there.")
            if one.kind == "link":
                linked[key] = _linked(s, access, one, links(given), linked_before.get(key, []))
                continue
            value = read(one, given, before.get(key))
        except BadValue as exc:
            wrong[key] = str(exc)
            continue
        if value is None:
            values.pop(key, None)
        else:
            values[key] = value
    for one in here.values():
        if one.required and one.key not in wrong and not (
            linked.get(one.key) if one.kind == "link" else one.key in values
        ):
            wrong[one.key] = "This is needed."
    if not tidy(filled.title):
        wrong["title"] = "This is needed."
    if wrong:
        raise Refused(422, "bad_fields", "Some of this is not as it should be.", wrong)
    return values, {k: ids for k, ids in linked.items() if ids}


def _linked(
    s: Session, access: Access, one: FieldDef, given: list[str], before: list[str]
) -> list[str]:
    """Where the field is to lead: to those *given*, and as before to those the person does not
    see."""
    reader = Reader(s, access)
    rows = {e.id: e for e in s.scalars(select(Entry).where(Entry.id.in_([*given, *before])))}
    for target in given:
        entry = rows.get(target)
        if entry is None or not reader.may_read(entry):
            raise BadValue("One of these is not there any more.")
        if target not in before and one.to and reader.type(entry.type_id).key not in one.to:
            raise BadValue(f"“{entry.title}” is not something this can lead to.")
    unseen = [x for x in before if x in rows and not reader.may_read(rows[x])]
    return [*given, *unseen]


def links_of(s: Session, entry: Entry) -> dict[str, list[str]]:
    query = (
        select(EntryLink).where(EntryLink.entry_id == entry.id).order_by(EntryLink.position)
    )
    out: dict[str, list[str]] = defaultdict(list)
    for link in s.scalars(query):
        out[link.field].append(link.target_id)
    return dict(out)


def lead(s: Session, entry: Entry, linked: dict[str, list[str]]) -> None:
    """Links for an entry just made, which could not have them before what they lead to was
    there (kb_api/exporting.py): its version says them too."""
    _put_links(s, entry, linked)
    kept = s.get_one(EntryVersion, (entry.id, entry.version))
    kept.data = dump({**json.loads(entry.data), **linked})


def _put_links(s: Session, entry: Entry, linked: dict[str, list[str]]) -> None:
    for key, ids in linked.items():
        for position, target in enumerate(ids):
            if target == entry.id:
                raise Refused(
                    422, "bad_fields", "An entry cannot lead to itself.",
                    {key: "An entry cannot lead to itself."},
                )
            s.add(
                EntryLink(entry_id=entry.id, field=key, target_id=target, position=position)
            )


# ---- history -------------------------------------------------------------------------------


def _keep_version(s: Session, entry: Entry, linked: dict[str, list[str]]) -> None:
    s.add(
        EntryVersion(
            entry_id=entry.id,
            version=entry.version,
            title=entry.title,
            data=dump({**json.loads(entry.data), **linked}),
            at=entry.changed_at,
            by=entry.changed_by,
        )
    )


def _ids(data: dict[str, Any], one: FieldDef) -> list[str]:
    value = data.get(one.key)
    return value if isinstance(value, list) else []


def history(s: Session, access: Access, entry: Entry, space: Space) -> list[dict[str, Any]]:
    """Every save, the newest first, with what it changed of what the person sees."""
    _, of = type_of(s, entry)
    shown = of.here(space.kind)
    reader = Reader(s, access)
    query = select(EntryVersion).where(EntryVersion.entry_id == entry.id)
    saved = list(s.scalars(query.order_by(EntryVersion.version)))
    kept = [json.loads(v.data) for v in saved]
    ids = {x for data in kept for f in shown if f.kind == "link" for x in _ids(data, f)}
    rows = s.scalars(select(Entry).where(Entry.id.in_(ids)))
    titles = {e.id: e.title for e in rows if reader.may_read(e)}
    names = people(s, {v.by for v in saved})

    def _words(one: FieldDef, data: dict[str, Any]) -> str:
        if one.kind == "link":
            return ", ".join(titles[x] for x in _ids(data, one) if x in titles)
        return plain(data.get(one.key))

    out: list[dict[str, Any]] = []
    for number, version in enumerate(saved):
        changes = []
        if number:
            if saved[number - 1].title != version.title:
                changes.append((of.title_label, saved[number - 1].title, version.title))
            for one in shown:
                before, after = _words(one, kept[number - 1]), _words(one, kept[number])
                if before != after:
                    changes.append((one.label, before, after))
            if not changes:
                continue  # a link to something the person does not see
        out.append(
            {
                "version": version.version,
                "title": version.title,
                "at": version.at,
                "by": names(version.by),
                "changes": [{"field": f, "before": b, "after": a} for f, b, a in changes],
            }
        )
    return out[::-1]


# ---- files and the end ---------------------------------------------------------------------


def file_field(s: Session, access: Access, entry_id: str, key: str) -> tuple[Entry, Space]:
    """The entry, when the person may put files in its field *key*."""
    entry, space = find(s, access, entry_id, change=True)
    _, of = type_of(s, entry)
    if not any(f.key == key and f.kind == "file" for f in of.here(space.kind)):
        raise Refused(422, "bad_field", "There is no such field here.")
    return entry, space


def erase(s: Session, access: Access, entry_id: str) -> Entry:
    entry, space = find(s, access, entry_id, change=True)
    sending = select(Document.id).where(
        Document.entry_id == entry.id, Document.status == "sending"
    )
    if s.scalars(sending.limit(1)).first() is not None:
        raise Refused(409, "busy", "A file is being added to it just now. Try again in a moment.")
    condemn(s, entry)
    record(s, access.sub, "entry.erased", space.id, entry.id)
    return entry


def erase_many(s: Session, access: Access, space_id: str, ids: list[str]) -> dict[str, Any]:
    """Several entries of one space erased at once, each as :func:`erase` would, by itself: one
    that cannot be erased is said why and leaves the others be."""
    space = visible(s, access, space_id)
    if not access.may("write", space):
        raise not_allowed()
    erased: list[dict[str, str]] = []
    refused: list[dict[str, str]] = []
    for entry_id in dict.fromkeys(ids):
        try:
            with s.begin_nested():
                entry = s.get(Entry, entry_id)
                if entry is None or entry.space_id != space.id:
                    raise not_found()
                erase(s, access, entry_id)
        except Refused as exc:
            refused.append({"id": entry_id, "code": exc.code, "message": exc.message})
        else:
            erased.append({"id": entry.id, "title": entry.title})
    return {"erased": erased, "refused": refused}


def condemn(s: Session, entry: Entry) -> None:
    """From now on nobody sees it; kb_api/worker.py does the rest."""
    entry.status = "erasing"
    s.execute(
        delete(EntryLink).where(
            or_(EntryLink.entry_id == entry.id, EntryLink.target_id == entry.id)
        )
    )
    s.execute(delete(Proposal).where(Proposal.entry_id == entry.id))


def counts(s: Session, space: Space) -> dict[str, int]:
    """How many entries of each type the space holds."""
    query = (
        select(Entry.type_id, func.count())
        .where(Entry.space_id == space.id, Entry.status == "active")
        .group_by(Entry.type_id)
    )
    return {str(type_id): int(count) for type_id, count in s.execute(query)}
