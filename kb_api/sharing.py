"""Taking entries and documents into a wider space: proposing it, deciding on it, copying.

Someone who may change an entry or a document proposes it to a space above its own: from a
private space to a workspace or to the organisation, from a workspace to the organisation. The
proposal keeps an :class:`Offer`, what is proposed as it is at that moment; those who curate
the space see that and not the original. When one of them approves, a copy appears there, or
goes into an entry that is there already. From then on the two live by themselves; what changes
in the original is proposed anew.

An offer never has what only the owner of a private space sees, and a copy leads only to what
is in its own space or in the organisation's.
"""

from __future__ import annotations

import difflib
import json
from collections.abc import Collection
from dataclasses import asdict, dataclass, field
from typing import Any

from sqlalchemy import ColumnElement, or_, select, update
from sqlalchemy.orm import Session

from kb_api import documents, entries, types
from kb_api.access import Access
from kb_api.db import (
    Copy,
    Document,
    Entry,
    EntryType,
    EntryVersion,
    Notice,
    Proposal,
    Space,
    now,
    record,
)
from kb_api.entries import Reader
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.fields import Definition, definition, dump, fold, tidy
from kb_api.spaces import new_id

SHARED = "workspace"  # any kind of space whose readers are many: no owner's fields there
NOTE_MAX = 500
MINE_MAX = 20  # of a person's proposals that are decided
ALIKE_MAX = 5
ALIKE_TITLES = 0.85  # how much of two titles is the same, at least

Values = dict[str, Any]
Links = dict[str, list[str]]


# ---- what is proposed ----------------------------------------------------------------------


@dataclass(frozen=True)
class Offer:
    """What is proposed, of an entry or a document."""

    title: str
    version: str  # of the original; a document's added_at
    type_id: str = ""
    values: Values = field(default_factory=dict)
    links: Links = field(default_factory=dict)
    files: dict[str, str] = field(default_factory=dict)  # that go along: id -> added_at
    seen: dict[str, str] = field(default_factory=dict)  # that it has

    def dump(self) -> str:
        return dump(asdict(self))

    @classmethod
    def load(cls, data: str) -> Offer:
        return cls(**json.loads(data))


def offer_of(s: Session, entry: Entry, leave_out: Collection[str] = ()) -> Offer:
    _, of = entries.type_of(s, entry)
    here = of.here(SHARED)
    keys = {f.key for f in here}
    files = {
        d.id: d.added_at
        for d in documents.files_of(s, entry.id)
        if d.status == "ok" and d.field in keys
    }
    return Offer(
        title=entry.title,
        version=str(entry.version),
        type_id=entry.type_id,
        values={k: v for k, v in json.loads(entry.data).items() if k in keys},
        links={k: ids for k, ids in entries.links_of(s, entry).items() if k in keys},
        files={k: stamp for k, stamp in files.items() if k not in leave_out},
        seen=files,
    )


def offer_of_document(doc: Document) -> Offer:
    return Offer(title=doc.title or doc.name, version=doc.added_at)


def carried(source: Definition, there: Definition, values: Values) -> Values:
    """Of *values* of the one type, what the other type has a field for."""
    kept = {}
    for f in there.here(SHARED):
        old = source.field(f.key)
        fits = old is not None and old.kind == f.kind and (f.long or not old.long)
        if fits and f.key in values:
            kept[f.key] = values[f.key]
    return kept


# ---- where it may go, and what is there ----------------------------------------------------


def reach(s: Session, access: Access, space: Space) -> list[Space]:
    """The spaces that what is in *space* can be proposed to, by this person.

    The organisation is among them even for someone who does not read it: those who curate it
    do, and the one who proposes learns only what they decide."""
    if space.kind in ("organisation", "shared") or not access.may("write", space):
        # A shared space is in no organisation: what is in it is proposed nowhere.
        return []
    inside = s.scalars(
        select(Space).where(
            Space.organisation_id == space.organisation_id, Space.status == "active"
        )
    )
    found = [
        x
        for x in inside
        if x.kind == "organisation"
        or (x.kind == "workspace" and space.kind == "private" and access.may("read", x))
    ]
    return sorted(found, key=lambda x: (x.kind == "organisation", x.name.casefold()))


def copy_in(s: Session, source_id: str, space: Space) -> tuple[Copy, Entry | Document] | None:
    """The copy of an entry or document that *space* has."""
    entry = select(Copy, Entry).join(Entry, Entry.id == Copy.entry_id)
    there = entry.where(
        Copy.source_id == source_id, Entry.space_id == space.id, Entry.status == "active"
    )
    for copy, made in s.execute(there.order_by(Copy.at.desc())):
        return copy, made
    doc = select(Copy, Document).join(Document, Document.id == Copy.document_id)
    kept = doc.where(
        Copy.source_id == source_id,
        Document.space_id == space.id,
        Document.status != "erasing",
    )
    for copy, found in s.execute(kept.order_by(Copy.at.desc())):
        return copy, found
    return None


def _standing(s: Session, space: Space, ids: Collection[str]) -> dict[str, str]:
    """For those of the entries *ids* that *space* or its organisation has: which one there.
    That is the entry itself or one of its family, which came from the same."""
    organisation = types.organisation_of(s, space)
    places = [space.id, *([organisation.id] if organisation is not None else [])]
    family = {e.id: e.family for e in s.scalars(select(Entry).where(Entry.id.in_(ids)))}
    found = s.scalars(
        select(Entry).where(
            Entry.family.in_(set(family.values())),
            Entry.space_id.in_(places),
            Entry.status == "active",
        )
    ).all()
    out = {}
    for wanted, name in family.items():
        mine = [e for e in found if e.family == name]
        mine.sort(key=lambda e: (e.id != wanted, places.index(e.space_id), e.created_at))
        if mine:
            out[wanted] = mine[0].id
    return out


def _links_there(s: Session, space: Space, of: Definition, links: Links) -> Links:
    """Where the copy of an entry with *links* leads to."""
    standing = _standing(s, space, {x for ids in links.values() for x in ids})
    keys = {f.key for f in of.here(SHARED) if f.kind == "link"}
    out = {
        key: list(dict.fromkeys(standing[x] for x in ids if x in standing))
        for key, ids in links.items()
        if key in keys
    }
    return {key: ids for key, ids in out.items() if ids}


def _behind(s: Session, copy: Copy, source: Entry | Document, space: Space) -> bool:
    """Whether the original has changed since it was copied, in what the copy's readers see."""
    if isinstance(source, Document):
        return source.status == "ok" and source.added_at != copy.source_version
    offer, taken = offer_of(s, source), json.loads(copy.data)
    if any(taken.get("files", {}).get(k) != stamp for k, stamp in offer.seen.items()):
        return True
    if offer.version == copy.source_version:
        return False
    _, of = entries.type_of(s, source)
    base = _base(s, copy, source, of)
    if base is None:
        return True
    title, values, links = base
    return (offer.title, offer.values, _links_there(s, space, of, offer.links)) != (
        title, values, _links_there(s, space, of, links),
    )


def _base(
    s: Session, copy: Copy, source: Entry, of: Definition
) -> tuple[str, Values, Links] | None:
    """The original's title, values and links as they were when it was copied."""
    if not copy.source_version.isdigit():
        return None
    saved = s.get(EntryVersion, (source.id, int(copy.source_version)))
    if saved is None:
        return None
    data = json.loads(saved.data)
    here = [f for f in of.here(SHARED) if f.key in data]
    return (
        saved.title,
        {f.key: data[f.key] for f in here if f.kind != "link"},
        {f.key: data[f.key] for f in here if f.kind == "link"},
    )


# ---- proposing -----------------------------------------------------------------------------


def _open(s: Session, source_id: str, space: Space) -> Proposal | None:
    return s.scalars(
        select(Proposal).where(
            Proposal.space_id == space.id,
            Proposal.status == "open",
            or_(Proposal.entry_id == source_id, Proposal.document_id == source_id),
        )
    ).first()


def _original(s: Session, access: Access, source_id: str) -> tuple[Entry | Document, Space]:
    """The entry or document, when the person may propose it: who may change it."""
    if s.get(Entry, source_id) is not None:
        return entries.find(s, access, source_id, change=True)
    doc, space = documents.find(s, access, source_id)
    if not access.may("write", space):
        raise not_allowed()
    if doc.status == "erasing" or doc.entry_id is not None:
        raise not_found()  # a file goes with its entry
    return doc, space


def propose(
    s: Session,
    access: Access,
    source_id: str,
    space_id: str,
    note: str = "",
    leave_out: Collection[str] = (),
) -> Proposal:
    """Propose an entry or document to a space. *leave_out*: files that stay behind."""
    source, home = _original(s, access, source_id)
    space = next((x for x in reach(s, access, home) if x.id == space_id), None)
    if space is None:
        raise not_found()
    is_entry = isinstance(source, Entry)
    if isinstance(source, Entry):
        if s.get_one(EntryType, source.type_id).retired:
            raise Refused(409, "type_retired", "Its type is no longer offered.")
        offer = offer_of(s, source, leave_out)
    else:
        if source.status != "ok":
            raise Refused(409, "not_ready", "It can be proposed once it has been read.")
        offer = offer_of_document(source)
    there = copy_in(s, source.id, space)
    if there is not None and not _behind(s, there[0], source, space):
        raise Refused(409, "same", "What is there is the same.")
    note = tidy(note, lines=True)[:NOTE_MAX]
    proposal = _open(s, source.id, space)
    if proposal is None:
        proposal = Proposal(
            id=new_id("prp"),
            space_id=space.id,
            source_space_id=home.id,
            entry_id=source.id if is_entry else None,
            document_id=None if is_entry else source.id,
            data=offer.dump(),
            note=note,
            made_at=now(),
            made_by=access.sub,
        )
        s.add(proposal)
    else:
        proposal.data, proposal.note = offer.dump(), note
        proposal.made_at, proposal.made_by = now(), access.sub
        proposal.revision += 1
    s.flush()
    record(s, access.sub, "proposal.made", space.id, proposal.id)
    return proposal


def withdraw(s: Session, access: Access, proposal_id: str) -> None:
    proposal = s.get(Proposal, proposal_id, with_for_update=True)
    if proposal is None or proposal.status != "open":
        raise not_found()
    home = s.get(Space, proposal.source_space_id)
    if home is None or not access.may("write", home):
        raise not_found()
    s.delete(proposal)
    record(s, access.sub, "proposal.withdrawn", proposal.space_id, proposal.id)


# ---- deciding ------------------------------------------------------------------------------


@dataclass(frozen=True)
class Decision:
    """How someone takes over what was proposed."""

    revision: int  # of the proposal, as it was seen
    type_id: str = ""  # the type there that it is to have; blank: its own
    into: str = ""  # the entry there that it goes into
    version: int = 0  # of that entry, as it was seen
    # field (or "title") -> "now", "proposed" or "both": what that entry has afterwards
    picks: dict[str, str] = field(default_factory=dict)
    leave_out: frozenset[str] = frozenset()  # files
    replace: bool = False  # the document of the same name there


def to_decide(s: Session, access: Access, proposal_id: str, *, change: bool = False) -> Proposal:
    """An open proposal that this person decides on."""
    proposal = s.get(Proposal, proposal_id, with_for_update=change or None)
    if proposal is None or proposal.status != "open":
        raise not_found()
    space, home = s.get(Space, proposal.space_id), s.get(Space, proposal.source_space_id)
    if space is None or not access.may("curate", space):
        raise not_found()
    if home is None or home.status != "active":  # its owner left: nobody sees what is theirs
        raise not_found()
    return proposal


def decline(s: Session, access: Access, proposal_id: str, reason: str) -> Proposal:
    proposal = to_decide(s, access, proposal_id, change=True)
    _decided(proposal, "declined", access.sub)
    proposal.reason = tidy(reason, lines=True)[:NOTE_MAX]
    record(s, access.sub, "proposal.declined", proposal.space_id, proposal.id)
    return proposal


def _decided(proposal: Proposal, status: str, by: str) -> None:
    proposal.status, proposal.data = status, ""
    proposal.decided_at, proposal.decided_by = now(), by


def approve(
    s: Session, access: Access, proposal_id: str, decision: Decision
) -> Entry | Document:
    """Take what was proposed into the space: the copy."""
    proposal = to_decide(s, access, proposal_id, change=True)
    if proposal.revision != decision.revision:
        raise Refused(409, "proposed_anew", "It was proposed anew meanwhile. Look again.")
    space, offer = s.get_one(Space, proposal.space_id), Offer.load(proposal.data)
    made: Entry | Document
    if proposal.entry_id is not None:
        source = s.get_one(Entry, proposal.entry_id)
        made = _approve_entry(s, access, source, offer, space, proposal.made_by, decision)
    else:
        doc = s.get_one(Document, proposal.document_id)
        if not _as_seen(doc, offer.version):
            raise Refused(
                409, "changed",
                "It was replaced after it was proposed. It must be proposed again.",
            )
        made = take_document(
            s, access, doc, space, proposal.made_by, replace=decision.replace
        )
    _decided(proposal, "approved", access.sub)
    record(s, access.sub, "proposal.approved", space.id, made.id)
    return made


def _approve_entry(
    s: Session,
    access: Access,
    source: Entry,
    offer: Offer,
    space: Space,
    by: str,
    decision: Decision,
) -> Entry:
    there = copy_in(s, source.id, space)
    into = there[1].id if there is not None else decision.into
    if not into:
        return take(s, access, source, offer, space, by, decision)
    entry = _merge_entry(s, access, source, offer, space, by, decision, into)
    _copy_files(s, space, entry, offer, by, decision.leave_out)
    _note_copy(s, access, source.id, entry, offer)
    return entry


def take(
    s: Session,
    access: Access,
    source: Entry,
    offer: Offer,
    space: Space,
    by: str,
    decision: Decision | None = None,
) -> Entry:
    """Make a copy of an entry in *space*, by the offer. *by*: whose entry it is there."""
    original = s.get_one(EntryType, offer.type_id)
    row = _type_for(s, access, original, space, decision.type_id if decision else "")
    of = definition(row.definition)
    values = carried(definition(original.definition), of, offer.values)
    links = _links_there(s, space, of, offer.links)
    entry = entries.create(s, space, row, offer.title, values, links, by, source.family)
    record(s, by, "entry.added", space.id, entry.id)
    _copy_files(s, space, entry, offer, by, decision.leave_out if decision else ())
    _lead_here(s, space, source, entry, by)
    _note_copy(s, access, source.id, entry, offer)
    return entry


def take_document(
    s: Session,
    access: Access,
    source: Document,
    space: Space,
    by: str,
    *,
    replace: bool = False,
) -> Document:
    """Make a copy of a document in *space*. *replace*: over another one of its name."""
    there = copy_in(s, source.id, space)
    taken = _of_name(s, space, source.name, None, source.path)
    if there is None and not replace and taken is not None:
        raise Refused(409, "name_taken", f"“{source.name}” is there already.")
    doc = _copy_document(s, space, source, by)
    _note_copy(s, access, source.id, doc, offer_of_document(source))
    return doc


def _merge_entry(
    s: Session,
    access: Access,
    source: Entry,
    offer: Offer,
    space: Space,
    by: str,
    decision: Decision,
    into: str,
) -> Entry:
    entry = s.get(Entry, into, with_for_update=True)
    if entry is None or entry.space_id != space.id or entry.status != "active":
        raise Refused(409, "gone", "The entry it was to go into is not there any more.")
    if entry.version != decision.version:
        raise Refused(409, "changed", "Someone changed that entry meanwhile. Look again.")
    row, of = entries.type_of(s, entry)
    original = s.get_one(EntryType, offer.type_id)
    fitting = type_there(s, original, space)
    if copy_in(s, source.id, space) is None and row.id not in (
        fitting.id if fitting is not None else "", decision.type_id,
    ):
        raise Refused(422, "bad_type", "That entry is of another type.")
    values = carried(definition(original.definition), of, offer.values)
    links = _links_there(s, space, of, offer.links)
    title, values, links = _picked(
        s, access, entry, of, (offer.title, values, links), decision.picks
    )
    if entries.save(s, entry, space, of, title, values, links, by):
        record(s, by, "entry.changed", space.id, entry.id)
    if copy_in(s, source.id, space) is None:
        _lead_here(s, space, source, entry, by)
    if entry.family != source.family:
        s.execute(
            update(Entry).where(Entry.family == source.family).values(family=entry.family)
        )
    return entry


def _picked(
    s: Session,
    access: Access,
    entry: Entry,
    of: Definition,
    offered: tuple[str, Values, Links],
    picks: dict[str, str],
) -> tuple[str, Values, Links]:
    """What the entry is to have: field by field what it has, what is offered, or both."""
    title, values, links = offered
    reader = Reader(s, access)
    values_now, links_now = json.loads(entry.data), entries.links_of(s, entry)
    rows = {
        e.id: e
        for e in s.scalars(
            select(Entry).where(Entry.id.in_([x for ids in links_now.values() for x in ids]))
        )
    }
    out, linked = dict(values_now), dict(links_now)
    for f in of.here(SHARED):
        pick = picks.get(f.key, "proposed")
        if pick == "now" or f.kind == "file":
            continue
        if f.kind == "link":
            here, offers = links_now.get(f.key, []), links.get(f.key, [])
            unseen = [x for x in here if x in rows and not reader.may_read(rows[x])]
            ids = [*(here if pick == "both" else []), *offers, *unseen]
            linked[f.key] = [x for x in dict.fromkeys(ids) if x != entry.id]
        elif pick == "both" and f.kind == "tags":
            tags = {t.casefold(): t for t in [*values.get(f.key, []), *out.get(f.key, [])]}
            if tags:
                out[f.key] = sorted(tags.values(), key=str.casefold)
        elif f.key in values:
            out[f.key] = values[f.key]
        else:
            out.pop(f.key, None)
    if picks.get("title", "proposed") == "now":
        title = entry.title
    return title, out, {k: ids for k, ids in linked.items() if ids}


def _lead_here(s: Session, space: Space, source: Entry, entry: Entry, by: str) -> None:
    """Copies in the space whose originals lead to *source* can lead to its copy from now on."""
    waiting = (
        select(Copy, Entry)
        .join(Entry, Entry.id == Copy.entry_id)
        .where(
            Copy.data.contains(source.id, autoescape=True),
            Entry.space_id == space.id,
            Entry.status == "active",
        )
    )
    for copy, other in s.execute(waiting).all():
        _, of = entries.type_of(s, other)
        links = entries.links_of(s, other)
        for key, ids in json.loads(copy.data).get("links", {}).items():
            one = of.field(key)
            if source.id in ids and one is not None and one.kind == "link":
                if entry.id not in links.get(key, []) and entry.id != other.id:
                    links.setdefault(key, []).append(entry.id)
        entries.save(s, other, space, of, other.title, json.loads(other.data), links, by)


def _note_copy(
    s: Session, access: Access, source_id: str, made: Entry | Document, offer: Offer
) -> None:
    """Remember where a copy came from, and what of it."""
    is_entry = isinstance(made, Entry)
    column = Copy.entry_id if is_entry else Copy.document_id
    copy = s.scalars(
        select(Copy).where(Copy.source_id == source_id, column == made.id)
    ).first()
    if copy is None:
        copy = Copy(
            id=new_id("cpy"),
            source_id=source_id,
            entry_id=made.id if is_entry else None,
            document_id=None if is_entry else made.id,
        )
        s.add(copy)
    copy.source_version, copy.at, copy.approved_by = offer.version, now(), access.sub
    copy.data = dump({"links": offer.links, "files": offer.seen})
    s.flush()


# ---- its type ------------------------------------------------------------------------------


def type_there(s: Session, row: EntryType, space: Space) -> EntryType | None:
    """The type an entry of type *row* has in *space*: the same, or the one made after it."""
    there = types.available(s, space)
    for found in there:
        if found.id == row.id:
            return found
    return next((t for t in there if t.copied_from == row.id and not t.retired), None)


def _type_for(
    s: Session, access: Access, row: EntryType, space: Space, wanted: str
) -> EntryType:
    """The type for a copy in *space*; it is made there when it is not there yet."""
    there = type_there(s, row, space)
    if there is not None:
        if there.retired:
            raise Refused(409, "type_retired", "Its type is no longer offered.")
        return there
    if wanted:
        return types.usable(s, space, wanted)
    return types.adopt(s, access, space, row)


# ---- files and documents -------------------------------------------------------------------


def _copy_files(
    s: Session,
    space: Space,
    entry: Entry,
    offer: Offer,
    by: str,
    leave_out: Collection[str] = (),
) -> None:
    _, of = entries.type_of(s, entry)
    fields = {f.key for f in of.here(SHARED) if f.kind == "file"}
    for doc_id, stamp in offer.files.items():
        doc = s.get(Document, doc_id)
        if doc is None or doc_id in leave_out or doc.field not in fields:
            continue
        if _as_seen(doc, stamp):
            _copy_document(s, space, doc, by, entry.id)


def _as_seen(doc: Document, stamp: str) -> bool:
    """Whether the document is the one that was proposed, and can be copied."""
    return doc.status == "ok" and doc.added_at == stamp


def _copy_document(
    s: Session, space: Space, source: Document, by: str, entry_id: str | None = None
) -> Document:
    """Have the worker copy a document into the space, or an entry there; over the one of the
    same name."""
    doc = _of_name(s, space, source.name, entry_id, source.path)
    if doc is None:
        doc = Document(
            id=new_id("doc"),
            space_id=space.id,
            doc_id="",
            name=source.name,
            path=source.path,
            entry_id=entry_id,
        )
        s.add(doc)
    else:
        documents.must_be_settled(doc)
    doc.title, doc.web, doc.field = source.title, source.web, source.field
    doc.status, doc.error, doc.job_id = "reading", "", ""
    doc.copy_of, doc.copy_stamp = source.id, source.added_at
    doc.added_at, doc.added_by = now(), by
    s.flush()
    record(s, by, "document.added", space.id, doc.id)
    return doc


def _of_name(
    s: Session, space: Space, name: str, entry_id: str | None, path: str = ""
) -> Document | None:
    return s.scalars(
        select(Document).where(
            Document.space_id == space.id,
            Document.name == name,
            Document.path == path,
            Document.entry_id.is_(None) if entry_id is None else Document.entry_id == entry_id,
        )
    ).first()


# ---- what is shown -------------------------------------------------------------------------


def state(s: Session, access: Access, source: Entry | Document) -> list[dict[str, Any]]:
    """Where an entry or document can be proposed, and how that stands; for who may change
    it."""
    home = s.get_one(Space, source.space_id)
    reader = Reader(s, access)
    out = []
    for space in reach(s, access, home):
        there = copy_in(s, source.id, space)
        proposal = _open(s, source.id, space)
        last = s.scalars(
            select(Proposal)
            .where(
                Proposal.space_id == space.id,
                Proposal.status != "open",
                or_(Proposal.entry_id == source.id, Proposal.document_id == source.id),
            )
            .order_by(Proposal.decided_at.desc(), Proposal.id)
        ).first()
        copy = there[1] if there is not None else None
        out.append(
            {
                "space": space.id,
                "kind": space.kind,
                "name": space.name,
                "decides": access.may("curate", space),
                "copied": there is not None,
                "copy": copy.id
                if copy is not None and copy.space_id in reader.spaces
                else None,
                "behind": there is not None and _behind(s, there[0], source, space),
                "proposal": None if proposal is None else _line(s, reader, proposal),
                "declined": _line(s, reader, last)
                if last is not None and last.status == "declined" and proposal is None
                else None,
            }
        )
    return out


def related(s: Session, reader: Reader, entry: Entry) -> dict[str, list[dict[str, Any]]]:
    """The copies of an entry, and what it is a copy of; of those the person may read."""
    copies = select(Entry).join(Copy, Copy.entry_id == Entry.id)
    originals = select(Entry).join(Copy, Copy.source_id == Entry.id)
    return {
        "copies": [
            reader.brief(e)
            for e in s.scalars(copies.where(Copy.source_id == entry.id))
            if reader.may_read(e)
        ],
        "originals": [
            reader.brief(e)
            for e in s.scalars(originals.where(Copy.entry_id == entry.id))
            if reader.may_read(e)
        ],
    }


def _line(s: Session, reader: Reader, proposal: Proposal, title: str = "") -> dict[str, Any]:
    """A proposal in a list."""
    names = entries.people(s, {proposal.made_by, proposal.decided_by or ""})
    return {
        "id": proposal.id,
        "space": proposal.space_id,
        "kind": "entry" if proposal.entry_id else "document",
        "title": title,
        "note": proposal.note,
        "reason": proposal.reason,
        "status": proposal.status,
        "revision": proposal.revision,
        "made_at": proposal.made_at,
        "made_by": names(proposal.made_by),
        "decided_at": proposal.decided_at,
    }


def _waiting(s: Session, access: Access, *only: ColumnElement[bool]) -> list[Proposal]:
    """The open proposals this person decides on, the oldest first."""
    home = select(Space.id).where(Space.status == "active")
    query = select(Proposal).where(
        Proposal.status == "open", Proposal.source_space_id.in_(home), *only
    )
    spaces = {x.id: x for x in s.scalars(select(Space))}
    return [
        p
        for p in s.scalars(query.order_by(Proposal.made_at, Proposal.id))
        if access.may("curate", spaces[p.space_id])
    ]


def waiting(s: Session, access: Access) -> dict[str, int]:
    """How many proposals wait for this person, by space."""
    counts: dict[str, int] = {}
    for proposal in _waiting(s, access):
        counts[proposal.space_id] = counts.get(proposal.space_id, 0) + 1
    return counts


def lists(s: Session, access: Access) -> dict[str, list[dict[str, Any]]]:
    """The proposals that wait for this person, and those they made."""
    reader = Reader(s, access)
    wait = [
        {**_line(s, reader, p, Offer.load(p.data).title), "type": _type_line(s, p)}
        for p in _waiting(s, access)
    ]
    made = select(Proposal).where(Proposal.made_by == access.sub)
    query = made.order_by((Proposal.status == "open").desc(), Proposal.made_at.desc())
    mine: list[dict[str, Any]] = []
    for p in s.scalars(query.limit(200)):
        source = s.get(Entry, p.entry_id) if p.entry_id else s.get(Document, p.document_id)
        if source is None or source.space_id not in reader.spaces:
            continue
        title = source.title if isinstance(source, Entry) else source.title or source.name
        space = s.get_one(Space, p.space_id)
        mine.append(
            {
                **_line(s, reader, p, title),
                "type": _type_line(s, p),
                "source": source.id,
                "to": {"kind": space.kind, "name": space.name},
            }
        )
        if len(mine) == MINE_MAX:
            break
    return {"to_decide": wait, "mine": mine}


def _type_line(s: Session, proposal: Proposal) -> dict[str, str] | None:
    if proposal.entry_id is None:
        return None
    entry = s.get_one(Entry, proposal.entry_id)
    of = definition(s.get_one(EntryType, entry.type_id).definition)
    return {"name": of.name, "icon": of.icon}


def show(
    s: Session, access: Access, proposal_id: str, type_id: str = "", into: str = ""
) -> dict[str, Any]:
    """A proposal for who decides on it. *type_id*: the type it is to have there; *into*: the
    entry there it is to go into."""
    proposal = to_decide(s, access, proposal_id)
    space, offer = s.get_one(Space, proposal.space_id), Offer.load(proposal.data)
    reader = Reader(s, access)
    line = _line(s, reader, proposal, offer.title)
    if proposal.entry_id is None:
        doc = s.get_one(Document, proposal.document_id)
        there = copy_in(s, doc.id, space)
        taken = there is None and _of_name(s, space, doc.name, None, doc.path) is not None
        return {
            **line,
            "document": {"id": doc.id, "name": doc.name, "web": doc.web},
            "stale": not _as_seen(doc, offer.version),
            "taken": taken,  # another has its name there
            "copied": there is not None,
        }

    source = s.get_one(Entry, proposal.entry_id)
    there = copy_in(s, source.id, space)
    before = there[1] if there is not None and isinstance(there[1], Entry) else None
    original = s.get_one(EntryType, offer.type_id)
    if before is not None:
        row: EntryType | None = s.get_one(EntryType, before.type_id)
    else:
        row = type_there(s, original, space)
    choices: list[EntryType] = []
    if row is None:
        choices = [t for t in types.available(s, space) if not t.retired]
        row = next((t for t in choices if t.id == type_id), None)
    of = definition(row.definition) if row is not None else types.without_owners(original)
    values = carried(definition(original.definition), of, offer.values)
    links = _links_there(s, space, of, offer.links)
    alike = [] if row is None or before is not None else _alike(s, space, row, of, offer)
    target = before
    if target is None and into:
        found = s.get(Entry, into)
        if (
            found is not None
            and row is not None
            and (found.space_id, found.type_id, found.status) == (space.id, row.id, "active")
        ):
            target = found
    shown = {
        **line,
        "type": types.shown(row) if row else {"id": "", **of.model_dump(mode="json")},
        "type_there": row is not None and not choices,
        # Those it can have there, when it would otherwise bring its own.
        "types": [{"id": t.id, "name": definition(t.definition).plural} for t in choices],
        "chosen": row.id if row is not None and choices else "",
        "entry": {
            "title": offer.title,
            "values": values,
            "links": _named(s, reader, links),
            "files": _files(s, of, offer),
        },
        "also": _also(s, reader, space, offer),
        "alike": [reader.brief(e) for e in alike],
        "copied": before is not None,
        "into": None,
        "compare": [],
    }
    if target is not None:
        base = _base(s, there[0], source, of) if before is not None and there else None
        (shown["into"],) = reader.many([target])
        shown["compare"] = _compare(
            s, reader, of, target, (offer.title, values, links), base, space
        )
    return shown


def _named(s: Session, reader: Reader, links: Links) -> dict[str, list[dict[str, Any]]]:
    """Links as the entries they lead to, of those the person may read."""
    ids = {x for found in links.values() for x in found}
    rows = {e.id: e for e in s.scalars(select(Entry).where(Entry.id.in_(ids)))}
    out = {
        key: [reader.brief(rows[x]) for x in found if x in rows and reader.may_read(rows[x])]
        for key, found in links.items()
    }
    return {key: found for key, found in out.items() if found}


def _files(s: Session, of: Definition, offer: Offer) -> list[dict[str, Any]]:
    fields = {f.key for f in of.here(SHARED) if f.kind == "file"}
    out = []
    for doc_id, stamp in offer.files.items():
        doc = s.get(Document, doc_id)
        if doc is not None and doc.field in fields:
            fine = _as_seen(doc, stamp)
            out.append({"id": doc.id, "name": doc.name, "field": doc.field, "stale": not fine})
    return sorted(out, key=lambda x: str(x["name"]).casefold())


def _also(s: Session, reader: Reader, space: Space, offer: Offer) -> list[dict[str, str]]:
    """The entries the offer leads to that are proposed to the same space: they wait for the
    same people."""
    ids = {x for found in offer.links.values() for x in found}
    query = select(Proposal).where(
        Proposal.space_id == space.id, Proposal.status == "open", Proposal.entry_id.in_(ids)
    )
    return [{"id": p.id, "title": Offer.load(p.data).title} for p in s.scalars(query)]


def _alike(
    s: Session, space: Space, row: EntryType, of: Definition, offer: Offer
) -> list[Entry]:
    """Entries in the space that may be the same thing, the likeliest first."""
    keys = [f.key for f in of.here(SHARED) if f.kind in ("email", "phone", "web")]
    title, words = fold(offer.title), sorted(fold(offer.title).split())
    found: list[tuple[float, str, Entry]] = []
    rows = select(Entry).where(
        Entry.space_id == space.id, Entry.type_id == row.id, Entry.status == "active"
    )
    for entry in s.scalars(rows):
        other, likeness = fold(entry.title), 0.0
        if other == title or sorted(other.split()) == words:
            likeness = 2.0
        values = json.loads(entry.data)
        if any(
            values.get(k) and _bare(values[k]) == _bare(offer.values.get(k)) for k in keys
        ):
            likeness += 2.0
        if not likeness:
            match = difflib.SequenceMatcher(None, title, other)
            if match.quick_ratio() >= ALIKE_TITLES and match.ratio() >= ALIKE_TITLES:
                likeness = match.ratio()
        if likeness:
            found.append((-likeness, other, entry))
    found.sort(key=lambda x: x[:2])
    return [entry for _, _, entry in found[:ALIKE_MAX]]


def _bare(value: Any) -> str:
    """An address or a number without what people write differently."""
    text = fold(str(value or "")).removeprefix("https://").removeprefix("http://")
    digits = "".join(c for c in text if c.isdigit())
    if digits and not any(c.isalpha() for c in text):
        return digits
    return text.removeprefix("www.").rstrip("/")


def _compare(
    s: Session,
    reader: Reader,
    of: Definition,
    entry: Entry,
    offered: tuple[str, Values, Links],
    base: tuple[str, Values, Links] | None,
    space: Space,
) -> list[dict[str, Any]]:
    """Where the offer and the entry it goes into differ, and which of the two is the likelier
    choice: with a *base* (the original as it was copied before), what changed since."""
    title, values, links = offered
    values_now = json.loads(entry.data)
    links_now = {
        key: [x["id"] for x in found]
        for key, found in reader.links([entry])[entry.id].items()
    }
    links_base = _links_there(s, space, of, base[2]) if base is not None else {}
    out: list[dict[str, Any]] = []

    def _row(key: str, now_: Any, then: Any, was: Any, *, several: bool = False) -> None:
        if now_ == then or (not now_ and not then):
            return
        if base is not None:
            pick = "proposed" if then != was else "now"
        elif not now_:
            pick = "proposed"
        else:
            pick = "both" if several and then else "now"
        out.append({"key": key, "now": now_, "proposed": then, "pick": pick, "both": several})

    _row("title", entry.title, title, base[0] if base is not None else None)
    for f in of.here(SHARED):
        if f.kind == "link":
            _row(
                f.key, links_now.get(f.key, []), links.get(f.key, []),
                links_base.get(f.key, []), several=True,
            )
        elif f.kind != "file":
            was = base[1].get(f.key) if base is not None else None
            _row(
                f.key, values_now.get(f.key), values.get(f.key), was, several=f.kind == "tags"
            )
    linking = {f.key for f in of.fields if f.kind == "link"}
    for one in out:
        if one["key"] in linking:
            for side in ("now", "proposed"):
                one[side] = _named(s, reader, {"x": one[side]}).get("x", [])
    return out


def file(
    s: Session, access: Access, proposal_id: str, document_id: str
) -> tuple[Document, Space]:
    """A file that was proposed, for who decides on it: to look at it first."""
    proposal = to_decide(s, access, proposal_id)
    offer, doc = Offer.load(proposal.data), s.get(Document, document_id)
    stamps = offer.files if proposal.entry_id else {proposal.document_id: offer.version}
    if doc is None or doc.id not in stamps or not _as_seen(doc, stamps[doc.id]):
        raise not_found()
    return doc, s.get_one(Space, doc.space_id)


# ---- erasing it everywhere -----------------------------------------------------------------


def erase_everywhere(s: Session, access: Access, entry_id: str) -> None:
    """Erase an entry and everything that came from the same, in every space: somebody asked
    for what is kept about them to be erased. For the organisation's curators, who are not told
    where else there was some; those who kept it for themselves are told that it is gone."""
    entry, space = entries.find(s, access, entry_id)
    organisation = types.organisation_of(s, space)
    if organisation is None or not access.may("curate", organisation):
        raise not_allowed()
    family = select(Entry, Space).join(Space, Space.id == Entry.space_id)
    for one, home in s.execute(
        family.where(Entry.family == entry.family, Entry.status == "active")
    ).all():
        entries.condemn(s, one)
        if home.kind == "private" and home.owner and home.owner != access.sub:
            s.add(Notice(sub=home.owner, at=now(), code="entry_erased"))
    record(s, access.sub, "entry.erased_everywhere", space.id, entry.id)
