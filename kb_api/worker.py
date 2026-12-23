"""What has to happen after a request: telling pacod-id, following jobs, erasing.

Nothing is queued: the database says what is unfinished (an organisation pacod-id does not know
yet, a document being read, a space being erased), and each round looks for that and takes it
one step on. So a restart loses nothing, and a step that fails is simply still unfinished; it is
tried again after a while, less often each time.
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import time
from collections import OrderedDict
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from functools import partial
from typing import Any

from pacod_id.client import ApiError
from sqlalchemy import delete, or_, select, update
from sqlalchemy.orm import Session

from kb_api import extracting, leavers, shared
from kb_api.access import Access
from kb_api.db import (
    Audit,
    Copy,
    Database,
    Deletion,
    Document,
    Entry,
    EntryType,
    EntryVersion,
    Extraction,
    Notice,
    Person,
    Proposal,
    Space,
    Suggestion,
    now,
    record,
)
from kb_api.documents import CUT_SHORT, ERROR_MAX, INTERRUPTED, NOT_COPIED, project_made
from kb_api.entries import fingerprint, text_for_index
from kb_api.errors import Refused
from kb_api.fields import definition
from kb_api.identity import Identity
from kb_api.pipeline_client import Pipeline, PipelineRefused, Run
from kb_api.reading_tools import (
    DEFAULT_TOOLS,
    SEARCH_PASSAGES,
    Near,
    scope,
    searchable,
    with_title,
)
from kb_api.registry import Registry
from kb_api.spaces import name_collections

logger = logging.getLogger(__name__)

BUSY_SECS = 2.0  # between rounds while something is unfinished
IDLE_SECS = 30.0
NAMES_EVERY_SECS = 600.0  # organisations' names are read from pacod-id again
# kb's shared projects are read from the pipeline again (kb_api/shared.py): those whose count of
# documents changed, and now and then every one, since a decision on a held document changes
# no count.
SHARED_EVERY_SECS, SHARED_ALL_EVERY_SECS = 60.0, 600.0
RETRY_FIRST_SECS, RETRY_MAX_SECS = 2.0, 300.0
DELETED = "deleted-user"  # as the pipeline calls them
# So many entries are on their way to the search index at once: the pipeline remembers the
# last 100 jobs only.
INDEXING_MAX = 20
BLOCKED = "Content security check failed"  # how the pipeline refuses a text for good
GONE = "The document was replaced or erased meanwhile."
CLOSED = "Its space is closed."
NO_LONGER = "Whoever had it read may no longer add to its space."
RESTARTED = "The document store was restarted while it read this. Read it again."
BODIES_KEPT = 4
STEPS_MAX = 50  # of the log, recorded at once


class Worker:
    def __init__(self, db: Database, identity: Identity, pipeline: Pipeline) -> None:
        self._db, self._identity, self._pipeline = db, identity, pipeline
        # The texts of documents being read for entries, the latest few.
        self._bodies: OrderedDict[tuple[str, str], str] = OrderedDict()
        self.registry = Registry(identity)
        self._wake = asyncio.Event()
        self._task: asyncio.Task[None] | None = None
        # What failed: when to try again, and how long to wait after that.
        self._later: dict[str, tuple[float, float]] = {}
        self._erase_jobs: dict[str, str] = {}  # a space's or a document's id -> the job
        self._names_at: float | None = None
        # When the shared projects were read, and when every one of them; each one's count.
        self._shared_at: float | None = None
        self._shared_all_at: float | None = None
        self._shared_counts: dict[str, int] = {}
        self._putting = asyncio.Lock()
        # The conversations of readings that ended are forgotten at start, then after each
        # round that took a reading on (extracting.forget_ended).
        self._turns_forgotten = False
        # Every space's collection under its name (spaces.collection_name): once after start.
        self._collections_named = False

    # ---- life cycle ------------------------------------------------------------------------

    def start(self) -> None:
        self._identity.on_event(self._on_event)
        self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        if self._task is not None:
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task

    def wake(self) -> None:
        """Something is unfinished: do not wait for the next round."""
        self._wake.set()

    def _on_event(self, event: dict[str, Any]) -> None:
        kind = str(event.get("kind"))
        if kind == "principal.deleted" and event.get("principal_kind", "user") == "user":
            sub = str(event["sub"])
            self._identity_task(self._remember_deletion(sub))
        elif kind == "scope.upserted" and event.get("type") == "organisation":
            self._names_at = None
        if kind.startswith(("binding.", "principal.", "scope.")):
            self.wake()

    def _identity_task(self, work: Awaitable[None]) -> None:
        task = asyncio.ensure_future(work)
        task.add_done_callback(lambda t: t.cancelled() or t.exception())

    async def _remember_deletion(self, sub: str) -> None:
        def _save(s: Session) -> None:
            if s.get(Deletion, sub) is None:
                s.add(Deletion(sub=sub, since=now()))

        await self._db.run(_save)
        self.wake()

    async def begin(self) -> None:
        """What was on its way when kb-api stopped will not be heard of again."""
        await self._db.run(_give_up_sending)

    async def _run(self) -> None:
        await self.begin()
        while True:
            self._wake.clear()
            try:
                busy = await self.round()
            except Exception:  # the loop must not stop
                logger.exception("A round of kb-api's background work failed")
                busy = True
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(self._wake.wait(), BUSY_SECS if busy else IDLE_SECS)

    # ---- one round -------------------------------------------------------------------------

    async def round(self) -> bool:
        """Take everything unfinished one step on; True when something still is."""
        if self._identity.fresh:
            await self._db.run(lambda s: leavers.sweep(s, self._is_member))
        await self._try("names", self._read_names)
        await self._try("shared", self._read_shared)
        if not self._collections_named:
            await self._try("collections", self._name_collections)

        # Organisations before the workspaces in them: pacod-id refuses the other order.
        waiting = await self._db.run(_not_in_step)
        for space in waiting:
            await self._try(f"put {space.id}", partial(self.put, space))
        unread = await self._db.run(_unsettled)
        for doc, project in unread:
            step = self._read if doc.status == "reading" else self._erase
            await self._try(f"{doc.status} {doc.id}", partial(step, doc, project))
        reading = await self._db.run(extracting.unfinished)
        for x in reading:
            await self._try(f"extract {x.id}", partial(self._extract, x))
        if reading or not self._turns_forgotten:
            await self._try("forget turns", self._forget_turns)
        at = time.monotonic()
        # Those that failed lately wait, and must not keep the others waiting too.
        failed = [
            key.removeprefix("index ")
            for key, (due, _) in self._later.items()
            if key.startswith("index ") and due > at
        ]
        unindexed = await self._db.run(lambda s: _unindexed(s, failed))
        for entry in unindexed:
            await self._try(f"index {entry.id}", partial(self._index, entry))
        leaving = await self._db.run(_erasing_entries)
        for entry, project in leaving:
            await self._try(
                f"erase {entry.id}", partial(self._erase_entry, entry, project)
            )
        doomed = await self._db.run(_erasing_spaces)
        for space in doomed:
            await self._try(f"erase {space.id}", partial(self._erase_space, space))
        deleted = await self._db.run(lambda s: [d.sub for d in s.scalars(select(Deletion))])
        for sub in deleted:
            await self._try(f"delete {sub}", partial(self._erase_person, sub))
        return bool(waiting or unread or reading or unindexed or failed or leaving or doomed)

    async def _name_collections(self) -> None:
        """The spaces made before their collections were named after them get their names, and
        the pipeline moves each collection it holds under another name to it."""
        spaces = await self._db.run(name_collections)
        held = await self._pipeline.collections() if spaces else {}
        for project, collection in spaces:
            if project in held and held[project] != collection:
                await self._pipeline.move_collection(project, collection)
                logger.info("Project %s: its collection is named after its space now", project)
        self._collections_named = True

    async def _try(self, key: str, work: Callable[[], Awaitable[None]]) -> None:
        due, wait = self._later.get(key, (0.0, RETRY_FIRST_SECS))
        if time.monotonic() < due:
            return
        try:
            await work()
        except (Refused, PipelineRefused, ApiError) as exc:
            logger.warning("%s: %s; trying again in %.0f s", key, exc, wait)
            self._later[key] = (time.monotonic() + wait, min(wait * 2, RETRY_MAX_SECS))
        except Exception:
            logger.exception("%s failed; trying again in %.0f s", key, wait)
            self._later[key] = (time.monotonic() + wait, min(wait * 2, RETRY_MAX_SECS))
        else:
            self._later.pop(key, None)

    def _is_member(self, sub: str, organisation_id: str) -> bool:
        access = Access(self._identity.catalog, sub, self._identity.subject(sub))
        return access.member_of(organisation_id)

    # ---- pacod-id --------------------------------------------------------------------------

    async def put(self, space: Space) -> None:
        """Tell pacod-id of a space as it is in the database now."""
        async with self._putting:
            current = await self._db.run(lambda s: s.get(Space, space.id))
            if current is None or current.in_step or current.status != "active":
                return
            await self.registry.put(current)

            def _done(s: Session) -> None:
                # Unless it was renamed again meanwhile.
                s.execute(
                    update(Space)
                    .where(Space.id == current.id, Space.name == current.name)
                    .values(in_step=True)
                )

            await self._db.run(_done)

    async def _read_names(self) -> None:
        """Another product may have renamed an organisation."""
        if self._names_at is not None and time.monotonic() - self._names_at < NAMES_EVERY_SECS:
            return
        if not await self._db.run(lambda s: bool(s.scalars(select(Space.id).limit(1)).first())):
            return
        known = {o.id: o for o in await self.registry.organisations()}
        self._names_at = time.monotonic()

        def _save(s: Session) -> None:
            for space in s.scalars(select(Space).where(Space.kind == "organisation")):
                organisation = known.get(space.organisation_id)
                # One we have just named ourselves keeps our name until pacod-id has it.
                if organisation is not None and space.in_step:
                    space.name, space.slug = organisation.name, organisation.slug

        await self._db.run(_save)

    async def _read_shared(self) -> None:
        """Keep the shared spaces in step with kb's shared projects (kb_api/shared.py)."""
        at = time.monotonic()
        if self._shared_at is not None and at - self._shared_at < SHARED_EVERY_SECS:
            return
        every = self._shared_all_at is None or at - self._shared_all_at >= SHARED_ALL_EVERY_SECS
        projects = await self._pipeline.shared_project_list()
        found = await self._db.run(lambda s: shared.keep_projects(s, projects))
        counts = {str(p["slug"]): int(p.get("doc_count") or 0) for p in projects}
        for space in found:
            if not every and self._shared_counts.get(space.project) == counts[space.project]:
                continue
            manifests = await self._pipeline.manifests(space.project)
            if manifests is None:
                continue  # gone meanwhile: the next reading drops its space
            await self._db.run(partial(shared.keep_documents, space=space, manifests=manifests))
            self._shared_counts[space.project] = counts[space.project]
        self._shared_counts = {k: v for k, v in self._shared_counts.items() if k in counts}
        self._shared_at = at
        if every:
            self._shared_all_at = at

    # ---- documents -------------------------------------------------------------------------

    async def _read(self, doc: Document, project: str) -> None:
        """Follow the job that reads a document; of a copy, start it first."""
        if doc.copy_of and not doc.job_id:
            await self._copy(doc, project)
            return
        job = await self._pipeline.job(doc.job_id)
        status, error, title = "failed", "", ""
        found: dict[str, str] = {}
        # The job of one a restart cut short is kept, with its copy of the file: it can be
        # read again from it (kb_api/documents.py begin_again). Every other is forgotten.
        kept = False
        if job is None and doc.copy_of:
            await self._settle(doc, job_id="")
            raise PipelineRefused(0, "the pipeline was restarted")  # copied again, after a while
        if job is None:
            error = INTERRUPTED
        elif job["status"] in ("pending", "running"):
            return
        elif job["status"] == "error":
            error = str(job.get("error") or "It could not be read.")
            if error == "interrupted by restart":
                error, kept = CUT_SHORT, True
        else:
            # Which document it became: queued, the pipeline named the one it was to be; a
            # document kept with its history (a shared space's) stays the version it was when
            # the content turns out the same.
            made = str((job.get("result") or {}).get("doc_id") or "") or doc.doc_id
            stored = await self._pipeline.document(project, made)
            manifest = (stored or {}).get("manifest") or {}
            title = str(manifest.get("title") or "")
            if manifest.get("status") not in (None, "", "ok"):
                status = "held"
            elif int((job.get("result") or {}).get("chunks") or 0) > 0:
                status = "ok"
            else:
                error = "No text was found in it."
            found["doc_id"] = made

        done = {"status": status, "error": error[:ERROR_MAX], "copy_of": None, "copy_stamp": ""}
        if status == "failed" and not kept:
            found["job_id"] = ""  # nothing to read it again from
        await self._settle(doc, **done, **found, **({"title": title} if title else {}))
        if job is not None and not kept:
            await self._pipeline.forget_job(doc.job_id)

    async def _settle(self, doc: Document, **values: Any) -> None:
        """Change a document that is being read, unless it was replaced or erased meanwhile."""

        def _save(s: Session) -> None:
            current = s.get(Document, doc.id)
            if current is None or current.job_id != doc.job_id or current.status != "reading":
                return
            for name, value in values.items():
                setattr(current, name, value)
            if current.status == "ok" and current.mode == "advanced" and not current.entry_id:
                extracting.begin(s, current, current.added_by)

        await self._db.run(_save)

    async def _copy(self, doc: Document, project: str) -> None:
        """Have the pipeline copy a document from another space."""

        def _source(s: Session) -> tuple[Document, Space, Space] | None:
            source, there = s.get(Document, doc.copy_of), s.get(Space, doc.space_id)
            if source is None or there is None:
                return None
            home = s.get_one(Space, source.space_id)
            as_it_was = source.status == "ok" and source.added_at == doc.copy_stamp
            return (source, home, there) if as_it_was and home.status != "erasing" else None

        found = await self._db.run(_source)
        if found is None:
            await self._not_copied(doc)
            return
        source, home, there = found
        if not there.project_made:
            await self._pipeline.make_project(project, there.collection)
            await self._db.run(lambda s: project_made(s, there.id))
        try:
            job_id, doc_id = await self._pipeline.copy_document(
                home.project, source.doc_id, project, doc.id
            )
        except PipelineRefused as exc:
            if exc.status != 404:
                raise
            await self._not_copied(doc)
            return

        def _begun(s: Session) -> None:
            current = s.get(Document, doc.id)
            if current is not None:
                current.doc_id = doc_id  # also when it is to be erased again
                if current.status == "reading" and not current.job_id:
                    current.job_id = job_id

        await self._db.run(_begun)

    async def _not_copied(self, doc: Document) -> None:
        await self._settle(
            doc, status="failed", error=NOT_COPIED, copy_of=None, copy_stamp=""
        )

    async def _erase(self, doc: Document, project: str) -> None:
        if not await self._erased(doc.id, lambda: self._erase_document(doc, project)):
            return
        if doc.job_id:  # a failed one's, kept with its copy of the file
            await self._pipeline.forget_job(doc.job_id)

        def _gone(s: Session) -> None:
            current = s.get(Document, doc.id)
            if current is not None:
                s.delete(current)

        await self._db.run(_gone)

    # ---- reading documents for entries (kb_api/extracting.py) ------------------------------

    def _access(self, sub: str) -> Access:
        return Access(self._identity.catalog, sub, self._identity.subject(sub))

    async def _forget_turns(self) -> None:
        await self._db.run(extracting.forget_ended)
        self._turns_forgotten = True

    async def _extract(self, x: Extraction) -> None:
        if x.status == "waiting":
            await self._ask_turn(x)
        else:
            await self._follow_turn(x)

    async def _ask_turn(self, x: Extraction) -> None:
        """Have the pipeline do the reading's next turn."""

        def _body(s: Session) -> dict[str, Any] | None:
            current = s.get(Extraction, x.id)
            if current is None or current.status != "waiting":
                return None
            doc, space = s.get(Document, current.document_id), s.get(Space, current.space_id)
            if doc is None or space is None or (why := _unreadable(doc, space)):
                extracting.failed(current, why if doc and space else GONE)
                return None
            access = self._access(current.started_by)
            if not _may_read_for_entries(access, space, current):
                extracting.failed(current, NO_LONGER)
                return None
            return extracting.turn_body(s, space, doc, current)

        body = await self._db.run(_body)
        if body is None:
            return
        try:
            job_id, agent = await self._pipeline.reading_turn(body, actor=x.started_by)
        except PipelineRefused as exc:
            # 409: a test reading, and no dev version of the reader to test.
            if exc.status not in (404, 409, 422):
                raise
            refused = (
                exc.detail  # says what is missing
                if exc.status == 409
                else f"The document store refused to read it: {exc.detail or exc.status}"
            )
            await self._db.run(lambda s: _fail_open(s, x.id, refused))
            return

        def _asked(s: Session) -> None:
            current = s.get(Extraction, x.id)
            if current is not None and current.status == "waiting":
                current.status, current.job_id = "asking", job_id
                extracting.pinned(current, agent)

        await self._db.run(_asked)

    async def _follow_turn(self, x: Extraction) -> None:
        """Follow the turn's job; once it is done, run the tools the reader called."""
        job = await self._pipeline.job(x.job_id)
        if job is not None and job["status"] in ("pending", "running"):
            return
        error = ""
        if job is None:
            error = RESTARTED
        elif job["status"] == "error":
            error = str(job.get("error") or "It could not be read for entries.")
        result = (job or {}).get("result") or {}
        needs = await self._db.run(lambda s: _needs(s, self._access(x.started_by), x, result))
        near: dict[str, list[Near]] = {}
        if needs is None:
            body: str | None = None
            meant: dict[str, list[str]] = {}
        else:
            body = await self._body(needs)
            meant = await self._meant(x, needs, result) if not error else {}
            near = await self._near(x, needs, result) if not error else {}

        def _take(s: Session) -> tuple[Run, list[dict[str, Any]], bool] | None:
            """What the turn came to, as steps of the reading's run of the log."""
            current = s.get(Extraction, x.id)
            if current is None or current.status != "asking" or current.job_id != x.job_id:
                return None
            doc, space = s.get(Document, current.document_id), s.get(Space, current.space_id)
            if doc is None or space is None or (why := _unreadable(doc, space)):
                extracting.failed(current, why if doc and space else GONE)
                return None
            access = self._access(current.started_by)
            if not _may_read_for_entries(access, space, current):
                extracting.failed(current, NO_LONGER)
                return None
            run = extracting.run_of(current, space, doc)
            if error:
                extracting.count(current, result)  # a turn that went wrong may have cost
                current.attempts += 1
                # final: the pipeline knows that asking again would go wrong the same way.
                if result.get("final") or current.attempts >= extracting.attempts_of(current):
                    steps = extracting.stop(s, access, space, doc, current, error, body=body)
                    return run, steps, True
                current.status, current.job_id = "waiting", ""  # the turn once more
                return None
            if body is None:
                extracting.failed(current, GONE)
                return run, [], True
            steps = extracting.take_turn(
                s, access, space, doc, current, result, body=body, meant=meant, near=near
            )
            return run, steps, current.status != "waiting"

        told = await self._db.run(_take)
        if job is not None:
            await self._pipeline.forget_job(x.job_id)
        if told is not None:
            run, steps, finished = told
            for start in range(0, max(len(steps), 1), STEPS_MAX):
                last = start + STEPS_MAX >= len(steps)
                await self._pipeline.record(
                    run, steps[start : start + STEPS_MAX], finish=finished and last
                )

    async def _body(self, needs: _Needs) -> str | None:
        """The text the reader reads, as the pipeline gave it to the model."""
        key = (needs.project, needs.doc_id)
        if key in self._bodies:
            self._bodies.move_to_end(key)
            return self._bodies[key]
        stored = await self._pipeline.document(needs.project, needs.doc_id)
        if stored is None:
            return None
        title = str((stored.get("manifest") or {}).get("title") or "")
        body = with_title(str(stored.get("body") or ""), title, needs.file_name)
        self._bodies[key] = body
        while len(self._bodies) > BODIES_KEPT:
            self._bodies.popitem(last=False)
        return body

    async def _meant(
        self, x: Extraction, needs: _Needs, result: dict[str, Any]
    ) -> dict[str, list[str]]:
        """What searches by meaning find for the turn's find_entries: entries of the reading's
        scope alone (kb_api/reading_tools.scope), never the document itself."""
        if not needs.by_meaning or not needs.indexed:
            return {}
        queries = []
        for call in result.get("tool_calls") or []:
            if isinstance(call, dict) and call.get("name") == "find_entries":
                args = _json(call.get("arguments"))
                query = str(args.get("query") or "").strip()
                if query and query not in queries:
                    queries.append(query)
        only = {project: list(ids) for project, ids in needs.indexed.items()}
        meant: dict[str, list[str]] = {}
        for query in queries[: extracting.QUERIES_MAX]:
            try:
                hits = await self._pipeline.search(
                    query, list(only), needs.limit * 2, actor=x.started_by, only=only,
                    for_ai=True, run=needs.run,
                )  # fmt: skip
            except (PipelineRefused, Refused) as exc:
                logger.info("A search by meaning of reading %s failed: %s", x.id, exc)
                continue
            found = [needs.indexed.get(str(h["project"]), {}).get(str(h["source_id"]))
                     for h in hits]  # fmt: skip
            meant[query] = list(dict.fromkeys(e for e in found if e))
        return meant

    async def _near(
        self, x: Extraction, needs: _Needs, result: dict[str, Any]
    ) -> dict[str, list[Near]]:
        """What the vector store holds nearest in meaning for the turn's search_passages: of
        the reading's scope alone (kb_api/reading_tools.searchable), never the document itself."""
        if not needs.searchable:
            return {}
        queries = []
        for call in result.get("tool_calls") or []:
            if isinstance(call, dict) and call.get("name") == SEARCH_PASSAGES:
                query = str(_json(call.get("arguments")).get("query") or "").strip()
                if query and query not in queries:
                    queries.append(query)
        only = {project: list(ids) for project, ids in needs.searchable.items()}
        near: dict[str, list[Near]] = {}
        for query in queries[: extracting.QUERIES_MAX]:
            try:
                hits = await self._pipeline.search(
                    query, list(only), needs.limit, actor=x.started_by, only=only,
                    run=needs.run, keyword=False,
                )  # fmt: skip
            except (PipelineRefused, Refused) as exc:
                logger.info("A search of the vector store of reading %s failed: %s", x.id, exc)
                continue
            found = []
            for h in hits:
                item = needs.searchable.get(str(h["project"]), {}).get(str(h["source_id"]))
                if item is not None:
                    kind, item_id = item
                    found.append(
                        Near(kind, item_id, str(h["text"]), float(h.get("score") or 0.0))
                    )
            near[query] = found
        return near

    # ---- entries ---------------------------------------------------------------------------

    async def _index(self, entry: Entry) -> None:
        """Bring what the search index has of an entry one step nearer to what it should have.

        One job at a time for each, so that an older text never overtakes a newer one."""
        if entry.job_id:
            await self._follow(entry)
        else:
            await self._send(entry)

    async def _send(self, entry: Entry) -> None:
        def _text(s: Session) -> tuple[Space, str, str] | None:
            current, space = s.get(Entry, entry.id), s.get(Space, entry.space_id)
            if current is None or space is None or current.status != "active":
                return None
            of = definition(s.get_one(EntryType, current.type_id).definition)
            return space, current.title, text_for_index(current, space, of)

        found = await self._db.run(_text)
        if found is None:
            return
        space, title, text = found
        if not space.project_made:
            await self._pipeline.make_project(space.project, space.collection)
            await self._db.run(lambda s: project_made(s, space.id))
        job_id, doc_id = await self._pipeline.send_text(space.project, entry.id, title, text)

        def _sent(s: Session) -> None:
            current = s.get(Entry, entry.id)
            if current is not None:
                current.job_id, current.doc_id = job_id, doc_id
                current.sent = fingerprint(text)

        await self._db.run(_sent)

    async def _follow(self, entry: Entry) -> None:
        job = await self._pipeline.job(entry.job_id)
        if job is not None and job["status"] in ("pending", "running"):
            return
        error, held = "", False
        if job is None:
            error = "the pipeline was restarted"
        elif job["status"] == "error":
            error = str(job.get("error") or "the pipeline failed")
            held = error.startswith(BLOCKED)
        else:
            held = (job.get("result") or {}).get("status") not in (None, "ok")
        if held and error:
            # What the pipeline has of it is an earlier text.
            project = await self._db.run(lambda s: s.get_one(Space, entry.space_id).project)
            if not await self._erased(
                entry.id, lambda: self._pipeline.erase_document(project, entry.doc_id)
            ):
                return
        read = held or not error

        def _save(s: Session) -> None:
            current = s.get(Entry, entry.id)
            if current is None:
                return
            if read:
                current.indexed, current.held = current.sent, held
            current.job_id = current.sent = ""

        await self._db.run(_save)
        if job is not None:
            await self._pipeline.forget_job(entry.job_id)
        if not read:
            raise PipelineRefused(0, error)  # sent again, after a while

    async def _erase_entry(self, entry: Entry, project: str) -> None:
        """Its files first, each by itself (:meth:`_erase`); then its text; then the entry."""

        def _files(s: Session) -> bool:
            files = s.scalars(select(Document).where(Document.entry_id == entry.id)).all()
            for doc in files:
                if doc.status not in ("sending", "erasing"):
                    # A failed one's job, kept with its file, is forgotten with it (_erase).
                    doc.job_id = doc.job_id if doc.status == "failed" else ""
                    doc.status = "erasing"
            return bool(files)

        if await self._db.run(_files):
            return
        if not await self._erased(entry.id, lambda: self._erase_text(entry, project)):
            return

        def _gone(s: Session) -> None:
            current = s.get(Entry, entry.id)
            if current is not None:
                s.delete(current)

        await self._db.run(_gone)

    async def _erase_text(self, entry: Entry, project: str) -> str | None:
        doc_id = entry.doc_id or await self._pipeline.find(project, entry.id)
        if doc_id:
            return await self._pipeline.erase_document(project, doc_id)
        # Never indexed: what the log holds of it (a tool's answer) is erased by its id.
        await self._pipeline.erase_traces(project, [entry.id])
        return None

    async def _erase_document(self, doc: Document, project: str) -> str | None:
        # Blank when kb-api was stopped before it heard that the pipeline took it.
        doc_id = doc.doc_id or await self._pipeline.find(project, doc.id)
        if doc_id:
            return await self._pipeline.erase_document(project, doc_id)
        await self._pipeline.erase_traces(project, [doc.id])
        return None

    async def _erased(self, key: str, begin: Callable[[], Awaitable[str | None]]) -> bool:
        """Follow an erasure, starting it first; True once it is done."""
        job_id = self._erase_jobs.get(key)
        if job_id is None:
            job_id = await begin()
            if job_id is None:
                return True
            self._erase_jobs[key] = job_id
        job = await self._pipeline.job(job_id)
        if job is not None and job["status"] in ("pending", "running"):
            return False
        del self._erase_jobs[key]
        if job is not None:
            await self._pipeline.forget_job(job_id)
        if job is None or job["status"] != "done":
            raise PipelineRefused(0, "the erasure did not finish")
        return True

    # ---- spaces and people -----------------------------------------------------------------

    async def _erase_space(self, space: Space) -> None:
        def _busy(s: Session) -> bool:
            query = select(Document.id).where(
                Document.space_id == space.id, Document.status == "sending"
            )
            return s.scalars(query).first() is not None

        # An upload under way would arrive after the erasure and stay behind.
        if await self._db.run(_busy):
            return
        if space.project_made and not await self._erased(
            space.id, lambda: self._pipeline.erase_project(space.project)
        ):
            return
        await self.registry.remove(space)

        def _gone(s: Session) -> None:
            current = s.get(Space, space.id)
            if current is not None:
                record(s, leavers.SYSTEM, "space.erased", space.id)
                s.delete(current)

        await self._db.run(_gone)

    async def _erase_person(self, sub: str) -> None:
        """Erase a deleted account's traces and tell pacod-id, once their spaces are gone."""

        def _owns(s: Session) -> bool:
            return s.scalars(select(Space.id).where(Space.owner == sub)).first() is not None

        if await self._db.run(_owns):
            return
        await self._pipeline.erase_person(sub)

        def _forget(s: Session) -> None:
            person = s.get(Person, sub)
            if person is not None:
                s.delete(person)
            s.execute(delete(Notice).where(Notice.sub == sub))
            for column in (
                Space.created_by, Document.added_by, Entry.created_by, Entry.changed_by,
                EntryVersion.by, EntryType.changed_by, Proposal.made_by, Proposal.decided_by,
                Copy.approved_by, Audit.actor, Suggestion.decided_by,
            ):
                s.execute(update(column.class_).where(column == sub).values({column: DELETED}))

        await self._db.run(_forget)
        await self._identity.client.deletion_done(sub)

        def _told(s: Session) -> None:
            row = s.get(Deletion, sub)
            if row is not None:
                s.delete(row)

        await self._db.run(_told)
        logger.info("Erased a deleted account and confirmed it to pacod-id")


# ---- what is unfinished --------------------------------------------------------------------


def _unreadable(doc: Document, space: Space) -> str:
    """Why a document cannot be read for entries now; blank when it can."""
    if doc.status != "ok":
        return GONE
    if space.status != "active":
        return CLOSED
    return ""


def _may_read_for_entries(access: Access, space: Space, x: Extraction) -> bool:
    """Whoever had it read may still save in the space; a test's, test the reading agent."""
    return access.may("write", space) and (not x.test or access.kb_admin)


@dataclass
class _Needs:
    """What a reading's turn needs from the pipeline besides its answer: the document, and the
    entries of the reading's scope that the search index has (project -> its doc id -> the
    entry), for searches by meaning."""

    project: str
    doc_id: str
    file_name: str
    run: Run
    by_meaning: bool
    limit: int
    indexed: dict[str, dict[str, str]] = field(default_factory=dict)
    # For search_passages, when the version has it and the turn asked: what it searches.
    searchable: dict[str, dict[str, tuple[str, str]]] = field(default_factory=dict)


def _needs(
    s: Session, access: Access, x: Extraction, result: dict[str, Any]
) -> _Needs | None:
    current = s.get(Extraction, x.id)
    if current is None:
        return None
    doc, space = s.get(Document, current.document_id), s.get(Space, current.space_id)
    if doc is None or space is None or not doc.doc_id:
        return None
    given = extracting.settings_of(current)
    finds = any(
        isinstance(c, dict) and c.get("name") == "find_entries"
        for c in result.get("tool_calls") or []
    )
    needs = _Needs(
        project=space.project,
        doc_id=doc.doc_id,
        file_name=doc.name,
        run=extracting.run_of(current, space, doc),
        by_meaning=finds and given.get("find_by_meaning") is not False,
        limit=int(given.get("find_limit") or 10),
    )
    if needs.by_meaning:
        for there in scope(s, access, space):
            if not there.project_made:
                continue
            query = select(Entry.doc_id, Entry.id).where(
                Entry.space_id == there.id, Entry.status == "active", Entry.doc_id != ""
            )
            ids = {str(row[0]): str(row[1]) for row in s.execute(query)}
            if ids:
                needs.indexed.setdefault(there.project, {}).update(ids)
    asks = any(
        isinstance(c, dict) and c.get("name") == SEARCH_PASSAGES
        for c in result.get("tool_calls") or []
    )
    if asks and SEARCH_PASSAGES in (given.get("tools") or DEFAULT_TOOLS):
        needs.searchable = searchable(s, access, space, doc.id)
    return needs


def _json(text: Any) -> dict[str, Any]:
    try:
        out = json.loads(text or "{}")
    except (TypeError, ValueError):
        return {}
    return out if isinstance(out, dict) else {}


def _fail_open(s: Session, extraction_id: str, error: str) -> None:
    current = s.get(Extraction, extraction_id)
    if current is not None and current.status in extracting.OPEN:
        extracting.failed(current, error)


def _not_in_step(s: Session) -> list[Space]:
    query = select(Space).where(Space.status == "active", Space.in_step.is_(False))
    return sorted(s.scalars(query), key=lambda x: x.kind != "organisation")


def _unsettled(s: Session) -> list[tuple[Document, str]]:
    query = (
        select(Document, Space.project)
        .join(Space, Space.id == Document.space_id)
        .where(or_(Document.status == "reading", Document.status == "erasing"))
    )
    return [(doc, project) for doc, project in s.execute(query)]


def _unindexed(s: Session, failed: list[str]) -> list[Entry]:
    """The entries whose text in the search index is not what it should be: those on their way,
    and as many others as may join them, but not the *failed*."""
    ready = (
        select(Entry)
        .join(Space, Space.id == Entry.space_id)
        .where(Entry.status == "active", Space.status == "active")
    )
    on_their_way = list(s.scalars(ready.where(Entry.job_id != "")))
    room = max(0, INDEXING_MAX - len(on_their_way))
    waiting = ready.where(
        Entry.job_id == "", Entry.wanted != Entry.indexed, Entry.id.not_in(failed)
    )
    return [*on_their_way, *s.scalars(waiting.order_by(Entry.changed_at).limit(room))]


def _erasing_entries(s: Session) -> list[tuple[Entry, str]]:
    query = (
        select(Entry, Space.project)
        .join(Space, Space.id == Entry.space_id)
        .where(Entry.status == "erasing", Space.status != "erasing")
    )
    return [(entry, project) for entry, project in s.execute(query)]


def _erasing_spaces(s: Session) -> list[Space]:
    """Workspaces and private spaces before the organisations they are in."""
    query = select(Space).where(Space.status == "erasing")
    return sorted(s.scalars(query), key=lambda x: x.kind == "organisation")


def _give_up_sending(s: Session) -> None:
    s.execute(
        update(Document)
        .where(Document.status == "sending")
        .values(status="failed", error=INTERRUPTED)
    )
