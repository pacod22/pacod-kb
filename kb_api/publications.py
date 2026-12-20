"""What AI agents may read of a space: its publications.

A publication (``Publication``) is an organisation's or a workspace's, whole or in part; its
:class:`Rule` says which part. Nothing else of the knowledge base reaches an agent, and of an
entry in one only the fields that are meant for agents do (kb_api/agents.py).

A rule is applied whenever something is read, never in advance: what is added later is published
too when the rule says so, and what is no longer published is gone at once.
"""

from __future__ import annotations

import json
from collections import defaultdict
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass, field
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from kb_api import entries, types
from kb_api.access import Access, path_of
from kb_api.db import Document, Entry, EntryType, Publication, Space, now, record
from kb_api.entries import Reader
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.fields import definition, tidy
from kb_api.spaces import new_id, visible

TITLE_MAX = 120
SUMMARY_MAX = 200  # the broker takes no more
ITEMS_MAX = 1000
PREVIEW_MAX = 50

_Id = Annotated[str, StringConstraints(min_length=1, max_length=100)]
_Tag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


class Rule(BaseModel):
    """Which part of its space a publication is.

    ``whole``: everything. Otherwise entries of one of the *types* with one of the *tags* (either
    may be left out), and the space's *documents* if those are to be in it. And *items*: single
    entries and documents, whatever the rest says. Never what is in *without*."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    whole: bool = False
    types: tuple[_Id, ...] = Field(default=(), max_length=100)  # ids
    tags: tuple[_Tag, ...] = Field(default=(), max_length=50)
    documents: bool = False  # those that belong to no entry
    items: tuple[_Id, ...] = Field(default=(), max_length=ITEMS_MAX)
    without: tuple[_Id, ...] = Field(default=(), max_length=ITEMS_MAX)

    @property
    def empty(self) -> bool:
        return not (self.whole or self.types or self.tags or self.documents or self.items)

    def takes_entry(self, entry: Entry, tags: Callable[[], set[str]]) -> bool:
        """*tags*: the entry's, casefolded."""
        if entry.id in self.without:
            return False
        if self.whole or entry.id in self.items:
            return True
        if not self.types and not self.tags:
            return False
        if self.types and entry.type_id not in self.types:
            return False
        return not self.tags or not tags().isdisjoint(t.casefold() for t in self.tags)

    def takes_document(self, doc: Document) -> bool:
        if doc.id in self.without:
            return False
        return self.whole or self.documents or doc.id in self.items


def rule_of(publication: Publication) -> Rule:
    return Rule.model_validate_json(publication.rule)


# ---- what is in them -----------------------------------------------------------------------


@dataclass
class Shelf:
    """What some publications hold, whether agents get it yet or not."""

    publications: list[Publication]
    entries: dict[str, Entry] = field(default_factory=dict)
    documents: dict[str, Document] = field(default_factory=dict)  # those of no entry
    # An entry or a document -> the publications it is in.
    by: dict[str, list[Publication]] = field(default_factory=lambda: defaultdict(list))

    def ready(self, item_id: str) -> bool:
        """Whether agents get it: only what the security scan has seen as it is now."""
        entry, doc = self.entries.get(item_id), self.documents.get(item_id)
        if entry is not None:
            return not entry.held and entry.indexed == entry.wanted
        return doc is not None and doc.status == "ok"


def shelf(s: Session, publications: Sequence[Publication]) -> Shelf:
    """What *publications* hold; of spaces that are in use."""
    out = Shelf(list(publications))
    rules: dict[str, list[tuple[Publication, Rule]]] = defaultdict(list)
    for publication in publications:
        rules[publication.space_id].append((publication, rule_of(publication)))
    rows = s.scalars(select(Space).where(Space.id.in_(rules), Space.status == "active"))
    spaces = {x.id: x for x in rows}

    tagged = _Tags(s, spaces)
    kept = select(Entry).where(Entry.space_id.in_(spaces), Entry.status == "active")
    for entry in s.scalars(kept.order_by(Entry.id)):
        for publication, rule in rules[entry.space_id]:
            if rule.takes_entry(entry, lambda entry=entry: tagged.of(entry)):  # type: ignore[misc]
                out.entries[entry.id] = entry
                out.by[entry.id].append(publication)
    loose = select(Document).where(
        Document.space_id.in_(spaces), Document.entry_id.is_(None), Document.status != "erasing"
    )
    for doc in s.scalars(loose.order_by(Document.id)):
        for publication, rule in rules[doc.space_id]:
            if rule.takes_document(doc):
                out.documents[doc.id] = doc
                out.by[doc.id].append(publication)
    return out


class _Tags:
    """The tags of entries."""

    def __init__(self, s: Session, spaces: dict[str, Space]) -> None:
        self._s, self._spaces = s, spaces
        self._fields: dict[tuple[str, str], list[str]] = {}

    def of(self, entry: Entry) -> set[str]:
        kind = self._spaces[entry.space_id].kind
        key = (entry.type_id, kind)
        if key not in self._fields:
            of = definition(self._s.get_one(EntryType, entry.type_id).definition)
            self._fields[key] = [f.key for f in of.here(kind) if f.kind == "tags"]
        values = json.loads(entry.data) if self._fields[key] else {}
        return {str(t).casefold() for k in self._fields[key] for t in values.get(k) or []}


def of_spaces(s: Session, space_ids: Iterable[str]) -> list[Publication]:
    query = select(Publication).where(Publication.space_id.in_(list(space_ids)))
    return sorted(s.scalars(query), key=lambda p: (p.title.casefold(), p.id))


# ---- making and changing them --------------------------------------------------------------


@dataclass(frozen=True)
class Wanted:
    """A publication as someone describes it."""

    title: str
    summary: str
    rule: Rule


def find(
    s: Session, access: Access, publication_id: str, *, change: bool = False
) -> tuple[Publication, Space]:
    """The publication and its space, for who reads that (404) and, to *change* it, curates it
    (403)."""
    found = s.get(Publication, publication_id, with_for_update=change or None)
    if found is None:
        raise not_found()
    space = visible(s, access, found.space_id)
    if change and not access.may("curate", space):
        raise not_allowed()
    return found, space


def add(s: Session, access: Access, space_id: str, wanted: Wanted) -> Publication:
    space = _publishes(s, access, space_id)
    title, summary = _named(s, space, wanted)
    stamp = now()
    made = Publication(
        id=new_id("pub"),
        space_id=space.id,
        title=title,
        summary=summary,
        rule=_cleaned(s, space, wanted.rule).model_dump_json(),
        made_at=stamp,
        made_by=access.sub,
        changed_at=stamp,
        changed_by=access.sub,
    )
    s.add(made)
    s.flush()
    record(s, access.sub, "publication.made", space.id, made.id)
    return made


def change(
    s: Session, access: Access, publication_id: str, version: int, wanted: Wanted
) -> Publication:
    found, space = find(s, access, publication_id, change=True)
    if found.version != version:
        raise Refused(409, "changed", "Someone changed this meanwhile.")
    found.title, found.summary = _named(s, space, wanted, but=found.id)
    _save(s, access, found, _cleaned(s, space, wanted.rule))
    return found


def end(s: Session, access: Access, publication_id: str) -> None:
    found, space = find(s, access, publication_id, change=True)
    s.delete(found)
    record(s, access.sub, "publication.ended", space.id, found.id)


def put_item(
    s: Session, access: Access, publication_id: str, item_id: str, how: Literal["in", "out"]
) -> Publication:
    """Have one entry or document in the publication, or keep it out, whatever else is."""
    found, space = find(s, access, publication_id, change=True)
    entry, doc = _item(s, space, item_id)
    if entry is None and doc is None:
        raise not_found()
    old = rule_of(found)
    rest = old.model_copy(
        update={
            "items": tuple(x for x in old.items if x != item_id),
            "without": tuple(x for x in old.without if x != item_id),
        }
    )
    tagged = _Tags(s, {space.id: space})
    taken = (
        rest.takes_entry(entry, lambda: tagged.of(entry))
        if entry is not None
        else doc is not None and rest.takes_document(doc)
    )
    if taken != (how == "in"):
        listed = "items" if how == "in" else "without"
        rest = rest.model_copy(update={listed: (*getattr(rest, listed), item_id)})
    cleaned = _cleaned(s, space, rest, empty="It holds nothing else. Unpublish it instead.")
    _save(s, access, found, cleaned)
    return found


def _publishes(s: Session, access: Access, space_id: str) -> Space:
    space = visible(s, access, space_id, "curate")
    if space.kind == "private":
        raise not_allowed()
    return space


def _save(s: Session, access: Access, found: Publication, rule: Rule) -> None:
    found.rule = rule.model_dump_json()
    found.version += 1
    found.changed_at, found.changed_by = now(), access.sub
    s.flush()
    record(s, access.sub, "publication.changed", found.space_id, found.id)


def _named(s: Session, space: Space, wanted: Wanted, but: str = "") -> tuple[str, str]:
    """The title and the summary to keep."""
    title, summary, wrong = tidy(wanted.title), tidy(wanted.summary), {}
    if not title or len(title) > TITLE_MAX:
        wrong["title"] = f"This has 1 to {TITLE_MAX} characters."
    if len(summary) > SUMMARY_MAX:
        wrong["summary"] = f"This has at most {SUMMARY_MAX} characters."
    if wrong:
        raise Refused(422, "bad_fields", "Some of this is not as it should be.", wrong)
    same = select(Publication.id).where(
        Publication.space_id == space.id,
        func.lower(Publication.title) == func.lower(title),
        Publication.id != but,
    )
    if s.scalars(same).first() is not None:
        raise Refused(409, "name_taken", "Another publication here has this name.")
    return title, summary


def _cleaned(
    s: Session, space: Space, rule: Rule, *, empty: str = "Choose what it is to hold."
) -> Rule:
    """The rule without what does not matter or is not there any more."""
    if rule.whole:
        rule = Rule(whole=True, without=rule.without)
    known = {t.id for t in types.available(s, space)}
    entry_ids = set(_ids_of(s, Entry, space, [*rule.items, *rule.without]))
    doc_ids = set(_ids_of(s, Document, space, [*rule.items, *rule.without]))
    there = entry_ids | doc_ids
    tags = {t.casefold(): t for t in reversed(rule.tags)}
    cleaned = rule.model_copy(
        update={
            "types": tuple(x for x in dict.fromkeys(rule.types) if x in known),
            "tags": tuple(t for t in rule.tags if tags[t.casefold()] == t),
            "items": tuple(x for x in dict.fromkeys(rule.items) if x in there),
            "without": tuple(x for x in dict.fromkeys(rule.without) if x in there),
        }
    )
    if cleaned.empty:
        raise Refused(422, "empty", empty)
    if len(cleaned.items) > ITEMS_MAX or len(cleaned.without) > ITEMS_MAX:
        raise Refused(422, "too_many", f"At most {ITEMS_MAX} can be chosen one by one.")
    return cleaned


def _ids_of(
    s: Session, kind: type[Entry] | type[Document], space: Space, ids: list[str]
) -> list[str]:
    query = select(kind.id).where(kind.space_id == space.id, kind.id.in_(ids))
    query = query.where(kind.status != "erasing")
    if kind is Document:
        query = query.where(Document.entry_id.is_(None))
    return list(s.scalars(query))


def _item(s: Session, space: Space, item_id: str) -> tuple[Entry | None, Document | None]:
    """The entry or the document, if it can be in a publication of *space*."""
    if _ids_of(s, Entry, space, [item_id]):
        return s.get_one(Entry, item_id), None
    if _ids_of(s, Document, space, [item_id]):
        return None, s.get_one(Document, item_id)
    return None, None


# ---- what is shown -------------------------------------------------------------------------


def listed(s: Session, access: Access, space_id: str) -> dict[str, Any]:
    """The publications of a space."""
    space = visible(s, access, space_id)
    if space.kind == "private":
        return {"publications": [], "may": False, "scope": ""}
    found = of_spaces(s, [space.id])
    held, may = shelf(s, found), access.may("curate", space)
    return {
        "publications": [_line(p, held) for p in found],
        "may": may,
        # Where, at pacod-id, an agent's service account gets its role to read them: none for
        # a shared space's, which every agent reads.
        "scope": path_of(space)[-1] if may and space.kind != "shared" else "",
    }


def shown(s: Session, access: Access, publication_id: str) -> dict[str, Any]:
    """One, with what is in it."""
    found, space = find(s, access, publication_id)
    held, names = shelf(s, [found]), entries.people(s, {found.made_by, found.changed_by})
    return {
        **_line(found, held),
        "may": access.may("curate", space),
        "made_at": found.made_at,
        "made_by": names(found.made_by),
        "changed_by": names(found.changed_by),
        **_contents(s, access, space, held),
        "named": _briefs(s, access, [*rule_of(found).items, *rule_of(found).without]),
    }


def preview(s: Session, access: Access, space_id: str, rule: Rule) -> dict[str, Any]:
    """What a publication with this rule would hold."""
    space = _publishes(s, access, space_id)
    draft = Publication(id="", space_id=space.id, title="", rule=rule.model_dump_json())
    return seen(s, access, space, draft)


def seen(s: Session, access: Access, space: Space, publication: Publication) -> dict[str, Any]:
    """What agents get, or would get, of one of *space*."""
    held = shelf(s, [publication])
    return {**_counted(held, publication.id), **_contents(s, access, space, held)}


def about(s: Session, space: Space, item_id: str) -> list[dict[str, Any]]:
    """The publications of *space*, and whether this entry or document is in each."""
    if space.kind == "private":
        return []
    found = of_spaces(s, [space.id])
    held = shelf(s, found)
    within = {p.id for p in held.by.get(item_id, [])}
    return [{"id": p.id, "title": p.title, "in": p.id in within} for p in found]


def _line(publication: Publication, held: Shelf) -> dict[str, Any]:
    return {
        "id": publication.id,
        "space": publication.space_id,
        "title": publication.title,
        "summary": publication.summary,
        "rule": rule_of(publication).model_dump(mode="json"),
        "version": publication.version,
        "changed_at": publication.changed_at,
        **_counted(held, publication.id),
    }


def _counted(held: Shelf, publication_id: str) -> dict[str, int]:
    """``entries`` and ``documents`` that agents get; ``waiting``: those they do not get, since
    the security scan holds them back or has not seen them yet."""
    inside = [x for x, by in held.by.items() if any(p.id == publication_id for p in by)]
    ready = [x for x in inside if held.ready(x)]
    return {
        "entries": sum(x in held.entries for x in ready),
        "documents": sum(x in held.documents for x in ready),
        "waiting": len(inside) - len(ready),
    }


def _contents(s: Session, access: Access, space: Space, held: Shelf) -> dict[str, Any]:
    """Some of what is in it, how many of each type, and the fields that agents do not get."""
    reader = Reader(s, access)
    chosen = sorted(held.entries.values(), key=lambda e: (e.title.casefold(), e.id))
    by_type: dict[str, int] = defaultdict(int)
    for entry in chosen:
        by_type[entry.type_id] += 1
    told = []
    for type_id, count in by_type.items():
        row = reader.type(type_id)
        of = definition(row.definition)
        hidden = [f.label for f in of.here(space.kind) if f.shown_to != "agents"]
        told.append(
            {
                "id": type_id, "name": of.plural, "icon": of.icon, "entries": count,
                "kept_back": hidden,
            }
        )  # fmt: skip
    docs = sorted(held.documents.values(), key=lambda d: (d.title or d.name).casefold())
    return {
        "types": sorted(told, key=lambda t: str(t["name"]).casefold()),
        "some": [
            *(
                {**reader.brief(e), "ready": held.ready(e.id), "held": e.held}
                for e in chosen[:PREVIEW_MAX]
            ),
            *(
                {
                    "id": d.id, "title": d.title or d.name, "space": d.space_id, "type": None,
                    "ready": held.ready(d.id), "held": d.status == "held",
                }
                for d in docs[: max(0, PREVIEW_MAX - len(chosen))]
            ),
        ],
        "all": len(chosen) + len(docs),
    }  # fmt: skip


def _briefs(s: Session, access: Access, ids: list[str]) -> list[dict[str, Any]]:
    """The entries and documents that a rule names."""
    reader = Reader(s, access)
    found = {e.id: reader.brief(e) for e in s.scalars(select(Entry).where(Entry.id.in_(ids)))}
    for doc in s.scalars(select(Document).where(Document.id.in_(ids))):
        found[doc.id] = {
            "id": doc.id, "title": doc.title or doc.name, "space": doc.space_id, "type": None,
        }  # fmt: skip
    return [found[x] for x in ids if x in found]
