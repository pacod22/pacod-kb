"""What has to happen after a request: telling pacod-id, following jobs, erasing.

Nothing is queued: the database says what is unfinished (an organisation pacod-id does not know
yet, a document being read, a space being erased), and each round looks for that and takes it
one step on. So a restart loses nothing, and a step that fails is simply still unfinished; it is
tried again after a while, less often each time.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import time
from collections.abc import Awaitable, Callable
from functools import partial
from typing import Any

from pacod_id.client import ApiError
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session

from kb_api import leavers
from kb_api.access import Access
from kb_api.db import Audit, Database, Deletion, Document, Person, Space, now, record
from kb_api.documents import ERROR_MAX, INTERRUPTED
from kb_api.errors import Refused
from kb_api.identity import Identity
from kb_api.pipeline_client import Pipeline, PipelineRefused
from kb_api.registry import Registry

logger = logging.getLogger(__name__)

BUSY_SECS = 2.0  # between rounds while something is unfinished
IDLE_SECS = 30.0
NAMES_EVERY_SECS = 600.0  # organisations' names are read from pacod-id again
RETRY_FIRST_SECS, RETRY_MAX_SECS = 2.0, 300.0
DELETED = "deleted-user"  # as the pipeline calls them


class Worker:
    def __init__(self, db: Database, identity: Identity, pipeline: Pipeline) -> None:
        self._db, self._identity, self._pipeline = db, identity, pipeline
        self.registry = Registry(identity)
        self._wake = asyncio.Event()
        self._task: asyncio.Task[None] | None = None
        # What failed: when to try again, and how long to wait after that.
        self._later: dict[str, tuple[float, float]] = {}
        self._erase_jobs: dict[str, str] = {}  # a space's or a document's id -> the job
        self._names_at: float | None = None
        self._putting = asyncio.Lock()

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

        # Organisations before the workspaces in them: pacod-id refuses the other order.
        waiting = await self._db.run(_not_in_step)
        for space in waiting:
            await self._try(f"put {space.id}", partial(self.put, space))
        unread = await self._db.run(_unsettled)
        for doc, project in unread:
            step = self._read if doc.status == "reading" else self._erase
            await self._try(f"{doc.status} {doc.id}", partial(step, doc, project))
        doomed = await self._db.run(_erasing_spaces)
        for space in doomed:
            await self._try(f"erase {space.id}", partial(self._erase_space, space))
        deleted = await self._db.run(lambda s: [d.sub for d in s.scalars(select(Deletion))])
        for sub in deleted:
            await self._try(f"delete {sub}", partial(self._erase_person, sub))
        return bool(waiting or unread or doomed)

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

    # ---- documents -------------------------------------------------------------------------

    async def _read(self, doc: Document, project: str) -> None:
        """Follow the job that reads a document."""
        job = await self._pipeline.job(doc.job_id)
        status, error, title = "failed", "", ""
        if job is None:
            error = INTERRUPTED
        elif job["status"] in ("pending", "running"):
            return
        elif job["status"] == "error":
            error = str(job.get("error") or "It could not be read.")
            if error == "interrupted by restart":
                error = INTERRUPTED
        else:
            stored = await self._pipeline.document(project, doc.doc_id)
            manifest = (stored or {}).get("manifest") or {}
            title = str(manifest.get("title") or "")
            if manifest.get("status") not in (None, "", "ok"):
                status = "held"
            elif int((job.get("result") or {}).get("chunks") or 0) > 0:
                status = "ok"
            else:
                error = "No text was found in it."

        def _save(s: Session) -> None:
            current = s.get(Document, doc.id)
            if current is None or current.job_id != doc.job_id or current.status != "reading":
                return  # replaced or erased meanwhile
            current.status, current.error = status, error[:ERROR_MAX]
            current.title = title or current.title

        await self._db.run(_save)
        if job is not None:
            await self._pipeline.forget_job(doc.job_id)

    async def _erase(self, doc: Document, project: str) -> None:
        if not await self._erased(doc.id, lambda: self._erase_document(doc, project)):
            return

        def _gone(s: Session) -> None:
            current = s.get(Document, doc.id)
            if current is not None:
                s.delete(current)

        await self._db.run(_gone)

    async def _erase_document(self, doc: Document, project: str) -> str | None:
        # Blank when kb-api was stopped before it heard that the pipeline took it.
        doc_id = doc.doc_id or await self._pipeline.find(project, doc.id)
        return await self._pipeline.erase_document(project, doc_id) if doc_id else None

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
            s.execute(update(Space).where(Space.created_by == sub).values(created_by=DELETED))
            s.execute(update(Document).where(Document.added_by == sub).values(added_by=DELETED))
            s.execute(update(Audit).where(Audit.actor == sub).values(actor=DELETED))

        await self._db.run(_forget)
        await self._identity.client.deletion_done(sub)

        def _told(s: Session) -> None:
            row = s.get(Deletion, sub)
            if row is not None:
                s.delete(row)

        await self._db.run(_told)
        logger.info("Erased a deleted account and confirmed it to pacod-id")


# ---- what is unfinished --------------------------------------------------------------------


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
