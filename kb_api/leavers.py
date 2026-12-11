"""What happens to a private space when its owner leaves.

Someone leaves an organisation when they lose their last role in it, or their account is
deleted. Their private space there is then locked: nobody reads it, its owner included. After
:data:`HELD_FOR` it is erased for good. Getting a role there again before that unlocks it.

Until it is erased, the organisation's curators can see what is in it, but for what only its
owner saw, and take copies into a space they write in. The audit log says what they looked at
and took.

This compares what is with what should be rather than waiting for pacod-id's announcements: one
missed while kb-api was down is not announced again.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import documents, entries, sharing
from kb_api.access import Access
from kb_api.db import Copy, Document, Entry, Space, record
from kb_api.errors import Refused, not_found
from kb_api.fields import ELSEWHERE, plain
from kb_api.spaces import counts, holds, visible

logger = logging.getLogger(__name__)

HELD_FOR = timedelta(days=30)
SYSTEM = "system"


def sweep(s: Session, is_member: Callable[[str, str], bool], at: datetime | None = None) -> bool:
    """Lock, unlock and condemn private spaces; True when one is to be erased now.

    *is_member(person, organisation)* must be decided on a fresh copy of pacod-id's feed."""
    at = at or datetime.now(UTC)
    stamp = at.isoformat(timespec="seconds")
    erasing = False
    for space in s.scalars(select(Space).where(Space.kind == "private")):
        if space.status == "erasing":
            continue
        here = is_member(space.owner or "", space.organisation_id)
        if here and space.status == "locked":
            space.status, space.locked_at, space.erase_after = "active", None, None
            record(s, SYSTEM, "space.unlocked", space.id)
        elif not here and space.status == "active":
            if holds(s, space):
                space.status, space.locked_at = "locked", stamp
                space.for_agents = False  # should they return, they decide anew
                space.erase_after = (at + HELD_FOR).isoformat(timespec="seconds")
                record(s, SYSTEM, "space.locked", space.id)
            else:
                space.status, erasing = "erasing", True
        elif not here and space.status == "locked" and (space.erase_after or "") <= stamp:
            space.status, erasing = "erasing", True
            record(s, SYSTEM, "space.expired", space.id)
    return erasing


# ---- what is recovered ---------------------------------------------------------------------


def left_in(s: Session, access: Access, organisation: Space) -> list[Space]:
    """The locked spaces of the organisation that this person may recover things from."""
    if organisation.kind != "organisation" or not access.may("curate", organisation):
        return []
    query = select(Space).where(
        Space.kind == "private",
        Space.status == "locked",
        Space.organisation_id == organisation.organisation_id,
    )
    return list(s.scalars(query.order_by(Space.erase_after, Space.id)))


def listed(s: Session, access: Access, space_id: str) -> list[dict[str, Any]]:
    """Those who left the organisation whose space *space_id* is."""
    organisation = visible(s, access, space_id, "curate")
    if organisation.kind != "organisation":
        raise not_found()
    found = left_in(s, access, organisation)
    names = entries.people(s, {x.owner or "" for x in found})
    held = counts(s)
    return [_line(x, names, held) for x in found]


def _line(space: Space, names: Any, held: Any) -> dict[str, Any]:
    count = held.get(space.id)
    return {
        "id": space.id,
        "person": names(space.owner or ""),
        "locked_at": space.locked_at,
        "erase_after": space.erase_after,
        "entries": count.entries if count else 0,
        "documents": count.documents if count else 0,
    }


def _open(s: Session, access: Access, space_id: str) -> tuple[Space, Space]:
    """A locked space and its organisation's, for who may recover from it."""
    space = s.get(Space, space_id)
    if space is None or space.kind != "private" or space.status != "locked":
        raise not_found()
    organisation = s.scalars(
        select(Space).where(
            Space.kind == "organisation", Space.organisation_id == space.organisation_id
        )
    ).first()
    if organisation is None or not access.may("curate", organisation):
        raise not_found()
    return space, organisation


def look(s: Session, access: Access, space_id: str) -> dict[str, Any]:
    """What is in a locked space."""
    space, organisation = _open(s, access, space_id)
    names = entries.people(s, {space.owner or ""})
    record(s, access.sub, "leaver.viewed", space.id)
    active = select(Entry).where(Entry.space_id == space.id, Entry.status == "active")
    found = []
    for entry in s.scalars(active):
        row, of = entries.type_of(s, entry)
        values = json.loads(entry.data)
        found.append(
            {
                "id": entry.id,
                "title": entry.title,
                "type": {"id": row.id, "name": of.name, "icon": of.icon},
                "changed_at": entry.changed_at,
                # As colleagues would see it.
                "values": [
                    {"label": f.label, "text": plain(values[f.key])}
                    for f in of.here(sharing.SHARED)
                    if f.kind not in ELSEWHERE and f.key in values
                ],
                "taken": _taken(s, entry.id),
            }
        )
    return {
        **_line(space, names, counts(s, space.id)),
        "organisation": organisation.id,
        "entries": sorted(found, key=lambda e: str(e["title"]).casefold()),
        "documents": [
            {
                "id": doc.id,
                "name": doc.name,
                "title": doc.title or doc.name,
                "added_at": doc.added_at,
                "status": doc.status,
                "taken": _taken(s, doc.id),
            }
            for doc in documents.list_of(s, space)
            if doc.status != "erasing"
        ],
    }


def _taken(s: Session, source_id: str) -> list[str]:
    """The spaces that have a copy."""
    there: set[str] = set()
    for kind, column in ((Entry, Copy.entry_id), (Document, Copy.document_id)):
        query = select(kind.space_id).join(Copy, column == kind.id)
        there |= set(s.scalars(query.where(Copy.source_id == source_id)))
    return sorted(there)


def recover(
    s: Session, access: Access, space_id: str, to: str, ids: list[str]
) -> int:
    """Take copies of the entries and documents *ids* into the space *to*; how many that were.
    The originals stay where they are, with whom they belong to."""
    space, _ = _open(s, access, space_id)
    target = visible(s, access, to, "write")
    if target.kind == "private" or target.organisation_id != space.organisation_id:
        raise not_found()
    done = 0
    for source_id in dict.fromkeys(ids):
        source = s.get(Entry, source_id) or s.get(Document, source_id)
        if source is None or source.space_id != space.id or source.status == "erasing":
            raise not_found()
        if sharing.copy_in(s, source_id, target) is not None:
            continue
        if isinstance(source, Entry):
            offer = sharing.offer_of(s, source)
            sharing.take(s, access, source, offer, target, access.sub)
        elif source.entry_id is not None:
            raise not_found()  # a file goes with its entry
        elif source.status != "ok":
            raise Refused(409, "not_ready", f"“{source.name}” could not be read.")
        else:
            sharing.take_document(s, access, source, target, access.sub)
        record(s, access.sub, "leaver.recovered", space.id, source_id)
        done += 1
    return done
