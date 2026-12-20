"""What AI agents may read, announced on pacod-broker, for people and agents to find it.

Each organisation with publications has one ``mcp_server`` there, the tools, and one ``dataset``
for each publication, its workspaces' too: the title, the summary and the categories, never an
entry. They are visible to that organisation alone. The shared knowledge base's publications,
which every agent reads, have an ``mcp_server`` and datasets of their own, visible to everyone
signed in at the broker (``platform``). Finding one does not connect an agent: that is done at
the gateway, whose address is announced.

kb has one account at the broker, for all organisations: who reads what is not decided there.
Its announcement is kept alive by heartbeats, and runs out soon after kb-api is gone. Only what
has changed is announced again; a resource the broker refuses does not keep the others from it.
A broker that is away costs nothing but that.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from typing import Any
from urllib.parse import quote

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import mcp_tools, publications
from kb_api.db import Database, EntryType, Space
from kb_api.fields import definition
from kb_api.settings import Broker

logger = logging.getLogger(__name__)

TTL_SECS = 120
ROUND_SECS = 40.0  # between heartbeats
TIMEOUT_SECS = 15.0
TITLE_MAX, TAGS_MAX, TAG_MAX = 120, 32, 96
REFUSALS_MAX = 5  # times the rest is announced without what the broker refuses

PROVIDER = {
    "name": "pacod-kb",
    "title": "Knowledge base",
    "summary": (
        "What organisations publish of their knowledge base, and the shared knowledge base, for"
        " AI agents to read."
    ),
}
SHARED = "shared"  # the shared knowledge base's group, in its keys; no organisation's id
SHARED_TITLE = "Shared knowledge base"
CONNECTING = (
    "The tools are reached through the gateway. Finding them here does not connect an agent: "
    "whoever runs the gateway does that."
)


class Announcer:
    def __init__(
        self,
        db: Database,
        broker: Broker | None,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._db, self._broker = db, broker
        self._transport = transport
        self._lease = ""
        self._sent: list[dict[str, Any]] = []
        # ``off`` (no broker), ``waiting`` (for it to answer, or to let us in), ``announced``.
        self.state = "off" if broker is None else "waiting"
        self.refused: dict[str, str] = {}  # a publication's id -> why the broker refuses it

    async def round(self) -> None:
        """Announce what is new or has changed, or else say that all of it still stands."""
        if self._broker is None:
            return
        wanted = await self._db.run(lambda s: resources(s, self._broker))
        try:
            async with self._client() as http:
                if not wanted:
                    await self._withdraw(http)
                elif not (wanted == self._sent and await self._alive(http)):
                    await self._announce(http, wanted)
        except httpx.HTTPError as exc:
            self._fail(f"it cannot be reached ({type(exc).__name__})")
        except (KeyError, ValueError):
            self._fail("what answers there is no pacod-broker")

    async def stop(self) -> None:
        """Take back all of it."""
        if self._broker is None or not self._lease:
            return
        try:
            async with self._client() as http:
                await self._withdraw(http)
        except httpx.HTTPError as exc:  # then it runs out by itself
            logger.info("The broker was not told goodbye: %s", type(exc).__name__)

    def _client(self) -> httpx.AsyncClient:
        assert self._broker is not None
        return httpx.AsyncClient(
            base_url=self._broker.url,
            headers={"Authorization": f"Bearer {self._broker.token}"},
            timeout=TIMEOUT_SECS,
            transport=self._transport,
        )

    def _fail(self, why: str) -> None:
        if self.state != "waiting":
            logger.warning("Nothing is announced on the broker: %s", why)
        self.state, self._sent = "waiting", []

    def _path(self, suffix: str = "") -> str:
        return f"/v1/leases/{quote(self._lease, safe='')}{suffix}"

    async def _alive(self, http: httpx.AsyncClient) -> bool:
        """Say that the announcement still stands; False when it must be made again."""
        r = await http.post(self._path("/heartbeat"), json={})
        if r.is_success:
            self.state = "announced"
            return True
        if r.status_code == 404:
            self._lease = ""
        return False

    async def _withdraw(self, http: httpx.AsyncClient) -> None:
        if self._lease:
            await http.delete(self._path())
        self._lease, self._sent, self.refused = "", [], {}
        self.state = "announced"  # all there is, which is nothing

    async def _announce(self, http: httpx.AsyncClient, wanted: list[dict[str, Any]]) -> None:
        offered, refused = list(wanted), dict[str, str]()
        for _ in range(REFUSALS_MAX):
            body: dict[str, Any] = {
                "ttl_s": TTL_SECS, "provider": PROVIDER, "resources": offered,
            }  # fmt: skip
            if self._lease:
                body["lease_id"] = self._lease
            r = await http.put("/v1/announce", json=body)
            if r.status_code == 404 and self._lease:
                self._lease = ""
                continue
            if r.status_code == 202:
                self._fail("an administrator of the broker must let it in first")
                return
            if r.is_success:
                self._lease = str(r.json()["lease_id"])
                self._sent, self.refused, self.state = wanted, refused, "announced"
                logger.info("Announced on the broker: %d resources", len(offered))
                return
            told = _errors(r)
            bad = {n: why for n, why in told.items() if n < len(offered)}
            if not bad:
                break
            for n, why in bad.items():
                refused[offered[n]["key"].rpartition("/")[2]] = why
            offered = [x for n, x in enumerate(offered) if n not in bad]
        self._fail(f"it answered {r.status_code}")


def _errors(r: httpx.Response) -> dict[int, str]:
    """What the broker refuses, by the place of the resource."""
    try:
        errors = r.json().get("errors") or []
    except (ValueError, AttributeError):
        return {}
    found = (re.match(r"resources\[(\d+)\]\S*\s*(.*)", str(e)) for e in errors)
    return {int(m[1]): m[2][:200] for m in found if m}


# ---- what is announced ----------------------------------------------------------------------


def resources(s: Session, broker: Broker | None) -> list[dict[str, Any]]:
    """Everything that is published, as the broker takes it."""
    if broker is None:
        return []
    spaces = {x.id: x for x in s.scalars(select(Space).where(Space.status == "active"))}
    found = publications.of_spaces(s, spaces)
    if not found:
        return []
    shelf = publications.shelf(s, found)
    kinds: dict[str, dict[str, None]] = {p.id: {} for p in found}  # in the order they come
    named: dict[str, str] = {}
    for entry in sorted(shelf.entries.values(), key=lambda e: e.id):
        if not shelf.ready(entry.id):
            continue
        if entry.type_id not in named:
            of = definition(s.get_one(EntryType, entry.type_id).definition)
            named[entry.type_id] = of.plural
        for publication in shelf.by[entry.id]:
            kinds[publication.id][named[entry.type_id]] = None
    for doc in shelf.documents.values():
        if shelf.ready(doc.id):
            for publication in shelf.by[doc.id]:
                kinds[publication.id]["Documents"] = None

    names = {x.organisation_id: x.name for x in spaces.values() if x.kind == "organisation"}
    groups = [
        (oid, f"organisation:{oid}", f"Knowledge of {names[oid]}", "", [
            p for p in found
            if spaces[p.space_id].kind != "shared" and spaces[p.space_id].organisation_id == oid
        ])
        for oid in sorted({spaces[p.space_id].organisation_id for p in found} & set(names))
    ]  # fmt: skip
    common = [p for p in found if spaces[p.space_id].kind == "shared"]
    if common:
        every = "Every agent reads it, whatever its organisation."
        groups.append((SHARED, "platform", SHARED_TITLE, every, common))
    out = []
    for group, visibility, title, every, inside in groups:
        out.append(
            _resource(
                broker, visibility, f"{group}/mcp", "mcp_server", "knowledge",
                title=title,
                summary="Tools to search and read what is published of the knowledge base.",
                says=[every] if every else [],
                tags=[],
                capabilities={
                    "mcp_protocol_version": mcp_tools.PROTOCOL,
                    "mcp_tools": [
                        {"name": t["name"], "description": t["description"]}
                        for t in mcp_tools.TOOLS
                    ],
                },
            )
        )  # fmt: skip
        for p in inside:
            space = spaces[p.space_id]
            where = f"{SHARED_TITLE} / {space.name}" if group == SHARED else space.name
            held = sorted(kinds[p.id], key=str.casefold)
            says = [f"From: {where}"] + ([f"Holds: {'; '.join(held)}"] if held else [])
            out.append(
                _resource(
                    broker, visibility, f"{group}/{p.id}", "dataset", p.id,
                    title=p.title,
                    summary=p.summary or f"A part of the knowledge base of {where}."[:200],
                    says=[*says, *([every] if every else []),
                          f"In the tools its name is “{p.title}”."],
                    tags=held,
                )
            )  # fmt: skip
    return out


def _resource(
    broker: Broker,
    visibility: str,
    key: str,
    kind: str,
    name: str,
    *,
    title: str,
    summary: str,
    says: list[str],
    tags: list[str],
    **more: Any,
) -> dict[str, Any]:
    slugs = dict.fromkeys(x for x in map(_slug, ["knowledge-base", *tags]) if x)
    return {
        "key": key,
        "kind": kind,
        "name": name,
        "title": title[:TITLE_MAX],
        "summary": summary,
        "description": "\n\n".join([*says, CONNECTING]),
        "tags": list(slugs)[:TAGS_MAX],
        "interfaces": [
            {
                "protocol": "mcp-streamable-http",
                "url": broker.mcp_url,
                "auth": {"scheme": "api_key"},  # the gateway's
            }
        ],
        "pricing": {"free": True},
        "access": {"visibility": visibility},
        **more,
    }


def _slug(text: str) -> str:
    """The text as the broker wants a tag; blank when there is nothing of it in ASCII."""
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:TAG_MAX]
