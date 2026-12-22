"""What AI agents get to read: of the publications within their reach, what is meant for them.

An agent comes with the token of a service account of pacod-id, which holds the role ``agent`` at
workspaces and organisations (kb_api/identity.py). It reads the publications of exactly these,
and those of the organisations its workspaces are in. Its other roles, if any, count for nothing.
Every agent reads what kb's shared spaces publish too, kb's common knowledge: kb's administrators
decide what that is (pacod-main proposals/pacod-kb.md, phase 5).

While it works for a person of these organisations, it also reads their private space there, if
they let it (kb_api/own_agents.py).

Of an entry an agent gets the fields that are shown to agents, the links to entries it gets too,
and the files that can be read. It does not get what colleagues alone see, nor that it exists:
searching for it finds nothing, and asking for it is asking for a field that is not there.
Whatever the security scan holds back, or has not seen yet, is not there either.
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date
from functools import cached_property
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import entries, own_agents, publications
from kb_api.access import Access, path_of
from kb_api.db import Document, Entry, EntryLink, EntryType, Publication, Space
from kb_api.fields import ELSEWHERE, Definition, FieldDef, definition, fold, plain, search_text

ROLE = "kb.agent"
DOCUMENTS = "documents"  # the category of what is in no entry
PASSAGES = 3  # of one document, in what a search finds
PEOPLE_MAX, GUESSES_MAX = 5, 3
TEXT_MAX = 20_000  # characters of one text in an answer
_SHARED_FROM = "Shared knowledge base / {}"  # where a shared space's publication is from
SHORT_MAX = 300  # characters of a field in a list


class Unclear(Exception):  # noqa: N818 - an answer
    """The agent asked for something that is not there; says what, for it to ask differently."""


@dataclass(frozen=True)
class Agent:
    """Who asks: a service account, and the scopes at which it is an agent."""

    sub: str
    scopes: frozenset[tuple[str, ...]]
    person: Access | None = None  # whom it works for


def reach(s: Session, agent: Agent) -> list[Space]:
    """The spaces whose publications the agent reads, the nearest first: its own, and then the
    shared spaces, every agent's."""
    query = select(Space).where(
        Space.status == "active", Space.kind.in_(("organisation", "workspace", "shared"))
    )
    found = list(s.scalars(query))
    known = [x for x in found if x.kind != "shared"]
    common = sorted((x for x in found if x.kind == "shared"), key=lambda x: (x.name, x.id))
    own = [x for x in known if path_of(x) in agent.scopes]
    around = {x.organisation_id for x in own}
    wide = [
        x for x in known if x.kind == "organisation" and x.organisation_id in around
    ]
    unique = {x.id: x for x in (*own, *wide)}
    nearest = sorted(
        unique.values(), key=lambda x: (x.kind == "organisation", x.name.casefold(), x.id)
    )
    return [*nearest, *common]


@dataclass(frozen=True)
class Narrow:
    """Which part of it the agent asked for; blank: all."""

    category: str = ""
    publication: str = ""


@dataclass(frozen=True)
class Passage:
    """Something a search by meaning found: the space, the pipeline's id of it, and the text;
    *score*, how near it is (the vector store's similarity, when it alone was searched)."""

    space: str
    doc_id: str
    text: str
    score: float = 0.0


@dataclass
class Found:
    """An entry or a document, and the passages of it that were found."""

    item: Entry | Document
    texts: list[str] = field(default_factory=list)


class Library:
    """What one agent may read, as of now."""

    def __init__(self, s: Session, agent: Agent, origin: str = "") -> None:
        self.s, self.origin = s, origin
        shared, own = reach(s, agent), []
        if agent.person is not None:
            around = {x.organisation_id for x in shared if x.kind != "shared"}
            own = own_agents.lent(s, agent.person, around)
        self.has_private = bool(own)
        self.spaces = {x.id: x for x in (*own, *shared)}  # the nearest first
        self.publications = [
            *(own_agents.as_publication(x) for x in own),
            *publications.of_spaces(s, [x.id for x in shared]),
        ]
        shelf = publications.shelf(s, self.publications)
        self._types: dict[str, EntryType] = {}
        self._kinds: dict[tuple[str, str], Definition] = {}
        self._by: dict[str, list[Publication]] = defaultdict(list)
        # The same thing in a workspace and in its organisation is told once, as the nearer
        # one: the other's id -> this one's.
        self._same: dict[str, str] = {}
        self.entries: dict[str, Entry] = {}
        order = {space_id: n for n, space_id in enumerate(self.spaces)}
        families: dict[str, str] = {}
        for entry in sorted(
            (e for e in shelf.entries.values() if shelf.ready(e.id)),
            key=lambda e: (order[e.space_id], e.created_at, e.id),
        ):
            kept = families.setdefault(entry.family, entry.id)
            if kept == entry.id or self.entries[kept].space_id == entry.space_id:
                kept = entry.id
                self.entries[kept] = entry
            else:
                self._same[entry.id] = kept
            self._by[kept] += shelf.by[entry.id]
        self.documents = {d.id: d for d in shelf.documents.values() if shelf.ready(d.id)}
        for doc_id in self.documents:
            self._by[doc_id] = shelf.by[doc_id]
        self.files = self._files()

    def _files(self) -> dict[str, Document]:
        """The files of its entries that agents get."""
        query = select(Document).where(
            Document.space_id.in_(self.spaces),
            Document.entry_id.is_not(None),
            Document.status == "ok",
        )
        found = {}
        for doc in self.s.scalars(query):
            entry = self.entries.get(doc.entry_id or "")
            if entry is None:
                continue
            of = self.kind(entry).field(doc.field)
            if of is not None and of.kind == "file":
                found[doc.id] = doc
        return found

    # ---- types ---------------------------------------------------------------------------

    def type(self, entry: Entry) -> EntryType:
        if entry.type_id not in self._types:
            self._types[entry.type_id] = self.s.get_one(EntryType, entry.type_id)
        return self._types[entry.type_id]

    def kind(self, entry: Entry) -> Definition:
        """The entry's type, as if it had only the fields that agents get."""
        space_kind = self.spaces[entry.space_id].kind
        key = (entry.type_id, space_kind)
        if key not in self._kinds:
            of = definition(self.type(entry).definition)
            meant = tuple(f for f in of.here(space_kind) if f.shown_to == "agents")
            self._kinds[key] = of.model_copy(update={"fields": meant})
        return self._kinds[key]

    def values(self, entry: Entry) -> dict[str, Any]:
        kept = json.loads(entry.data)
        return {
            f.key: kept[f.key]
            for f in self.kind(entry).fields
            if f.kind not in ELSEWHERE and f.key in kept
        }

    # ---- choosing ------------------------------------------------------------------------

    def within(self, narrow: Narrow) -> tuple[list[Entry], list[Document]]:
        """The entries and documents the agent asked about."""
        chosen: Iterable[str] = [*self.entries, *self.documents]
        if narrow.publication:
            publication = self.publication(narrow.publication)
            chosen = [x for x in chosen if any(p.id == publication.id for p in self._by[x])]
        inside = set(chosen)
        found = [e for e in self.entries.values() if e.id in inside]
        docs = [d for d in self.documents.values() if d.id in inside]
        if not narrow.category:
            return found, docs
        wanted = fold(narrow.category)
        if wanted == DOCUMENTS:
            return [], docs
        named = {e.type_id for e in self.entries.values() if wanted in self._names(e)}
        if not named:
            raise Unclear(
                f"There is no category “{narrow.category}”. There are: {self._categories()}."
            )
        return [e for e in found if e.type_id in named], []

    def _names(self, entry: Entry) -> set[str]:
        of = self.kind(entry)
        return {fold(self.type(entry).key), fold(of.name), fold(of.plural)}

    def _categories(self) -> str:
        names = {self.kind(e).plural for e in self.entries.values()}
        if self.documents:
            names.add(DOCUMENTS)
        return ", ".join(sorted(names, key=str.casefold)) or "none"

    def publication(self, named: str) -> Publication:
        for publication in self.publications:
            if named == publication.id or fold(named) == fold(publication.title):
                return publication
        titles = ", ".join(p.title for p in self.publications) or "none"
        raise Unclear(f"There is no publication “{named}”. There are: {titles}.")

    def find(self, item_id: str) -> Entry | Document:
        item_id = self._same.get(item_id, item_id)
        found = (
            self.entries.get(item_id)
            or self.documents.get(item_id)
            or self.files.get(item_id)
        )
        if found is None:
            raise Unclear(f"There is nothing with the id “{item_id}”.")
        return found

    # ---- links ---------------------------------------------------------------------------

    @cached_property
    def links(self) -> list[tuple[str, str, str]]:
        """Every link between two of its entries: from, to, and what the field is called."""
        query = (
            select(EntryLink)
            .join(Entry, Entry.id == EntryLink.entry_id)
            .where(Entry.space_id.in_(self.spaces))
            .order_by(EntryLink.entry_id, EntryLink.field, EntryLink.position)
        )
        out: dict[tuple[str, str, str], None] = {}
        for link in self.s.scalars(query):
            # What a copy that is not told leads to, it leaves to the one that is.
            source = self.entries.get(link.entry_id)
            target = self._same.get(link.target_id, link.target_id)
            if source is None or target not in self.entries or source.id == target:
                continue
            of = self.kind(source).field(link.field)
            if of is not None and of.kind == "link":
                out[(source.id, target, of.label)] = None
        return list(out)

    # ---- what is told --------------------------------------------------------------------

    def brief(self, item: Entry | Document) -> dict[str, Any]:
        own = {"private": True} if self.spaces[item.space_id].kind == "private" else {}
        if isinstance(item, Entry):
            kind = self.kind(item).plural
            return {"id": item.id, "title": item.title, "category": kind, **own}
        told: dict[str, Any] = {
            "id": item.id, "title": item.title or item.name, "category": "Documents", **own,
        }  # fmt: skip
        if item.entry_id is not None:
            told["file_of"] = self.brief(self.entries[item.entry_id])
        return told

    def page(self, item: Entry | Document) -> dict[str, str]:
        """Where a person finds it."""
        if not self.origin:
            return {}
        kind = "entries" if isinstance(item, Entry) else "documents"
        return {"page": f"{self.origin}/kb/spaces/{kind}/{item.id}"}

    def fields(self, entry: Entry, *, long: bool, most: int) -> dict[str, Any]:
        """What the entry says, by the fields' names."""
        values, out = self.values(entry), {}
        for f in self.kind(entry).fields:
            if f.key not in values or (f.long and not long):
                continue
            value = values[f.key]
            if f.kind == "money":
                value = plain(value)
            elif isinstance(value, str) and len(value) > most:
                value = value[:most].rstrip() + "…"
            out[f.label if f.label not in out else f.key] = value
        return out

    def row(self, entry: Entry) -> dict[str, Any]:
        """An entry in a list."""
        return {
            **self.brief(entry),
            "fields": self.fields(entry, long=False, most=SHORT_MAX),
            "changed": entry.changed_at[:10],
        }

    def whole(self, entry: Entry) -> dict[str, Any]:
        """Everything of an entry."""
        files = sorted(
            (d for d in self.files.values() if d.entry_id == entry.id),
            key=lambda d: d.name.casefold(),
        )
        return {
            **self.brief(entry),
            "fields": self.fields(entry, long=True, most=TEXT_MAX),
            "links": self._linked(entry.id),
            "files": [{"id": d.id, "name": d.name, "title": d.title or d.name} for d in files],
            "publications": self._titles(entry.id),
            "changed": entry.changed_at[:10],
            **self.page(entry),
        }

    def _titles(self, item_id: str) -> list[str]:
        return list(dict.fromkeys(p.title for p in self._by[item_id]))

    def _linked(self, entry_id: str) -> dict[str, list[dict[str, Any]]]:
        out: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for source, target, label in self.links:
            if source == entry_id:
                out[label].append(self.brief(self.entries[target]))
        return dict(out)

    def document(self, doc: Document, text: str, start: int) -> dict[str, Any]:
        """A document and a piece of its *text*."""
        end = min(len(text), start + TEXT_MAX)
        told: dict[str, Any] = {
            **self.brief(doc),
            "name": doc.name,
            "text": text[start:end],
            "changed": doc.added_at[:10],
            **self.page(doc),
        }
        if doc.entry_id is None:
            told["publications"] = self._titles(doc.id)
        if end < len(text):
            told["more_from"] = end
        return told

    # ---- what agents ask for -------------------------------------------------------------

    def catalogue(self) -> dict[str, Any]:
        """The publications, and the categories with their fields."""
        kinds: dict[str, dict[str, Any]] = {}
        for entry in self.entries.values():
            key, of = self.type(entry).key, self.kind(entry)
            kind = kinds.setdefault(
                key,
                {
                    "category": of.plural, "key": key, "about": of.about, "entries": 0,
                    **({"people": True} if of.people else {}),
                    "fields": [_field(f) for f in of.fields],
                },
            )  # fmt: skip
            kind["entries"] += 1
        told = []
        for publication in self.publications:
            by = [x for x, inside in self._by.items() if publication in inside]
            space = self.spaces[publication.space_id]
            told.append(
                {
                    "id": publication.id, "title": publication.title,
                    "summary": publication.summary,
                    "from": _SHARED_FROM.format(space.name) if space.kind == "shared"
                    else space.name,
                    **({"private": True} if space.kind == "private" else {}),
                    **({"common": True} if space.kind == "shared" else {}),
                    "entries": sum(x in self.entries for x in by),
                    "documents": sum(x in self.documents for x in by),
                }
            )  # fmt: skip
        return {
            "publications": told,
            "categories": sorted(kinds.values(), key=lambda k: str(k["category"]).casefold()),
            "documents": len(self.documents),
        }

    def listing(
        self,
        narrow: Narrow,
        *,
        words: str = "",
        where: dict[str, str] | None = None,
        first: date | None = None,
        last: date | None = None,
        sort: str = "title",
        start: int = 0,
        count: int = 25,
    ) -> dict[str, Any]:
        """Entries one by one, and how many there are in all."""
        found, docs = self.within(narrow)
        items: list[Entry | Document] = [e for e in found if self._says(e, words)]
        if not where and first is None and last is None:
            items += [d for d in docs if _all_in(words, d.title or d.name)]
        else:
            self._only(items, where or {})
            days = (first or date.min).isoformat(), (last or date.max).isoformat()
            if first is not None or last is not None:
                items = [e for e in items if entries.within(self._span(e), days)]
        self._sort(items, sort)
        page = items[start : start + count]
        told: dict[str, Any] = {
            "total": len(items),
            "entries": [
                self.row(x) if isinstance(x, Entry) else {**self.brief(x), "name": x.name}
                for x in page
            ],
        }
        if start + count < len(items):
            told["next_start"] = start + count
        return told

    def _says(self, entry: Entry, words: str) -> bool:
        """Whether every one of *words* is in what agents get of the entry."""
        if not words:
            return True
        of = self.kind(entry)
        return _all_in(words, search_text(entry.title, self.values(entry), of.fields))

    def _only(self, items: list[Any], where: dict[str, str]) -> None:
        """Keep those that hold what *where* says: a field's name, and what must be in it."""
        for name, wanted in where.items():
            known = [f for e in items for f in [_named(self.kind(e), name)] if f is not None]
            if not known and items:
                raise Unclear(f"There is no field “{name}” here. catalogue names them.")
            items[:] = [e for e in items if self._holds(e, name, wanted)]

    def _holds(self, entry: Entry, name: str, wanted: str) -> bool:
        one = _named(self.kind(entry), name)
        if one is None:
            return False
        if one.kind == "link":
            titles = [
                self.entries[target].title
                for source, target, label in self.links
                if source == entry.id and label == one.label
            ]
            return any(fold(wanted) in fold(t) for t in titles)
        value = self.values(entry).get(one.key)
        if value is None:
            return False
        if isinstance(value, list):
            return fold(wanted) in (fold(str(v)) for v in value)
        if one.kind in ("choice", "yes_no"):
            return fold(plain(value)) == fold(wanted)
        return fold(wanted) in fold(plain(value))

    def _span(self, item: Entry | Document) -> tuple[str, str] | None:
        if not isinstance(item, Entry):
            return None
        return self.kind(item).span(self.spaces[item.space_id].kind, self.values(item))

    def _sort(self, items: list[Entry | Document], by: str) -> None:
        backwards, name = by.startswith("-"), by.removeprefix("-")
        items.sort(key=lambda x: (x.title.casefold(), x.id))
        if name == "title":
            if backwards:
                items.reverse()
        elif name == "changed":
            items.sort(
                key=lambda x: x.changed_at if isinstance(x, Entry) else x.added_at,
                reverse=backwards,
            )
        else:  # "date"
            spans = {x.id: self._span(x) for x in items}
            dated = [x for x in items if spans[x.id] is not None]
            dated.sort(key=lambda x: spans[x.id] or ("", ""), reverse=backwards)
            items[:] = [*dated, *(x for x in items if spans[x.id] is None)]

    # ---- searching -----------------------------------------------------------------------

    def targets(self, narrow: Narrow) -> dict[str, list[str]]:
        """Where to look for something by its meaning: the pipeline's projects, and its ids of
        the documents in each."""
        found, docs = self.within(narrow)
        mine = {e.id for e in found}
        files = [d for d in self.files.values() if d.entry_id in mine]
        out: dict[str, list[str]] = defaultdict(list)
        pool: list[Entry | Document] = [*found, *docs, *files]
        for item in pool:
            space = self.spaces[item.space_id]
            if item.doc_id and space.project_made:
                out[space.project].append(item.doc_id)
        return dict(out)

    def found(
        self, narrow: Narrow, words: str, passages: list[Passage], count: int
    ) -> list[Found]:
        """What a search finds: first what is called that, then what means it, then what has
        all the words in it."""
        inside, docs = self.within(narrow)
        mine = {e.id for e in inside}
        files = [d for d in self.files.values() if d.entry_id in mine]
        items: list[Entry | Document] = [*inside, *docs]
        by_doc = {(x.space_id, x.doc_id): x for x in [*items, *files]}
        out: dict[str, Found] = {}
        for item in items:
            if _all_in(words, item.title or getattr(item, "name", "")):
                out[item.id] = Found(item)
        for passage in passages:
            hit = by_doc.get((passage.space, passage.doc_id))
            if hit is None:
                continue
            kept = out.setdefault(hit.id, Found(hit))
            if len(kept.texts) < PASSAGES:
                kept.texts.append(passage.text)
        for entry in inside:
            if entry.id not in out and self._says(entry, words):
                out[entry.id] = Found(entry)
        return list(out.values())[:count]

    def passages(self, narrow: Narrow, hits: list[Passage]) -> list[dict[str, Any]]:
        """What a search of the vector store found, passage by passage, the nearest first: each
        with its similarity and what it is of (an entry, a document, an entry's file)."""
        inside, docs = self.within(narrow)
        mine = {e.id for e in inside}
        files = [d for d in self.files.values() if d.entry_id in mine]
        items: list[Entry | Document] = [*inside, *docs, *files]
        by_doc = {(x.space_id, x.doc_id): x for x in items}
        out = []
        for hit in hits:
            item = by_doc.get((hit.space, hit.doc_id))
            if item is not None:
                told = {"text": hit.text, "similarity": round(hit.score, 4)}
                out.append({**told, "of": self.brief(item), **self.page(item)})
        return out

    def told(self, found: Found) -> dict[str, Any]:
        """What was found, as the agent gets it."""
        item = found.item
        if isinstance(item, Entry):
            about = {"fields": self.fields(item, long=False, most=SHORT_MAX)}
        else:
            about = {}
        texts = {"passages": found.texts} if found.texts else {}
        return {**self.brief(item), **about, **texts, **self.page(item)}

    # ---- what belongs together -----------------------------------------------------------

    def related(self, item: Entry | Document) -> dict[str, Any]:
        """What leads here, and where it leads."""
        if isinstance(item, Document):
            return self.brief(item)
        from_here: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for source, target, label in self.links:
            if target == item.id:
                from_here[label].append(self.brief(self.entries[source]))
        files = [d for d in self.files.values() if d.entry_id == item.id]
        return {
            **self.brief(item),
            "leads_to": self._linked(item.id),
            "named_by": [
                {"as": label, "entries": told} for label, told in sorted(from_here.items())
            ],
            "files": [self.brief(d) | {"name": d.name} for d in files],
        }

    def who(self, found: list[Found], topic: str) -> tuple[bool, list[dict[str, Any]]]:
        """People one can ask about the topic, of what was *found* for it; and whether what
        speaks for them has the topic's words in it. Else they are only what comes closest:
        a search by meaning always finds something."""
        people = self._people([x for x in found if self._speaks_of(x, topic)], "fits")
        if people:
            return True, people[:PEOPLE_MAX]
        return False, self._people(found, "comes closest")[:GUESSES_MAX]

    def _speaks_of(self, found: Found, topic: str) -> bool:
        """Whether at least half of the topic's words are in it, whatever their ending. Short
        words, as a rule, only hold the others together; not those like RAN or 5G."""
        words = re.findall(r"\w+", topic)
        wanted = [w for w in words if len(w) > 3 or not w.islower()] or words
        item = found.item
        if isinstance(item, Entry):
            text = search_text(item.title, self.values(item), self.kind(item).fields)
        else:
            text = "\n".join([item.title or item.name, *found.texts])
        there = set(re.findall(r"\w+", fold(text)))
        starts = [fold(w)[: max(4, len(w) - 2)] for w in wanted]
        return 2 * sum(any(t.startswith(w) for t in there) for w in starts) >= len(starts)

    def _people(self, found: list[Found], how: str) -> list[dict[str, Any]]:
        """Those found themselves, and those that what was found names, or who name it."""
        people = {e.id for e in self.entries.values() if self.kind(e).people}
        points: dict[str, float] = defaultdict(float)
        why: dict[str, list[str]] = defaultdict(list)
        for place, one in enumerate(found):
            item = one.item
            worth = 1 / (place + 1)
            about = item.entry_id or "" if isinstance(item, Document) else item.id
            if about in people:
                points[about] += 1.5 * worth
                why[about].insert(0, f"Their own entry {how}.")
            for source, target, label in self.links:
                other, words = "", ""
                if source == about and target in people:
                    other = target
                    words = f"“{self.entries[source].title}” names them as {label}."
                elif target == about and source in people:
                    other = source
                    words = f"Their entry names “{self.entries[target].title}” as {label}."
                if other and about not in people and words not in why[other]:
                    points[other] += worth
                    why[other].append(words)
        best = sorted(points, key=lambda x: (-points[x], self.entries[x].title.casefold()))
        return [
            {
                **self.row(self.entries[x]),
                "because": why[x][:PASSAGES],
                **self.page(self.entries[x]),
            }
            for x in best
        ]


def _field(f: FieldDef) -> dict[str, Any]:
    told: dict[str, Any] = {"field": f.label, "kind": f.kind}
    if f.choices:
        told["choices"] = list(f.choices)
    if f.hint:
        told["hint"] = f.hint
    return told


def _named(of: Definition, name: str) -> FieldDef | None:
    """The field of this name, or with this key."""
    wanted = fold(name)
    return next((f for f in of.fields if wanted in (fold(f.label), f.key)), None)


def _all_in(words: str, text: str) -> bool:
    return all(w in fold(text) for w in fold(words).split()[: entries.WORDS_MAX])
