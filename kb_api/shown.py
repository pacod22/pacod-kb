"""What kb-api says of its spaces, types, documents and entries."""

from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import (
    documents,
    entries,
    extracting,
    publications,
    sharing,
    spaces,
    suggestions,
    types,
    watching,
)
from kb_api.access import ACTIONS, Access
from kb_api.asking import Asking
from kb_api.db import Document, Entry, Extraction, Person, Space
from kb_api.fields import definition


def space(access: Access, space: Space) -> dict[str, Any]:
    return {
        "id": space.id,
        "kind": space.kind,
        "organisation_id": space.organisation_id,
        "name": space.name,
        # False until pacod-id knows it: nobody can be given a role there yet.
        "ready": space.in_step,
        # private: whether the agents that work for its owner read it.
        "for_agents": space.for_agents,
        "may": _may(access, space),
    }


def _may(access: Access, space: Space) -> dict[str, bool]:
    """What the person may do there. In a shared space `write` is adding and erasing its documents,
    all there is to write of it (`Access.may_add_documents`)."""
    may: dict[str, bool] = {action: access.may(action, space) for action in ACTIONS}
    if space.kind == "shared":
        may["write"] = access.may_add_documents(space)
    return may


def count(
    access: Access, space: Space, counts: dict[str, spaces.Count]
) -> dict[str, int | None]:
    """How much is in the space, for those who may read it."""
    if not access.may("read", space):
        return {"documents": None, "entries": None}
    count = counts.get(space.id, spaces.Count())
    return {"documents": count.documents, "entries": count.entries}


def document(
    doc: Document, names: dict[str, str], read: Extraction | None = None
) -> dict[str, Any]:
    """*read*: its last reading for entries, in brief."""
    return {
        "id": doc.id,
        "space": doc.space_id,
        "entry": doc.entry_id,
        "field": doc.field,
        "name": doc.name,
        "path": doc.path,
        "title": doc.title or doc.name,
        "web": doc.web,
        "mode": doc.mode,
        "status": doc.status,
        "error": doc.error,
        "added_at": doc.added_at,
        "added_by": {"sub": doc.added_by, "name": names.get(doc.added_by, "")},
        "read_for_entries": extracting.shown(read),
    }


def extraction(s: Session, ask: Asking, read: Extraction | None) -> dict[str, Any] | None:
    """A document's last reading for entries, with what became of each: the entries named only
    when the person may see them."""
    told = extracting.shown(read, full=True)
    if told is None or not told.get("report"):
        return told
    reader = entries.Reader(s, ask.access)
    report = told["report"]
    links = report.get("links") or []
    ids = [line["entry"] for line in report["entries"] if line.get("entry")]
    ids += [x for one in links for x in (one.get("source_entry"), one.get("target_entry")) if x]
    seen = {e.id: e for e in s.scalars(select(Entry).where(Entry.id.in_(ids)))}

    def may(entry_id: str | None) -> bool:
        entry = seen.get(entry_id or "")
        return entry is not None and reader.may_read(entry)

    for line in report["entries"]:
        entry = seen.get(line.get("entry") or "")
        line["entry"] = reader.brief(entry) if entry and reader.may_read(entry) else None
    # A link to or from an entry the person may not read is not shown at all.
    report["links"] = [
        one
        for one in links
        if all(may(one.get(end)) for end in ("source_entry", "target_entry") if one.get(end))
    ]
    return told


def names(s: Session, docs: list[Document]) -> dict[str, str]:
    return people(s, {d.added_by for d in docs})


def people(s: Session, subs: set[str]) -> dict[str, str]:
    """The name of each person, or their e-mail address when they gave none."""
    found = s.scalars(select(Person).where(Person.sub.in_(subs)))
    return {p.sub: p.name or p.email for p in found}


def where(
    access: Access, space: Space, organisations: dict[str, str], owners: dict[str, str]
) -> dict[str, Any]:
    """Which space a document is in, for a list of every space's: *organisations*' names by
    pacod-id's id, private spaces' *owners* by sub."""
    return {
        "id": space.id,
        "kind": space.kind,
        "name": space.name,
        "organisation": organisations.get(space.organisation_id, ""),
        "owner": owners.get(space.owner or "", "") if space.kind == "private" else "",
        "mine": space.owner == access.sub,
    }


def entry(s: Session, ask: Asking, entry: Entry) -> dict[str, Any]:
    """Everything of one entry."""
    reader = entries.Reader(s, ask.access)
    (shown,) = reader.many([entry])
    space = reader.spaces[entry.space_id]
    files = documents.files_of(s, entry.id)
    known = names(s, files)
    here = {f.key for f in definition(reader.type(entry.type_id).definition).here(space.kind)}
    may_write = ask.access.may("write", space)
    return {
        **shown,
        "type": types.shown(reader.type(entry.type_id)),
        "files": [document(d, known) for d in files if d.field in here],
        "linked_from": reader.linked_from(entry),
        # The documents of its space it was made or completed from.
        "sources": extracting.sources(s, entry),
        "may_write": may_write,
        **sharing.related(s, reader, entry),
        # Where it can be proposed, and how that stands.
        "sharing": sharing.state(s, ask.access, entry) if may_write else [],
        "watched": watching.of_entry(s, reader, entry),
        # Documents whose reading left something about it to a person.
        "waiting": suggestions.open_about(s, ask.access, entry),
        # What AI agents read it in, or could.
        "may_publish": ask.access.may("curate", space),
        "publications": publications.about(s, space, entry.id),
    }
