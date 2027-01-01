"""kb-api's HTTP interface (docs/levels.md). Every route under /v1 acts for a signed-in person."""

from __future__ import annotations

import asyncio
import hmac
import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, FastAPI, File, Form, Header, Query, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pacod_id.client import ApiError
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import kblog
from kb_api import (
    activity,
    documents,
    downloads,
    entries,
    explore_routes,
    export_routes,
    extracting,
    import_routes,
    leavers,
    mcp,
    member_routes,
    publication_routes,
    publications,
    sharing,
    sharing_routes,
    shown,
    spaces,
    suggestions,
    types,
    vector_collections,
)
from kb_api import announcing as announcing_module
from kb_api.access import TOOLS, Operator, Role
from kb_api.announcing import Announcer
from kb_api.asking import Asking, Asks, Kb, SignedIn
from kb_api.db import Database, Document, Entry, Space
from kb_api.errors import Refused, not_allowed, not_found, unavailable
from kb_api.fields import definition
from kb_api.identity import Caller, Identity
from kb_api.pipeline_client import Pipeline, PipelineRefused, ReadingOptions, Run
from kb_api.registry import Organisation, refusal
from kb_api.repeating import Repeating
from kb_api.settings import Settings
from kb_api.watching import ROUND_SECS, Watcher
from kb_api.worker import Worker

kblog.setup("kb-api")
logger = logging.getLogger(__name__)

# The pipeline takes this many projects in one search.
SEARCH_MAX = 100


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Settings.from_env()
    app.state.kb = None
    if settings is None:
        yield
        return
    # Tests stand in for pacod-id, the gateway and the pipeline through these.
    db = Database(settings.database)
    await asyncio.to_thread(db.migrate)
    folder = await asyncio.to_thread(types.read_folder, settings.types_dir)
    await db.run(lambda s: types.sync_folder(s, folder))
    logger.info("%d types of entries in the folder", len(folder.types))
    if settings.types_written and settings.types_dir is not None:
        if os.access(settings.types_dir, os.W_OK):
            logger.info("kb-api writes the types changed on screen into the folder")
        else:
            logger.error(
                "kb-api is to write the types changed on screen into the folder (KB_TYPES_MODE=rw),"
                " but cannot write in %s: the screen keeps them instead", settings.types_dir,
            )  # fmt: skip
    identity = Identity(
        settings,
        transport=getattr(app.state, "id_transport", None),
        gateway_transport=getattr(app.state, "gateway_transport", None),
    )
    pipeline = Pipeline(
        settings.pipeline_url,
        settings.pipeline_secret,
        transport=getattr(app.state, "pipeline_transport", None),
    )
    worker = Worker(db, identity, pipeline)
    watcher = Watcher(db, pipeline)
    pages = Repeating("Looking at web pages", ROUND_SECS, watcher.round)
    announcer = Announcer(
        db, settings.broker, transport=getattr(app.state, "broker_transport", None)
    )
    announcing = Repeating("Announcing", announcing_module.ROUND_SECS, announcer.round)
    app.state.kb = Kb(db, identity, pipeline, worker, settings, announcer, announcing)
    worker.start()
    identity.start()
    pages.start()
    announcing.start()
    try:
        yield
    finally:
        await announcing.stop()
        await announcer.stop()
        await pages.stop()
        await worker.stop()
        await identity.stop()
        await pipeline.aclose()
        db.close()


app = FastAPI(title="kb-api", version="0.6.0", lifespan=_lifespan)
router = APIRouter(prefix="/v1")


# ---- errors ----------------------------------------------------------------------------------


def _answer(
    status: int, code: str, message: str, fields: dict[str, str] | None = None
) -> JSONResponse:
    error: dict[str, Any] = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return JSONResponse({"error": error}, status_code=status)


@app.exception_handler(Refused)
async def _refused(_request: Request, exc: Refused) -> JSONResponse:
    return _answer(exc.status, exc.code, exc.message, exc.fields)


@app.exception_handler(PipelineRefused)
async def _pipeline_refused(_request: Request, exc: PipelineRefused) -> JSONResponse:
    if exc.status == 413:
        return _answer(413, "too_large", "The file is too large.")
    if exc.status == 422:
        return _answer(422, "not_accepted", "The document store does not accept this.")
    logger.error("Unexpected: %s", exc)
    return _answer(502, "pipeline", "The document store refused this.")


@app.exception_handler(IntegrityError)
async def _conflict(_request: Request, exc: IntegrityError) -> JSONResponse:
    logger.info("Two changes at once: %s", exc.orig)
    return _answer(409, "busy", "Someone changed this at the same time. Try again.")


# ---- who is asking ------------------------------------------------------------------------------


class Health(BaseModel):
    status: Literal["ok"]
    ready: bool
    identity: Literal["off", "fresh", "stale"]


@app.get("/health")
async def health(request: Request) -> Health:
    """Always 200. ``identity``: ``off`` (kb-api is not set up), ``fresh`` (it can decide who may
    do what) or ``stale`` (its copy of pacod-id's decisions is too old: it refuses everyone)."""
    kb: Kb | None = request.app.state.kb
    if kb is None:
        return Health(status="ok", ready=False, identity="off")
    return Health(status="ok", ready=True, identity="fresh" if kb.identity.fresh else "stale")


class SessionInfo(BaseModel):
    """The UI draws itself from this (ui/src/hooks.server.ts asks for it on every request)."""

    sub: str
    name: str
    email: str
    role: Role | None
    permissions: list[str]
    levels: bool


@router.get("/session")
async def session(ask: SignedIn) -> SessionInfo:
    """Who is signed in, and what kb lets them do: what a screen needs to draw itself.

    ``role``: ``admin``, ``editor``, ``viewer`` (kb's shared projects) or null; ``levels``:
    whether some organisation or workspace is open to them. Neither: kb is not for them. 401
    when their sign-in has ended or their account is disabled, 503 while who may do what is not
    known."""
    access = ask.access
    return SessionInfo(
        sub=ask.caller.sub,
        name=ask.caller.name,
        email=ask.caller.email,
        role=access.role,
        permissions=access.permissions,
        levels=access.levels,
    )


# ---- spaces -------------------------------------------------------------------------------------


@router.get("/spaces")
async def list_spaces(ask: Asks) -> dict[str, Any]:
    """Everything the person sees, organisation by organisation, and what they may do."""
    access = ask.access

    def _tree(s: Session) -> list[dict[str, Any]]:
        spaces.make_own_spaces(s, access)
        everything = spaces.readable(s, access)
        counts, waiting = spaces.counts(s), sharing.waiting(s, access)

        def _counted(space: Space) -> dict[str, Any]:
            return {
                **shown.space(access, space),
                **shown.count(access, space, counts),
                # Proposals this person decides on.
                "waiting": waiting.get(space.id, 0),
            }

        out = []
        for organisation in spaces.organisations(s):
            oid = organisation.organisation_id
            if not (access.member_of(oid) or access.id_admin):
                continue
            inside = [x for x in everything if x.organisation_id == oid]
            workspaces = sorted(
                (x for x in inside if x.kind == "workspace"), key=lambda x: x.name.casefold()
            )
            own = next((x for x in inside if x.kind == "private"), None)
            out.append(
                {
                    **_counted(organisation),
                    "workspaces": [_counted(w) for w in workspaces],
                    "private": None if own is None else _counted(own),
                    # People who left something behind that this person may recover.
                    "leavers": len(leavers.left_in(s, access, organisation)),
                }
            )
        return out

    def _shared(s: Session) -> list[dict[str, Any]]:
        counts = spaces.counts(s)
        return [
            {**shown.space(access, x), **shown.count(access, x, counts), "project": x.project}
            for x in spaces.shared(s, access)
        ]

    return {
        "organisations": await ask.kb.db.run(_tree),
        "id_admin": access.id_admin,
        "shared": access.reads_shared,
        # kb's shared projects, as spaces, for those who read them; kb's editors add to them.
        "shared_spaces": await ask.kb.db.run(_shared),
    }


@router.get("/spaces/{space_id}")
async def get_space(space_id: str, ask: Asks) -> dict[str, Any]:
    def _one(s: Session) -> dict[str, Any]:
        space = spaces.visible(s, ask.access, space_id)
        counts = spaces.counts(s, space.id)
        return {**shown.space(ask.access, space), **shown.count(ask.access, space, counts)}

    return await ask.kb.db.run(_one)


class Naming(BaseModel):
    name: str = Field(max_length=200)


class NewOrganisation(BaseModel):
    """Either one pacod-id already has (``id``), or a new one (``name``, ``slug``)."""

    id: str | None = Field(default=None, max_length=100)
    name: str = Field(default="", max_length=200)
    slug: str = Field(default="", max_length=100)


async def _at_pacod_id(ask: Asking) -> list[Organisation]:
    try:
        return await ask.kb.worker.registry.organisations()
    except ApiError as exc:
        raise unavailable("pacod-id") from exc


async def _put(ask: Asking, space: Space) -> Refused | None:
    """Tell pacod-id now; when it cannot be reached, kb_api/worker.py does it later.
    Its lasting refusal, if it has one."""
    try:
        await ask.kb.worker.put(space)
    except ApiError as exc:
        ask.kb.worker.wake()
        logger.warning("pacod-id does not know %s yet: %s", space.id, exc)
        return refusal(exc)
    return None


async def _shown(ask: Asking, space_id: str) -> dict[str, Any]:
    def _read(s: Session) -> dict[str, Any]:
        space = s.get(Space, space_id)
        if space is None:
            raise not_found()
        return shown.space(ask.access, space)

    return await ask.kb.db.run(_read)


@router.get("/organisations")
async def list_available(ask: Asks) -> dict[str, Any]:
    """pacod-id's organisations the knowledge base does not have yet."""
    if not ask.access.id_admin:
        raise not_allowed()
    known = await _at_pacod_id(ask)
    have = await ask.kb.db.run(lambda s: {x.organisation_id for x in spaces.organisations(s)})
    available = [o for o in known if o.usable and o.id not in have]
    return {"organisations": [{"id": o.id, "name": o.name, "slug": o.slug} for o in available]}


@router.post("/organisations", status_code=201)
async def add_organisation(body: NewOrganisation, ask: Asks) -> dict[str, Any]:
    if not ask.access.id_admin:
        raise not_allowed()
    if body.id is not None:
        found = [o for o in await _at_pacod_id(ask) if o.id == body.id and o.usable]
        if not found:
            raise not_found()
        oid, name, slug = found[0].id, found[0].name, found[0].slug
    else:
        oid, name = spaces.new_id("org"), spaces.clean_name(body.name)
        slug = spaces.clean_slug(body.slug)
    space = await ask.kb.db.run(
        lambda s: spaces.add_organisation(
            s, ask.access, organisation_id=oid, name=name, slug=slug
        )
    )
    refused = await _put(ask, space)
    if refused is not None:
        await ask.kb.db.run(lambda s: s.delete(s.get_one(Space, space.id)))
        raise refused
    return await _shown(ask, space.id)


@router.post("/spaces/{space_id}/workspaces", status_code=201)
async def add_workspace(space_id: str, body: Naming, ask: Asks) -> dict[str, Any]:
    space = await ask.kb.db.run(
        lambda s: spaces.add_workspace(s, ask.access, space_id, body.name)
    )
    await _put(ask, space)
    return await _shown(ask, space.id)


@router.patch("/spaces/{space_id}")
async def rename_space(space_id: str, body: Naming, ask: Asks) -> dict[str, Any]:
    space = await ask.kb.db.run(lambda s: spaces.rename(s, ask.access, space_id, body.name))
    await _put(ask, space)
    return await _shown(ask, space.id)


class Policy(BaseModel):
    """What a space's curators set of its policy (kb_api/spaces.py); None: as it is."""

    model_config = ConfigDict(extra="forbid")

    keep_history: bool | None = None  # a replaced document's earlier versions kept
    advanced: bool | None = None  # its documents may be read for entries


@router.patch("/spaces/{space_id}/policy")
async def set_policy(space_id: str, body: Policy, ask: Asks) -> dict[str, Any]:
    """Change the space's policy: its curators', a shared space's kb's administrators'."""
    changes = body.model_dump(exclude_none=True)
    space = await ask.kb.db.run(lambda s: spaces.set_policy(s, ask.access, space_id, changes))
    return await _shown(ask, space.id)


@router.delete("/spaces/{space_id}", status_code=202)
async def remove_space(space_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: spaces.remove(s, ask.access, space_id))
    ask.kb.worker.wake()
    return {"removed": space_id}


# ---- documents ----------------------------------------------------------------------------------


@router.get("/spaces/{space_id}/documents")
async def list_documents(space_id: str, ask: Asks) -> dict[str, Any]:
    def _list(s: Session) -> list[dict[str, Any]]:
        space = spaces.visible(s, ask.access, space_id)
        docs = documents.list_of(s, space)
        names = shown.names(s, docs)
        read = extracting.latest(s, [d.id for d in docs])
        listed = [shown.document(d, names, read.get(d.id)) for d in docs]
        for row, doc in zip(listed, docs, strict=True):
            row["may_read_again"] = documents.may_read_again(ask.access, space, doc)
            row["may_erase"] = documents.may_erase(ask.access, space, doc)
        if space.kind == "shared":
            # The pipeline's id of each, which kb-ui's pages of the shared projects name them by.
            for row, doc in zip(listed, docs, strict=True):
                row["doc_id"] = doc.doc_id
        return listed

    return {"documents": await ask.kb.db.run(_list)}


@router.get("/documents")
async def every_document(ask: Asks) -> dict[str, Any]:
    """Every space's documents, newest first, for kb's administrators (kb-ui's Documents):
    other people's private spaces' too, by name only. *may_read*: whether the administrator
    may open the document, as anyone else may."""
    access = ask.access
    if not access.kb_admin:
        raise not_allowed()

    def _list(s: Session) -> list[dict[str, Any]]:
        rows = documents.every(s)
        docs = [doc for doc, _ in rows]
        names = shown.names(s, docs)
        owners = shown.people(s, {x.owner for _, x in rows if x.owner})
        organisations = {o.organisation_id: o.name for o in spaces.organisations(s)}
        read = extracting.latest(s, [d.id for d in docs])
        may_read: dict[str, bool] = {}
        out = []
        for doc, space in rows:
            if space.id not in may_read:
                may_read[space.id] = access.may("read", space)
            told = shown.document(doc, names, read.get(doc.id))
            if not may_read[space.id]:
                # Its name and how it stands, nothing of what it holds: the title the pipeline
                # read is the file's own heading.
                told.update(title=doc.name, path="", error="", read_for_entries=None)
            told["where"] = shown.where(access, space, organisations, owners)
            told["may_read"] = may_read[space.id]
            told["may_erase"] = documents.may_erase(access, space, doc)
            out.append(told)
        return out

    return {"documents": await ask.kb.db.run(_list)}


class _Send:
    """Hands a document to the pipeline, keeping the database in step with what it answers."""

    def __init__(self, ask: Asking, sending: documents.Sending) -> None:
        self.ask, self.sending = ask, sending

    async def __aenter__(self) -> documents.Sending:
        sending, kb = self.sending, self.ask.kb
        if not sending.project_made:
            try:
                await kb.pipeline.make_project(sending.project, sending.collection)
                await kb.db.run(lambda s: documents.project_made(s, sending.space_id))
            except BaseException:
                await self._undo()
                raise
        return sending

    async def __aexit__(self, kind: type[BaseException] | None, *_: object) -> None:
        if kind is None:
            return
        if issubclass(kind, PipelineRefused):
            await self._undo()
        else:
            await self.ask.kb.db.run(lambda s: documents.lost(s, self.sending))
            await self._forget_kept()

    async def _forget_kept(self) -> None:
        """The job a failed document it replaces kept, and its copy of the old file."""
        if self.sending.kept_job:
            await self.ask.kb.pipeline.forget_job(self.sending.kept_job)

    async def _undo(self) -> None:
        await self.ask.kb.db.run(lambda s: documents.refused(s, self.sending))

    async def taken(self, job_id: str, doc_id: str) -> dict[str, Any]:
        ask = self.ask

        def _accept(s: Session) -> dict[str, Any]:
            doc = documents.accepted(s, self.sending, job_id, doc_id, ask.caller.sub)
            return shown.document(doc, shown.names(s, [doc]))

        told = await ask.kb.db.run(_accept)
        ask.kb.worker.wake()
        await self._forget_kept()
        # *again*: it had failed, and is read again in its place.
        return {**told, "again": self.sending.again}


Tri = Literal["auto", "true", "false"]


class Reading(BaseModel):
    """How a document is read: the options every space offers, in Basic and Advanced mode alike
    (docs/levels.md, Adding documents). None: not given, the pipeline's own default."""

    doc_type: str | None = Field(default=None, pattern=r"^[a-z][a-z0-9_]{0,39}$")
    llm_convert: Tri | None = None
    validate_language: Tri | None = None
    trusted: bool | None = None  # the security scan skipped: known-safe content only
    json_convert: bool | None = None
    vectors: bool | None = None  # False: keyword search alone, nothing in the vector store

    def options(self, sending: documents.Sending, *, may_trust: bool) -> ReadingOptions | None:
        """For the pipeline (None: nothing beyond its defaults). In Advanced mode a document is
        converted by AI: its reading needs an AI provider anyway. Skipping the security scan,
        which keeps text meant to mislead an AI from agents, is for kb's editors and
        administrators alone (*may_trust*), as it was in the shared projects."""
        if self.trusted and not may_trust:
            raise Refused(403, "not_allowed", "Only kb's editors may skip the security scan.")
        if sending.advanced and self.llm_convert == "false":
            raise Refused(422, "ai_needed", "In Advanced mode a document is converted by AI.")
        tri = {"auto": None, "true": True, "false": False}
        found = ReadingOptions(
            doc_type=self.doc_type,
            llm_convert=True if sending.advanced else tri[self.llm_convert or "auto"],
            validate_language=tri[self.validate_language or "auto"],
            trusted=bool(self.trusted),
            json_convert=self.json_convert,
            vectors=self.vectors is not False,
            keep_history=sending.keep_history,
            supersedes=sending.supersedes,
        )
        return found if found.fields() else None


def _no_ai(sending: documents.Sending, options: ReadingOptions | None) -> bool:
    """Whether nothing of it may go to an AI provider: what is private goes to none unless its
    owner asks for it, by having it read in Advanced mode or converted by AI."""
    asked = sending.advanced or (options is not None and options.llm_convert is True)
    return sending.private and not asked


def _begun(
    s: Session, ask: Asking, reading: Reading, sending: documents.Sending
) -> tuple[documents.Sending, ReadingOptions | None]:
    """Refused in the same transaction as *sending* began, so nothing of it stays."""
    return sending, reading.options(sending, may_trust=ask.access.role in ("admin", "editor"))


@router.post("/spaces/{space_id}/documents", status_code=202)
async def add_file(
    space_id: str,
    ask: Asks,
    file: Annotated[UploadFile, File()],
    replace: Annotated[bool, Form()] = False,
    mode: Annotated[extracting.Mode, Form()] = "basic",
    path: Annotated[str, Form(max_length=2000)] = "",
    replaces: Annotated[str, Form(max_length=64)] = "",
    doc_type: Annotated[str | None, Form()] = None,
    llm_convert: Annotated[Tri | None, Form()] = None,
    validate_language: Annotated[Tri | None, Form()] = None,
    trusted: Annotated[bool | None, Form()] = None,
    json_convert: Annotated[bool | None, Form()] = None,
    vectors: Annotated[bool | None, Form()] = None,
) -> dict[str, Any]:
    """*mode* ``advanced``: once read, the file is read for entries too (kb_api/extracting.py).
    *path*: the folders it came from, as a picked folder's path of it. *replaces*: a file of
    the space, by its id, that this one replaces (a new version of it), whatever their names.
    The rest: how it is read (:class:`Reading`)."""
    try:
        reading = Reading(
            doc_type=doc_type, llm_convert=llm_convert, validate_language=validate_language,
            trusted=trusted, json_convert=json_convert, vectors=vectors,
        )  # fmt: skip
    except ValidationError as exc:
        known = "These options are not ones the knowledge base has."
        raise Refused(422, "bad_options", known) from exc
    name = documents.file_name(file.filename)
    folders = documents.folder_path(path, name)
    sending, options = await ask.kb.db.run(
        lambda s: _begun(
            s,
            ask,
            reading,
            documents.begin(
                s, ask.access, space_id, name,
                web=False, replace=replace, path=folders, mode=mode, replaces=replaces,
                vectors=reading.vectors is not False,
            ),  # fmt: skip
        )
    )
    return await _send_file(ask, sending, name, file, options)


async def _send_file(
    ask: Asking,
    sending: documents.Sending,
    name: str,
    file: UploadFile,
    options: ReadingOptions | None = None,
) -> dict[str, Any]:
    send = _Send(ask, sending)
    async with send:
        job_id, doc_id = await ask.kb.pipeline.send_file(
            sending.project,
            sending.id,
            name,
            file.file,
            no_ai=_no_ai(sending, options),
            actor=ask.caller.sub,
            reading=options,
        )
    return await send.taken(job_id, doc_id)


class NewPage(Reading):
    url: str = Field(max_length=documents.URL_MAX)
    replace: bool = False
    # advanced: once read, the page is read for entries too, as a file is.
    mode: extracting.Mode = "basic"


@router.post("/spaces/{space_id}/pages", status_code=202)
async def add_page(space_id: str, body: NewPage, ask: Asks) -> dict[str, Any]:
    url = documents.page_address(body.url)
    sending, options = await ask.kb.db.run(
        lambda s: _begun(
            s,
            ask,
            body,
            documents.begin(
                s, ask.access, space_id, url,
                web=True, replace=body.replace, mode=body.mode,
                vectors=body.vectors is not False,
            ),  # fmt: skip
        )
    )
    send = _Send(ask, sending)
    async with send:
        job_id, doc_id = await ask.kb.pipeline.send_url(
            sending.project,
            sending.id,
            url,
            no_ai=_no_ai(sending, options),
            actor=ask.caller.sub,
            reading=options,
        )
    return await send.taken(job_id, doc_id)


async def _found(ask: Asking, document_id: str) -> tuple[Document, Space]:
    return await ask.kb.db.run(lambda s: documents.find(s, ask.access, document_id))


@router.get("/documents/{document_id}")
async def get_document(document_id: str, ask: Asks) -> dict[str, Any]:
    """A document with its text (blank while it has none)."""
    doc, space = await _found(ask, document_id)

    def _read(s: Session) -> dict[str, Any]:
        may_write = ask.access.may_add_documents(space)
        loose = doc.entry_id is None and doc.status != "erasing"
        shares = ask.access.may("write", space) and loose
        read = extracting.latest(s, [doc.id]).get(doc.id)
        # A kb admin's test of the reading agent's dev version (the Agent editor).
        tested = extracting.test_of(s, doc.id) if ask.access.kb_admin else None
        return {
            **shown.document(doc, shown.names(s, [doc])),
            "may_read_again": documents.may_read_again(ask.access, space, doc),
            "extraction": shown.extraction(s, ask, read),
            "test_reading": shown.extraction(s, ask, tested),
            "may_write": may_write,
            # Its space's policy says whether its documents are read for entries.
            "may_read_for_entries": may_write and space.advanced,
            # Where it can be proposed, and how that stands.
            "sharing": sharing.state(s, ask.access, doc) if shares else [],
            "may_publish": ask.access.may("curate", space),
            "publications": publications.about(s, space, doc.id) if loose else [],
        }

    told = await ask.kb.db.run(_read)
    stored = (
        await ask.kb.pipeline.document(space.project, doc.doc_id)
        if doc.doc_id and doc.status != "erasing"
        else None
    )
    return {**told, "text": str((stored or {}).get("body") or "")}


async def _again(ask: Asking, document_id: str) -> bool:
    """Read a failed document again: False when the pipeline no longer keeps its file."""
    again = await ask.kb.db.run(lambda s: documents.begin_again(s, ask.access, document_id))
    try:
        job_id = await ask.kb.pipeline.restart_job(again.job_id)
    except BaseException as exc:
        await ask.kb.db.run(lambda s: documents.not_again(s, again))
        if isinstance(exc, PipelineRefused) and exc.status == 409:
            # Its space's collection is being moved (pipeline/api_routes/projects.py).
            raise Refused(
                409, "busy", "The document store is busy. Try again in a moment."
            ) from exc
        raise
    if job_id is None:
        await ask.kb.db.run(lambda s: documents.not_kept(s, again))
        return False
    await ask.kb.db.run(lambda s: documents.read_again(s, again, job_id, ask.caller.sub))
    ask.kb.worker.wake()
    # The new job has its own copy of the file.
    await ask.kb.pipeline.forget_job(again.job_id)
    return True


@router.post("/documents/{document_id}/again", status_code=202)
async def read_document_again(document_id: str, ask: Asks) -> dict[str, Any]:
    """A document that failed, read again from the copy of its file the pipeline kept (it
    keeps one when a restart cut the reading short): 410 ``not_kept`` when it has none."""
    if not await _again(ask, document_id):
        raise Refused(410, "not_kept", documents.NOT_KEPT)
    return {"read_again": True}


AGAIN_MAX = 200


@router.post("/spaces/{space_id}/documents/again", status_code=202)
async def read_failed_again(space_id: str, ask: Asks) -> dict[str, int]:
    """The space's failed documents read again, up to :data:`AGAIN_MAX` at a time: how many
    are; how many had their file no longer kept (each now says to add it again); how many are
    *left*, to be asked for again (the pipeline refused them just now, or there were more)."""
    ids = await ask.kb.db.run(lambda s: documents.failed_ones(s, ask.access, space_id))
    counts = {"read_again": 0, "not_kept": 0, "left": max(0, len(ids) - AGAIN_MAX)}
    for at, document_id in enumerate(ids[:AGAIN_MAX]):
        try:
            done = await _again(ask, document_id)
        except (PipelineRefused, Refused) as exc:
            if isinstance(exc, Refused) and exc.status < 500 and exc.code != "busy":
                counts["left"] += 1  # changed meanwhile, or no longer read for entries here
                continue
            # The pipeline is busy or out of reach: the others would fare the same.
            counts["left"] += min(len(ids), AGAIN_MAX) - at
            break
        counts["read_again" if done else "not_kept"] += 1
    return counts


@router.get("/documents/{document_id}/suggestions")
async def document_suggestions(document_id: str, ask: Asks) -> dict[str, Any]:
    """What its reading left to a person, of what they may see."""
    told = await ask.kb.db.run(lambda s: suggestions.of_document(s, ask.access, document_id))
    return {"suggestions": told}


@router.post("/suggestions/{suggestion_id}/{decision}")
async def decide_suggestion(
    suggestion_id: str, decision: Literal["accept", "decline"], ask: Asks
) -> dict[str, Any]:
    decide = suggestions.accept if decision == "accept" else suggestions.decline
    told = await ask.kb.db.run(lambda s: decide(s, ask.access, suggestion_id))
    ask.kb.worker.wake()  # what was made or changed is to be indexed
    return told


@router.get("/documents/{document_id}/{kind}")
async def download_document(document_id: str, kind: str, ask: Asks) -> StreamingResponse:
    """``original`` (as it was added) or ``markdown`` (as it was read)."""
    return await downloads.download(ask.kb.pipeline, *await _found(ask, document_id), kind)


class Extract(BaseModel):
    # A kb admin's test of the reading agent's dev version: it saves nothing, and leaves the
    # document's own reading, and its mode, as they are.
    test: bool = False


@router.post("/documents/{document_id}/extract", status_code=202)
async def extract_document(
    document_id: str, ask: Asks, given: Extract | None = None
) -> dict[str, Any]:
    """Read a document for entries (again): in Advanced mode from now on."""
    test = given is not None and given.test

    def _begin(s: Session) -> dict[str, Any]:
        doc, space = documents.find(s, ask.access, document_id)
        # A test's trial saves need what a reading's saves do.
        if not ask.access.may("write", space) or (test and not ask.access.kb_admin):
            raise not_allowed()
        if not space.advanced:
            raise Refused(422, "not_here", "Documents here are not read for entries.")
        if doc.entry_id is not None:
            raise Refused(422, "of_an_entry", "The files of an entry are not read for entries.")
        if doc.status != "ok":
            documents.must_be_settled(doc)
            raise Refused(409, "not_read", "Only a document that was read can be read for entries.")
        if not test:
            doc.mode = "advanced"
            read = extracting.begin(s, doc, ask.access.sub)
            s.flush()
            return {**shown.document(doc, shown.names(s, [doc]), read)}
        if space.kind == "private" and doc.mode != "advanced":
            # Its owner chose that it go to no AI provider.
            raise Refused(
                422,
                "private_basic",
                "A file of a private space added in Basic mode goes to no AI provider.",
            )
        tested = extracting.begin(s, doc, ask.access.sub, test=True)
        s.flush()
        told = shown.document(doc, shown.names(s, [doc]))
        return {**told, "test_reading": shown.extraction(s, ask, tested)}

    told = await ask.kb.db.run(_begin)
    ask.kb.worker.wake()
    return told


@router.delete("/documents/{document_id}", status_code=202)
async def erase_document(document_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: documents.erase(s, ask.access, document_id))
    ask.kb.worker.wake()
    return {"erased": document_id}


class ErasingDocuments(BaseModel):
    documents: list[Annotated[str, Field(max_length=100)]] = Field(
        min_length=1, max_length=documents.ERASE_MAX
    )


@router.post("/spaces/{space_id}/documents/erase", status_code=202)
async def erase_documents(space_id: str, body: ErasingDocuments, ask: Asks) -> dict[str, Any]:
    """Several documents of the space erased at once; those that could not be, and why."""
    told = await ask.kb.db.run(
        lambda s: documents.erase_many(s, ask.access, space_id, body.documents)
    )
    ask.kb.worker.wake()
    return told


# ---- the operator's tools --------------------------------------------------------------------
# The pipeline's CLI, dropzone and URL watches add to the shared projects through these routes
# (docs/levels.md, The operator's tools), with kb-api's operator key (X-KB-Operator-Key:
# KB_OPERATOR_SECRET) and the tool's name (X-KB-Tool): in the shared spaces only, as a kb
# administrator may (kb_api/access.py, Operator), read in Basic mode. Each route is a person's
# route of the same name, for the tool.


async def _operating(
    request: Request,
    x_kb_operator_key: Annotated[str | None, Header()] = None,
    x_kb_tool: Annotated[str | None, Header()] = None,
) -> Asking:
    kb: Kb | None = request.app.state.kb
    if kb is None:
        raise unavailable("The knowledge base")
    secret = kb.settings.operator_secret
    if not secret:
        raise Refused(403, "no_operator", "kb-api has no operator key (KB_OPERATOR_SECRET).")
    if not hmac.compare_digest((x_kb_operator_key or "").encode(), secret.encode()):
        raise Refused(403, "not_operator", "This is not the operator's key.")
    tool = x_kb_tool or ""
    if tool not in TOOLS:
        raise Refused(400, "bad_tool", f"X-KB-Tool names the tool: {', '.join(TOOLS)}.")
    access = Operator(tool)
    return Asking(Caller(sub=access.sub, name=TOOLS[tool], email=""), access, kb)


Operates = Annotated[Asking, Depends(_operating)]


@router.get("/operator/spaces")
async def operator_spaces(ask: Operates) -> dict[str, Any]:
    """The shared spaces, one for each shared project, with their policies."""

    def _list(s: Session) -> list[dict[str, Any]]:
        rows = s.scalars(
            select(Space)
            .where(Space.kind == "shared", Space.status == "active")
            .order_by(Space.name)
        )
        return [
            {"id": x.id, "name": x.name, "project": x.project, **spaces.policy(x)}
            for x in rows
        ]

    return {"spaces": await ask.kb.db.run(_list)}


@router.get("/operator/spaces/{space_id}/documents")
async def operator_documents(space_id: str, ask: Operates) -> dict[str, Any]:
    return await list_documents(space_id, ask)


@router.post("/operator/spaces/{space_id}/documents", status_code=202)
async def operator_add_file(
    space_id: str,
    ask: Operates,
    file: Annotated[UploadFile, File()],
    replace: Annotated[bool, Form()] = False,
    path: Annotated[str, Form(max_length=2000)] = "",
    replaces: Annotated[str, Form(max_length=64)] = "",
    doc_type: Annotated[str | None, Form()] = None,
    llm_convert: Annotated[Tri | None, Form()] = None,
    validate_language: Annotated[Tri | None, Form()] = None,
    trusted: Annotated[bool | None, Form()] = None,
    json_convert: Annotated[bool | None, Form()] = None,
    vectors: Annotated[bool | None, Form()] = None,
) -> dict[str, Any]:
    """*replace*: a file of the same name and folders here is replaced (a new version)."""
    return await add_file(
        space_id, ask, file, replace=replace, mode="basic", path=path, replaces=replaces,
        doc_type=doc_type, llm_convert=llm_convert, validate_language=validate_language,
        trusted=trusted, json_convert=json_convert, vectors=vectors,
    )  # fmt: skip


@router.post("/operator/spaces/{space_id}/pages", status_code=202)
async def operator_add_page(space_id: str, body: NewPage, ask: Operates) -> dict[str, Any]:
    """*replace*: the page, here already, is read again (a new version, if it changed)."""
    return await add_page(space_id, body, ask)


@router.get("/operator/documents/{document_id}")
async def operator_document(document_id: str, ask: Operates) -> dict[str, Any]:
    """Where it is: kb-api's status, and the pipeline's id of the version it holds."""

    def _one(s: Session) -> dict[str, Any]:
        doc, _space = documents.find(s, ask.access, document_id)
        return {**shown.document(doc, shown.names(s, [doc])), "doc_id": doc.doc_id}

    return await ask.kb.db.run(_one)


@router.delete("/operator/documents/{document_id}", status_code=202)
async def operator_erase(document_id: str, ask: Operates) -> dict[str, Any]:
    return await erase_document(document_id, ask)


# ---- types of entries ----------------------------------------------------------------------------


@router.get("/spaces/{space_id}/types")
async def list_types(space_id: str, ask: Asks) -> dict[str, Any]:
    """The types entries here have or can have, and how many there are of each."""

    def _list(s: Session) -> list[dict[str, Any]]:
        space = spaces.visible(s, ask.access, space_id)
        counts = entries.counts(s, space)
        return [
            {**types.shown(row), "entries": counts.get(row.id, 0)}
            for row in types.available(s, space)
            if not row.retired or row.id in counts
        ]

    return {"types": await ask.kb.db.run(_list)}


@router.post("/spaces/{space_id}/types", status_code=201)
async def add_type(space_id: str, body: dict[str, Any], ask: Asks) -> dict[str, Any]:
    def _add(s: Session) -> dict[str, Any]:
        spaces.visible(s, ask.access, space_id, "define")
        return types.shown(types.add(s, ask.access, space_id, types.parse(body)))

    return await ask.kb.db.run(_add)


@router.get("/types")
async def list_installation_types(ask: Asks) -> dict[str, Any]:
    """The installation's types, for pacod-id's administrators: whether the screen decides each,
    but not how many entries any has (they see nothing in the spaces). kb's administrators read
    them too: the Agent editor tells its assistant their keys."""
    if not (ask.access.id_admin or ask.access.kb_admin):
        raise not_allowed()

    def _list(s: Session) -> list[dict[str, Any]]:
        return [
            {**types.shown(row), "on_screen": row.on_screen}
            for row in types.installation(s)
            if not row.retired
        ]

    return {"types": await ask.kb.db.run(_list), "writes_files": _writes_files(ask)}


@router.post("/types", status_code=201)
async def add_installation_type(body: dict[str, Any], ask: Asks) -> dict[str, Any]:
    if not ask.access.id_admin:
        raise not_allowed()

    def _add(s: Session) -> tuple[dict[str, Any], str]:
        row = types.add_to_installation(s, ask.access, types.parse(body))
        return {**types.shown(row), "on_screen": row.on_screen}, row.definition

    made, stored = await ask.kb.db.run(_add)
    return {**made, **await _to_folder(ask, made, stored, new=True)}


def _writes_files(ask: Asking) -> bool:
    return ask.kb.settings.types_written and ask.kb.settings.types_dir is not None


async def _to_folder(
    ask: Asking, row: dict[str, Any], stored: str | None, *, new: bool = False
) -> dict[str, Any]:
    """Once a change to one of the installation's types is kept, write it into the folder: its
    file anew (*stored*: its definition), or none (None: it was removed). The type then follows
    its file again. When the file cannot be written, the screen keeps the type, and the answer
    says why."""
    path = ask.kb.settings.types_dir
    if row["space"] is not None or path is None or not _writes_files(ask):
        return {}
    key = str(row["key"])
    try:
        if stored is None:
            name = await asyncio.to_thread(types.remove_file, path, key)
        else:
            made = definition(stored)
            name = await asyncio.to_thread(types.write_file, path, key, made, new=new)
    except (OSError, types.FolderTrouble) as exc:
        logger.error(
            "The file of the type %s was not written, so the screen keeps it: %s", key, exc,
            extra={"key": key},
        )  # fmt: skip
        return {"file_problem": str(exc)}
    await ask.kb.db.run(lambda s: types.follows_file(s, str(row["id"]), int(row["version"])))
    logger.info("kb-api wrote the type %s into the folder: %s", key, name or "no file")
    return {"file": name or "", "on_screen": False}


class TypeChange(BaseModel):
    version: int  # the one that was changed
    definition: dict[str, Any]


@router.put("/types/{type_id}")
async def change_type(type_id: str, body: TypeChange, ask: Asks) -> dict[str, Any]:
    def _change(s: Session) -> tuple[dict[str, Any], str]:
        row = types.change(s, ask.access, type_id, body.version, body.definition)
        whose = {"on_screen": row.on_screen} if row.space_id is None else {}
        return {**types.shown(row), **whose}, row.definition

    changed, stored = await ask.kb.db.run(_change)
    ask.kb.worker.wake()
    return {**changed, **await _to_folder(ask, changed, stored)}


@router.delete("/types/{type_id}")
async def remove_type(type_id: str, ask: Asks) -> dict[str, Any]:
    def _remove(s: Session) -> dict[str, Any]:
        row = types.remove(s, ask.access, type_id)
        return {"id": row.id, "key": row.key, "space": row.space_id, "version": row.version}

    removed = await ask.kb.db.run(_remove)
    told = await _to_folder(ask, removed, None)
    return {"removed": type_id, **{k: v for k, v in told.items() if k != "on_screen"}}


# ---- entries -------------------------------------------------------------------------------------


@router.get("/spaces/{space_id}/entries")
async def list_entries(
    space_id: str,
    ask: Asks,
    type: str = "",
    q: Annotated[str, Query(max_length=4000)] = "",
    where: Annotated[list[str] | None, Query(max_length=20)] = None,
    sort: str = "title",
    start: Annotated[int, Query(ge=0)] = 0,
    count: Annotated[int, Query(ge=1, le=entries.PAGE_MAX)] = 100,
    first: date | None = None,
    last: date | None = None,
) -> dict[str, Any]:
    """*where*: ``field:value`` each, for what the entries must hold. *first*, *last*: only what
    is on these days or between them."""
    parts = [x.partition(":") for x in where or []]
    listing = entries.Listing(
        type, q, tuple((key, value) for key, _, value in parts), sort, start, count,
        (first.isoformat(), last.isoformat()) if first and last else None,
    )  # fmt: skip

    def _list(s: Session) -> dict[str, Any]:
        space = spaces.visible(s, ask.access, space_id)
        page, total = entries.listed(s, ask.access, space, listing)
        return {"entries": entries.Reader(s, ask.access).many(page), "total": total}

    return await ask.kb.db.run(_list)


class NewEntry(BaseModel):
    type: str = Field(max_length=100)
    title: str = Field(max_length=2000)
    values: dict[str, Any] = {}


@router.post("/spaces/{space_id}/entries", status_code=201)
async def add_entry(space_id: str, body: NewEntry, ask: Asks) -> dict[str, Any]:
    filled = entries.Filled(body.title, body.values)

    def _add(s: Session) -> dict[str, Any]:
        entry = entries.add(s, ask.access, space_id, body.type, filled)
        return shown.entry(s, ask, entry)

    added = await ask.kb.db.run(_add)
    ask.kb.worker.wake()
    return added


@router.get("/entries")
async def find_entries(
    ask: Asks,
    q: Annotated[str, Query(max_length=4000)] = "",
    to: str = "",
    count: Annotated[int, Query(ge=1, le=50)] = 20,
) -> dict[str, Any]:
    """Entries a link may lead to: in every space the person may read. *to*: types' keys."""
    wanted = [x for x in to.split(",") if x]
    return {
        "entries": await ask.kb.db.run(
            lambda s: entries.choices(s, ask.access, q, wanted, count)
        )
    }


@router.get("/entries/{entry_id}")
async def get_entry(entry_id: str, ask: Asks) -> dict[str, Any]:
    return await ask.kb.db.run(
        lambda s: shown.entry(s, ask, entries.find(s, ask.access, entry_id)[0])
    )


class EntryChange(BaseModel):
    version: int  # the one that was changed
    title: str = Field(max_length=2000)
    values: dict[str, Any] = {}  # fields that are not named stay as they are


@router.put("/entries/{entry_id}")
async def change_entry(entry_id: str, body: EntryChange, ask: Asks) -> dict[str, Any]:
    filled = entries.Filled(body.title, body.values)

    def _change(s: Session) -> dict[str, Any]:
        entry = entries.change(s, ask.access, entry_id, body.version, filled)
        return shown.entry(s, ask, entry)

    changed = await ask.kb.db.run(_change)
    ask.kb.worker.wake()
    return changed


@router.delete("/entries/{entry_id}", status_code=202)
async def erase_entry(entry_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: entries.erase(s, ask.access, entry_id))
    ask.kb.worker.wake()
    return {"erased": entry_id}


class Erasing(BaseModel):
    entries: list[Annotated[str, Field(max_length=100)]] = Field(
        min_length=1, max_length=entries.PAGE_MAX
    )


@router.post("/spaces/{space_id}/entries/erase", status_code=202)
async def erase_entries(space_id: str, body: Erasing, ask: Asks) -> dict[str, Any]:
    """Several entries of the space erased at once; those that could not be, and why."""
    told = await ask.kb.db.run(
        lambda s: entries.erase_many(s, ask.access, space_id, body.entries)
    )
    ask.kb.worker.wake()
    return told


@router.get("/entries/{entry_id}/history")
async def entry_history(entry_id: str, ask: Asks) -> dict[str, Any]:
    return {
        "versions": await ask.kb.db.run(
            lambda s: entries.history(s, ask.access, *entries.find(s, ask.access, entry_id))
        )
    }


@router.post("/entries/{entry_id}/files", status_code=202)
async def add_entry_file(
    entry_id: str,
    ask: Asks,
    file: Annotated[UploadFile, File()],
    field: Annotated[str, Form()],
    replace: Annotated[bool, Form()] = False,
) -> dict[str, Any]:
    """*field*: which of the entry's fields for files it goes to."""
    name = documents.file_name(file.filename)

    def _begin(s: Session) -> tuple[documents.Sending, ReadingOptions | None]:
        entry, space = entries.file_field(s, ask.access, entry_id, field)
        sending = documents.begin(
            s, ask.access, space.id, name,
            web=False, replace=replace, entry_id=entry.id, field=field,
        )  # fmt: skip
        # Kept with its history where the space's policy keeps it; no options of its own.
        return _begun(s, ask, Reading(), sending)

    sending, options = await ask.kb.db.run(_begin)
    return await _send_file(ask, sending, name, file, options)


# ---- search --------------------------------------------------------------------------------------


class Search(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    # Where to look: these spaces; by default every one the person may read.
    spaces: list[str] | None = Field(default=None, max_length=SEARCH_MAX)
    # And in kb's shared projects, for those who may read them.
    shared: bool = True
    top_k: int = Field(default=10, ge=1, le=50)


@router.post("/search")
async def search(body: Search, ask: Asks) -> dict[str, Any]:
    """``entries``: those with every one of the words in them. ``results``: the passages that
    mean something like the query, of documents and of other entries."""

    def _where(s: Session) -> list[Space]:
        if body.spaces is None:
            return spaces.readable(s, ask.access)
        return [spaces.visible(s, ask.access, sid) for sid in dict.fromkeys(body.spaces)]

    chosen = await ask.kb.db.run(_where)
    space_of = {x.project: x for x in chosen if x.project_made}
    projects = list(space_of)
    if body.shared and ask.access.reads_shared:
        # A shared space named in *spaces* is searched as that space, and only once.
        projects += [p for p in await ask.kb.pipeline.shared_projects() if p not in space_of]
    hits: list[dict[str, Any]] = []
    # One run of the pipeline's log, its searches the steps (Activity).
    run = Run.new("srch", "search", title=body.query[:120], actor=ask.caller.sub)
    for start in range(0, len(projects), SEARCH_MAX):
        hits += await ask.kb.pipeline.search(
            body.query,
            projects[start : start + SEARCH_MAX],
            body.top_k,
            actor=ask.caller.sub,
            run=run,
        )
    hits.sort(key=lambda h: -float(h["score"]))

    def _shown(s: Session) -> dict[str, Any]:
        reader = entries.Reader(s, ask.access)
        # The shared spaces' entries too, when the shared projects are searched.
        also = spaces.shared(s, ask.access) if body.spaces is None and body.shared else []
        exact = entries.by_words(s, [*chosen, *also], body.query, body.top_k)
        return {
            "entries": reader.many([e for e in exact if reader.may_read(e)]),
            "results": _results(s, reader, hits, space_of, {e.id for e in exact})[: body.top_k],
        }

    return await ask.kb.db.run(_shown)


def _results(
    s: Session,
    reader: entries.Reader,
    hits: list[dict[str, Any]],
    space_of: dict[str, Space],
    listed: set[str],
) -> list[dict[str, Any]]:
    """The pipeline's *hits*, as the documents and entries they are; without those *listed*."""
    ids = {str(h["source_id"]) for h in hits}
    docs = {
        (d.space_id, d.doc_id): d
        for d in s.scalars(select(Document).where(Document.doc_id.in_(ids)))
    }
    found = {
        (e.space_id, e.doc_id): e for e in s.scalars(select(Entry).where(Entry.doc_id.in_(ids)))
    }
    results = []
    for hit in hits:
        told: dict[str, Any] = {
            "text": hit["text"],
            "heading_path": hit["heading_path"],
            "score": hit["score"],
            "space": None,
            "project": None,
            "document": None,
            "entry": None,
        }
        space = space_of.get(str(hit["project"]))
        if space is None:
            results.append({**told, "project": hit["project"], "document": hit["source_id"]})
            continue
        told["space"] = space.id
        where = (space.id, str(hit["source_id"]))
        doc, entry = docs.get(where), found.get(where)
        if doc is not None and doc.status != "erasing":
            results.append({**told, "document": doc.id, "title": doc.title or doc.name})
        elif entry is not None and entry.id not in listed and reader.may_read(entry):
            results.append({**told, "entry": reader.brief(entry), "title": entry.title})
        # What neither table has is gone, as far as anyone may know.
    return results


app.include_router(router)
app.include_router(activity.router)
app.include_router(vector_collections.router)
app.include_router(explore_routes.router)
app.include_router(export_routes.router)
app.include_router(import_routes.router)
app.include_router(mcp.router)
app.include_router(member_routes.router)
app.include_router(publication_routes.router)
app.include_router(sharing_routes.router)
