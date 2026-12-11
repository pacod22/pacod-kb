"""Web pages that entries lead to, looked at once a day for what is new on them.

A field says whether its pages are (``FieldDef.watched``). What is new is a paragraph that was
not there at any time before: it is kept, a short piece of it, until someone who may change the
entry has seen it. The first look only says what there is.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from kb_api import entries
from kb_api.access import Access
from kb_api.db import Database, Entry, EntryType, Space, WatchedPage, now
from kb_api.entries import Reader
from kb_api.errors import Refused, not_found
from kb_api.fields import definition
from kb_api.pipeline_client import Pipeline, PipelineRefused

logger = logging.getLogger(__name__)

EVERY = timedelta(hours=24)
ROUND_SECS = 600.0  # how often it looks for pages that are due
AT_ONCE = 20  # pages in one round
NEWS_MAX, NEWS_LENGTH = 20, 300  # paragraphs that are kept as new, and characters of each
KNOWN_MAX = 3000  # paragraphs a page had, that are remembered

NOT_READ = "The page could not be read. Perhaps it is gone, or the site refuses to be read."
NO_TEXT = "There is no text on the page that could be read."


class Watcher:
    def __init__(self, db: Database, pipeline: Pipeline) -> None:
        self._db, self._pipeline = db, pipeline

    async def round(self) -> None:
        """Look at the pages whose turn it is."""
        await self._db.run(_bring_up_to_date)
        for url in await self._db.run(_due):
            try:
                found = await self._pipeline.look_at(url)
            except PipelineRefused as exc:
                logger.info("A watched page was not read: the pipeline answered %d", exc.status)
                found = None
            except Refused as exc:  # the pipeline is away: they are still due
                logger.warning("Watched pages wait: %s", exc.message)
                return

            def _keep(s: Session, url: str = url, found: list[str] | None = found) -> None:
                _seen(s, url, found)

            await self._db.run(_keep)


def _bring_up_to_date(s: Session) -> None:
    """A row for every page that is to be looked at, and for no other."""
    fields: dict[str, list[str]] = {}  # a type's id -> its fields that are watched
    for row in s.scalars(select(EntryType)):
        keys = [f.key for f in definition(row.definition).fields if f.watched]
        if keys:
            fields[row.id] = keys
    wanted: dict[tuple[str, str], str] = {}
    query = select(Entry).join(Space, Space.id == Entry.space_id)
    query = query.where(
        Entry.type_id.in_(fields), Entry.status == "active", Space.status == "active"
    )
    for entry in s.scalars(query):
        values = json.loads(entry.data)
        for key in fields[entry.type_id]:
            if values.get(key):
                wanted[entry.id, key] = str(values[key])
    for page in s.scalars(select(WatchedPage)):
        url = wanted.pop((page.entry_id, page.field), None)
        if url is None:
            s.delete(page)
        elif url != page.url:
            _begin(page, url)
    for (entry_id, key), url in wanted.items():
        page = WatchedPage(entry_id=entry_id, field=key)
        _begin(page, url)
        s.add(page)


def _begin(page: WatchedPage, url: str) -> None:
    page.url, page.looked_at, page.error = url, "", ""
    page.known, page.news, page.news_at = "", "[]", ""


def _due(s: Session) -> list[str]:
    """The pages whose turn it is, each once, those that have waited longest first."""
    before = (datetime.now(UTC) - EVERY).isoformat(timespec="seconds")
    query = select(WatchedPage.url, WatchedPage.looked_at).where(
        or_(WatchedPage.looked_at == "", WatchedPage.looked_at <= before)
    )
    pages = s.execute(query.order_by(WatchedPage.looked_at, WatchedPage.url))
    return list(dict.fromkeys(url for url, _ in pages))[:AT_ONCE]


def _seen(s: Session, url: str, paragraphs: list[str] | None) -> None:
    """What a look at *url* found; None: it could not be read."""
    marked = {m: p for p in paragraphs or [] if (m := _mark(p))}
    for page in s.scalars(select(WatchedPage).where(WatchedPage.url == url)):
        page.looked_at = now()
        page.error = NOT_READ if paragraphs is None else "" if marked else NO_TEXT
        if not marked:
            continue
        known = json.loads(page.known) if page.known else None
        if known is not None:
            before = set(known)
            fresh = [_short(p) for m, p in marked.items() if m not in before]
            if fresh:
                page.news = json.dumps(
                    [*fresh, *json.loads(page.news)][:NEWS_MAX], ensure_ascii=False
                )
                page.news_at = page.news_at or page.looked_at
        page.known = json.dumps(list(dict.fromkeys([*marked, *(known or [])]))[:KNOWN_MAX])


def _mark(paragraph: str) -> str:
    """What a paragraph is known by; blank when it is too short to be news. Numbers in a short
    one count for nothing: a date, or how many comments there are, is none either."""
    words = re.sub(r"[\W_]+", " ", paragraph).casefold().split()
    if len(words) < 4:
        return ""
    if len(words) <= 12:
        words = [w for w in words if not any(c.isdigit() for c in w)]
    return hashlib.sha256(" ".join(words).encode()).hexdigest()[:16]


def _short(paragraph: str) -> str:
    plain = re.sub(r"\s+", " ", re.sub(r"^[#>*\-|\s]+|[*_`|\\]+", " ", paragraph)).strip()
    return plain if len(plain) <= NEWS_LENGTH else plain[:NEWS_LENGTH].rstrip() + "…"


# ---- what is shown --------------------------------------------------------------------------


def of_entry(s: Session, reader: Reader, entry: Entry) -> list[dict[str, Any]]:
    """The entry's pages that are looked at; one whose address has changed, only once it was."""
    values = json.loads(entry.data)
    pages = {p.field: p for p in s.scalars(select(WatchedPage).where(
        WatchedPage.entry_id == entry.id
    ))}  # fmt: skip
    of = definition(reader.type(entry.type_id).definition)
    return [
        {
            "field": f.key, "label": f.label, "url": page.url, "looked_at": page.looked_at,
            "error": page.error, "news": json.loads(page.news), "news_at": page.news_at,
        }
        for f in of.here(reader.spaces[entry.space_id].kind)
        if f.watched
        and (page := pages.get(f.key)) is not None
        and page.url == values.get(f.key)
    ]  # fmt: skip


def with_news(s: Session, access: Access) -> list[dict[str, Any]]:
    """The entries with news on their pages, of those the person may change."""
    reader = Reader(s, access)
    mine = [x.id for x in reader.spaces.values() if access.may("write", x)]
    query = select(Entry).join(WatchedPage, WatchedPage.entry_id == Entry.id)
    query = query.where(
        Entry.space_id.in_(mine), Entry.status == "active", WatchedPage.news_at != ""
    )
    found: dict[str, Entry] = {e.id: e for e in s.scalars(query)}
    out = []
    for entry in found.values():
        pages = [p for p in of_entry(s, reader, entry) if p["news"]]
        if pages:
            since = min(p["news_at"] for p in pages)
            count = sum(len(p["news"]) for p in pages)
            out.append({**reader.brief(entry), "since": since, "news": count})
    return sorted(out, key=lambda x: (x["since"], x["title"].casefold()), reverse=True)


def mark_seen(s: Session, access: Access, entry_id: str, key: str, looked_at: str) -> None:
    """The person has seen what is new; not what was found after they looked."""
    entries.find(s, access, entry_id, change=True)
    page = s.get(WatchedPage, (entry_id, key))
    if page is None:
        raise not_found()
    if page.looked_at != looked_at:
        raise Refused(409, "changed", "There is more news on the page. Look again.")
    page.news, page.news_at = "[]", ""
