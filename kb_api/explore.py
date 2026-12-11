"""What a person may read, seen as a whole: what is when, what leads where, how much is where."""

from __future__ import annotations

import json
from collections import Counter, defaultdict
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session, aliased

from kb_api import entries, publications, spaces
from kb_api.access import Access
from kb_api.db import Entry, EntryLink, Space
from kb_api.entries import Reader
from kb_api.errors import not_found
from kb_api.fields import definition

CALENDAR_MAX = 2000
GRAPH_MAX = 600
# How far from the entry it is about a graph goes.
STEPS = 2


def _chosen(reader: Reader, space_id: str) -> dict[str, Space]:
    """The one space, or every one the person may read."""
    if not space_id:
        return reader.spaces
    if space_id not in reader.spaces:
        raise not_found()
    return {space_id: reader.spaces[space_id]}


def calendar(
    s: Session, access: Access, first: str, last: str, space_id: str = ""
) -> list[dict[str, Any]]:
    """The entries of any type that are on these days or between them, with their own first
    and last day."""
    reader = Reader(s, access)
    chosen = _chosen(reader, space_id)
    query = select(Entry).where(Entry.status == "active", Entry.space_id.in_(chosen))
    out = []
    for entry in s.scalars(query):
        of = definition(reader.type(entry.type_id).definition)
        span = of.span(chosen[entry.space_id].kind, json.loads(entry.data))
        if span is not None and entries.within(span, (first, last)):
            out.append({**reader.brief(entry), "first": span[0], "last": span[1]})
    out.sort(key=lambda e: (e["first"], e["title"].casefold()))
    return out[:CALENDAR_MAX]


def overview(s: Session, access: Access) -> list[dict[str, Any]]:
    """How much each space holds, by the types of its entries."""
    reader = Reader(s, access)
    held: dict[str, list[tuple[str, int]]] = defaultdict(list)
    query = (
        select(Entry.space_id, Entry.type_id, func.count())
        .where(Entry.status == "active", Entry.space_id.in_(reader.spaces))
        .group_by(Entry.space_id, Entry.type_id)
    )
    for space_id, type_id, count in s.execute(query):
        held[space_id].append((type_id, count))
    counts = spaces.counts(s)
    open_to_agents = publications.shelf(s, publications.of_spaces(s, reader.spaces))
    published: Counter[tuple[str, str]] = Counter()  # by the space and the type
    for entry in open_to_agents.entries.values():
        published[entry.space_id, entry.type_id] += 1
    for doc in open_to_agents.documents.values():
        published[doc.space_id, ""] += 1
    out = []
    for space_id in reader.spaces:
        types = []
        for type_id, count in held[space_id]:
            row = reader.type(type_id)
            of = definition(row.definition)
            types.append(
                {
                    "id": row.id, "key": row.key, "name": of.plural, "icon": of.icon,
                    "entries": count, "published": published[space_id, type_id],
                }
            )  # fmt: skip
        types.sort(key=lambda t: str(t["name"]).casefold())
        documents = counts[space_id].documents if space_id in counts else 0
        out.append(
            {
                "space": space_id, "types": types, "documents": documents,
                "documents_published": published[space_id, ""],
            }
        )  # fmt: skip
    return out


def graph(
    s: Session, access: Access, space_id: str = "", type_key: str = "", entry_id: str = ""
) -> dict[str, Any]:
    """Entries and what they lead to, of what the person may read at both ends.

    Of one space or type: its entries, and those at the other end of their links. Of one entry:
    what is at most two links away. Entries without any link are only counted (``alone``), and
    so are those beyond the :data:`GRAPH_MAX` with the most (``left_out``)."""
    reader = Reader(s, access)
    if entry_id:
        entries.find(s, access, entry_id)
    chosen = _chosen(reader, space_id)
    query = select(Entry).where(Entry.status == "active", Entry.space_id.in_(reader.spaces))
    known = {e.id: e for e in s.scalars(query)}

    links, beside = [], defaultdict(set)
    for source, target, label in _links(s, reader, known):
        links.append((source, target, label))
        beside[source].add(target)
        beside[target].add(source)

    if entry_id:
        about, nodes = {entry_id}, {entry_id}
        for _ in range(STEPS):
            nodes |= {x for node in nodes for x in beside[node]}
    else:
        about = {
            e.id
            for e in known.values()
            if e.space_id in chosen
            and (not type_key or reader.type(e.type_id).key == type_key)
        }
        nodes = {x for x in about if beside[x]}
        nodes |= {x for node in nodes for x in beside[node]}
    alone = len(about - nodes)
    ties = Counter({node: len(beside[node] & nodes) for node in nodes})
    if entry_id:
        ties[entry_id] += len(nodes)  # never left out
    kept = {node for node, _ in ties.most_common(GRAPH_MAX)}
    return {
        "nodes": [
            {**reader.brief(known[x]), "chosen": x in about}
            for x in sorted(kept, key=lambda x: (known[x].title.casefold(), x))
        ],
        "links": [
            {"source": source, "target": target, "by": label}
            for source, target, label in links
            if source in kept and target in kept
        ],
        "alone": alone,
        "left_out": len(nodes) - len(kept),
    }


def _links(
    s: Session, reader: Reader, known: dict[str, Entry]
) -> list[tuple[str, str, str]]:
    """Every link between two *known* entries: from, to, and the field's name."""
    source, target = aliased(Entry), aliased(Entry)
    query = (
        select(EntryLink.entry_id, EntryLink.target_id, EntryLink.field)
        .join(source, source.id == EntryLink.entry_id)
        .join(target, target.id == EntryLink.target_id)
        .where(source.space_id.in_(reader.spaces), target.space_id.in_(reader.spaces))
        .order_by(EntryLink.entry_id, EntryLink.field, EntryLink.position)
    )
    labels: dict[tuple[str, str], dict[str, str]] = {}
    out = []
    for from_id, to_id, key in s.execute(query):
        if from_id not in known or to_id not in known:
            continue
        entry = known[from_id]
        of = (entry.type_id, reader.spaces[entry.space_id].kind)
        if of not in labels:
            fields = definition(reader.type(of[0]).definition).here(of[1])
            labels[of] = {f.key: f.label for f in fields if f.kind == "link"}
        if key in labels[of]:
            out.append((from_id, to_id, labels[of][key]))
    return out
