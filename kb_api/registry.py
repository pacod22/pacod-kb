"""Organisations and workspaces at pacod-id, whose scopes roles are given at.

An organisation is shared by the products, and pacod-id takes whatever name a product sends for
it: one that another product made is only ever sent with the name it has.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from urllib.parse import quote

from pacod_id.client import ApiError

from kb_api.db import Space
from kb_api.errors import Refused
from kb_api.identity import PRODUCT, Identity

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Organisation:
    id: str
    slug: str
    name: str
    usable: bool  # neither a product's own (system) nor disabled


class Registry:
    def __init__(self, identity: Identity) -> None:
        self._client = identity.client

    async def organisations(self) -> list[Organisation]:
        """Every organisation pacod-id knows, as it is now."""
        snapshot = await self._client.snapshot()
        return [
            Organisation(
                id=str(scope["id"]),
                slug=str(scope.get("slug") or scope["id"]),
                name=str(scope.get("display_name") or scope.get("slug") or scope["id"]),
                usable=not scope.get("system") and scope.get("status", "active") == "active",
            )
            for scope in snapshot.get("scopes", [])
            if scope.get("type") == "organisation"
        ]

    async def put(self, space: Space) -> None:
        """Register the space, or its new name. Repeating it changes nothing."""
        if space.kind == "organisation":
            await self._client.call(
                "PUT",
                f"/internal/v1/organisations/{quote(space.organisation_id, safe='')}",
                {"slug": space.slug, "display_name": space.name},
            )
        elif space.kind == "workspace":
            await self._client.call(
                "PUT",
                f"/internal/v1/scopes/kb.workspace/{space.id}",
                {
                    "parent": f"organisation:{space.organisation_id}",
                    "display_name": space.name,
                },
            )

    async def remove(self, space: Space) -> None:
        """Take kb's part away: the roles there, and of an organisation only kb's claim to it."""
        if space.kind == "organisation":
            await self._client.call(
                "DELETE",
                f"/internal/v1/organisations/{quote(space.organisation_id, safe='')}"
                f"?product={PRODUCT}",
            )
        elif space.kind == "workspace":
            await self._client.call("DELETE", f"/internal/v1/scopes/kb.workspace/{space.id}")


_REFUSALS = {
    "slug_taken": (409, "Another organisation already uses this short name."),
    "bad_id": (422, "pacod-id does not accept this short name."),
    "system_scope": (409, "This organisation belongs to pacod itself."),
}


def refusal(exc: ApiError) -> Refused | None:
    """pacod-id's lasting refusal in our words; None for one that is worth trying again."""
    if exc.code in _REFUSALS:
        status, message = _REFUSALS[exc.code]
        return Refused(status, exc.code, message)
    return None
