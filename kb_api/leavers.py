"""What happens to a private space when its owner leaves.

Someone leaves an organisation when they lose their last role in it, or their account is
deleted. Their private space there is then locked: nobody reads it, its owner included. After
:data:`HELD_FOR` it is erased for good. Getting a role there again before that unlocks it.

This compares what is with what should be rather than waiting for pacod-id's announcements: one
missed while kb-api was down is not announced again.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api.db import Space, record
from kb_api.spaces import holds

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
                space.erase_after = (at + HELD_FOR).isoformat(timespec="seconds")
                record(s, SYSTEM, "space.locked", space.id)
            else:
                space.status, erasing = "erasing", True
        elif not here and space.status == "locked" and (space.erase_after or "") <= stamp:
            space.status, erasing = "erasing", True
            record(s, SYSTEM, "space.expired", space.id)
    return erasing
