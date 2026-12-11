"""kb-api's HTTP interface (docs/levels.md). Every route under /v1 acts for a signed-in person."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated, Any

import httpx
from fastapi import APIRouter, Depends, FastAPI, File, Form, Header, Query, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pacod_id.client import ApiError
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import kblog
from kb_api import documents, entries, spaces, types
from kb_api.access import ACTIONS, Access
from kb_api.db import Database, Document, Entry, EntryType, Person, Space
from kb_api.errors import Refused, not_allowed, not_found, unavailable
from kb_api.fields import definition
from kb_api.identity import Caller, Identity
from kb_api.pipeline_client import Pipeline, PipelineRefused
from kb_api.registry import Organisation, refusal
from kb_api.settings import Settings
from kb_api.worker import Worker

kblog.setup("kb-api")
logger = logging.getLogger(__name__)

# The pipeline takes this many projects in one search.
SEARCH_MAX = 100


@dataclass
class Kb:
    """What the service is made of, one of each."""

    db: Database
    identity: Identity
    pipeline: Pipeline
    worker: Worker


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Settings.from_env()
    app.state.kb = None
    if settings is None:
        yield
        return
    # Tests stand in for pacod-id and the pipeline through these two.
    db = Database(settings.database)
    await asyncio.to_thread(db.migrate)
    folder = await asyncio.to_thread(types.read_folder, settings.types_dir)
    await db.run(lambda s: types.sync_folder(s, folder))
    logger.info("%d types of entries in the folder", len(folder.types))
    identity = Identity(settings, transport=getattr(app.state, "id_transport", None))
    pipeline = Pipeline(
        settings.pipeline_url,
        settings.pipeline_secret,
        transport=getattr(app.state, "pipeline_transport", None),
    )
    worker = Worker(db, identity, pipeline)
    app.state.kb = Kb(db, identity, pipeline, worker)
    worker.start()
    identity.start()
    try:
        yield
    finally:
        await worker.stop()
        await identity.stop()
        await pipeline.aclose()
        db.close()


app = FastAPI(title="kb-api", lifespan=_lifespan)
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


# ---- who is asking -----------------------------------------------------------------------------


@dataclass
class Asking:
    """The person, what they may do, and the service they ask."""

    caller: Caller
    access: Access
    kb: Kb


async def _asking(
    request: Request, authorization: Annotated[str | None, Header()] = None
) -> Asking:
    kb: Kb | None = request.app.state.kb
    if kb is None:
        raise unavailable("The knowledge base")
    caller = await kb.identity.caller(authorization)

    def _meet(s: Session) -> None:
        person = s.get(Person, caller.sub)
        if person is None:
            s.add(Person(sub=caller.sub, name=caller.name, email=caller.email))
        elif (person.name, person.email) != (caller.name, caller.email):
            person.name, person.email = caller.name, caller.email

    await kb.db.run(_meet)
    access = Access(kb.identity.catalog, caller.sub, kb.identity.subject(caller.sub))
    return Asking(caller, access, kb)


Asks = Annotated[Asking, Depends(_asking)]


# ---- what is shown -----------------------------------------------------------------------------


def _space(access: Access, space: Space) -> dict[str, Any]:
    return {
        "id": space.id,
        "kind": space.kind,
        "organisation_id": space.organisation_id,
        "name": space.name,
        # False until pacod-id knows it: nobody can be given a role there yet.
        "ready": space.in_step,
        "may": {action: access.may(action, space) for action in ACTIONS},
    }


def _count(
    access: Access, space: Space, counts: dict[str, spaces.Count]
) -> dict[str, int | None]:
    """How much is in the space, for those who may read it."""
    if not access.may("read", space):
        return {"documents": None, "entries": None}
    count = counts.get(space.id, spaces.Count())
    return {"documents": count.documents, "entries": count.entries}


def _type(row: EntryType) -> dict[str, Any]:
    return {
        "id": row.id,
        "key": row.key,
        "space": row.space_id,  # where it was made; None: in the folder of types
        "retired": row.retired,
        "version": row.version,
        **definition(row.definition).model_dump(mode="json"),
    }


def _document(doc: Document, names: dict[str, str]) -> dict[str, Any]:
    return {
        "id": doc.id,
        "space": doc.space_id,
        "entry": doc.entry_id,
        "field": doc.field,
        "name": doc.name,
        "title": doc.title or doc.name,
        "web": doc.web,
        "status": doc.status,
        "error": doc.error,
        "added_at": doc.added_at,
        "added_by": {"sub": doc.added_by, "name": names.get(doc.added_by, "")},
    }


def _names(s: Session, docs: list[Document]) -> dict[str, str]:
    people = s.scalars(select(Person).where(Person.sub.in_({d.added_by for d in docs})))
    return {p.sub: p.name or p.email for p in people}


# ---- spaces -------------------------------------------------------------------------------------


@app.get("/health")
async def health(request: Request) -> dict[str, Any]:
    kb: Kb | None = request.app.state.kb
    if kb is None:
        return {"status": "ok", "ready": False}
    return {"status": "ok", "ready": True, "identity": "fresh" if kb.identity.fresh else "stale"}


@router.get("/spaces")
async def list_spaces(ask: Asks) -> dict[str, Any]:
    """Everything the person sees, organisation by organisation, and what they may do."""
    access = ask.access

    def _tree(s: Session) -> list[dict[str, Any]]:
        spaces.make_own_spaces(s, access)
        everything = spaces.readable(s, access)
        counts = spaces.counts(s)

        def _counted(space: Space) -> dict[str, Any]:
            return {**_space(access, space), **_count(access, space, counts)}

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
                }
            )
        return out

    return {
        "organisations": await ask.kb.db.run(_tree),
        "id_admin": access.id_admin,
        "shared": access.reads_shared,
    }


@router.get("/spaces/{space_id}")
async def get_space(space_id: str, ask: Asks) -> dict[str, Any]:
    def _one(s: Session) -> dict[str, Any]:
        space = spaces.visible(s, ask.access, space_id)
        counts = spaces.counts(s, space.id)
        return {**_space(ask.access, space), **_count(ask.access, space, counts)}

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
        return _space(ask.access, space)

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


@router.delete("/spaces/{space_id}", status_code=202)
async def remove_space(space_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: spaces.remove(s, ask.access, space_id))
    ask.kb.worker.wake()
    return {"removed": space_id}


# ---- documents ----------------------------------------------------------------------------------


@router.get("/spaces/{space_id}/documents")
async def list_documents(space_id: str, ask: Asks) -> dict[str, Any]:
    def _list(s: Session) -> list[dict[str, Any]]:
        docs = documents.list_of(s, spaces.visible(s, ask.access, space_id))
        names = _names(s, docs)
        return [_document(d, names) for d in docs]

    return {"documents": await ask.kb.db.run(_list)}


class _Send:
    """Hands a document to the pipeline, keeping the database in step with what it answers."""

    def __init__(self, ask: Asking, sending: documents.Sending) -> None:
        self.ask, self.sending = ask, sending

    async def __aenter__(self) -> documents.Sending:
        sending, kb = self.sending, self.ask.kb
        if not sending.project_made:
            try:
                await kb.pipeline.make_project(sending.project)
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

    async def _undo(self) -> None:
        await self.ask.kb.db.run(lambda s: documents.refused(s, self.sending))

    async def taken(self, job_id: str, doc_id: str) -> dict[str, Any]:
        ask = self.ask

        def _accept(s: Session) -> dict[str, Any]:
            doc = documents.accepted(s, self.sending, job_id, doc_id, ask.caller.sub)
            return _document(doc, _names(s, [doc]))

        shown = await ask.kb.db.run(_accept)
        ask.kb.worker.wake()
        return shown


@router.post("/spaces/{space_id}/documents", status_code=202)
async def add_file(
    space_id: str,
    ask: Asks,
    file: Annotated[UploadFile, File()],
    replace: Annotated[bool, Form()] = False,
) -> dict[str, Any]:
    name = documents.file_name(file.filename)
    sending = await ask.kb.db.run(
        lambda s: documents.begin(s, ask.access, space_id, name, web=False, replace=replace)
    )
    return await _send_file(ask, sending, name, file)


async def _send_file(
    ask: Asking, sending: documents.Sending, name: str, file: UploadFile
) -> dict[str, Any]:
    send = _Send(ask, sending)
    async with send:
        job_id, doc_id = await ask.kb.pipeline.send_file(
            sending.project,
            sending.id,
            name,
            file.file,
            # What is private goes to no AI provider unless its owner asks for it.
            no_ai=sending.private,
            actor=ask.caller.sub,
        )
    return await send.taken(job_id, doc_id)


class NewPage(BaseModel):
    url: str = Field(max_length=documents.URL_MAX)
    replace: bool = False


@router.post("/spaces/{space_id}/pages", status_code=202)
async def add_page(space_id: str, body: NewPage, ask: Asks) -> dict[str, Any]:
    url = documents.page_address(body.url)
    sending = await ask.kb.db.run(
        lambda s: documents.begin(s, ask.access, space_id, url, web=True, replace=body.replace)
    )
    send = _Send(ask, sending)
    async with send:
        job_id, doc_id = await ask.kb.pipeline.send_url(
            sending.project, sending.id, url, no_ai=sending.private, actor=ask.caller.sub
        )
    return await send.taken(job_id, doc_id)


async def _found(ask: Asking, document_id: str) -> tuple[Document, Space]:
    return await ask.kb.db.run(lambda s: documents.find(s, ask.access, document_id))


@router.get("/documents/{document_id}")
async def get_document(document_id: str, ask: Asks) -> dict[str, Any]:
    """A document with its text (blank while it has none)."""
    doc, space = await _found(ask, document_id)
    shown = await ask.kb.db.run(lambda s: _document(doc, _names(s, [doc])))
    stored = (
        await ask.kb.pipeline.document(space.project, doc.doc_id)
        if doc.doc_id and doc.status != "erasing"
        else None
    )
    return {
        **shown,
        "text": str((stored or {}).get("body") or ""),
        "may_write": ask.access.may("write", space),
    }


@router.get("/documents/{document_id}/{kind}")
async def download(document_id: str, kind: str, ask: Asks) -> StreamingResponse:
    """``original`` (as it was added) or ``markdown`` (as it was read)."""
    doc, space = await _found(ask, document_id)
    if kind not in ("original", "markdown") or not doc.doc_id or doc.status == "erasing":
        raise not_found()
    opened = ask.kb.pipeline.download(space.project, doc.doc_id, kind)
    try:
        answer: httpx.Response = await opened.__aenter__()
    except PipelineRefused as exc:
        raise not_found() from exc

    async def _pieces() -> AsyncIterator[bytes]:
        try:
            async for piece in answer.aiter_bytes():
                yield piece
        finally:
            await opened.__aexit__(None, None, None)

    passed_on = ("content-type", "content-disposition")
    return StreamingResponse(
        _pieces(), headers={k: v for k, v in answer.headers.items() if k in passed_on}
    )


@router.delete("/documents/{document_id}", status_code=202)
async def erase_document(document_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: documents.erase(s, ask.access, document_id))
    ask.kb.worker.wake()
    return {"erased": document_id}


# ---- types of entries ----------------------------------------------------------------------------


@router.get("/spaces/{space_id}/types")
async def list_types(space_id: str, ask: Asks) -> dict[str, Any]:
    """The types entries here have or can have, and how many there are of each."""

    def _list(s: Session) -> list[dict[str, Any]]:
        space = spaces.visible(s, ask.access, space_id)
        counts = entries.counts(s, space)
        return [
            {**_type(row), "entries": counts.get(row.id, 0)}
            for row in types.available(s, space)
            if not row.retired or row.id in counts
        ]

    return {"types": await ask.kb.db.run(_list)}


@router.post("/spaces/{space_id}/types", status_code=201)
async def add_type(space_id: str, body: dict[str, Any], ask: Asks) -> dict[str, Any]:
    def _add(s: Session) -> dict[str, Any]:
        spaces.visible(s, ask.access, space_id, "define")
        return _type(types.add(s, ask.access, space_id, types.parse(body)))

    return await ask.kb.db.run(_add)


class TypeChange(BaseModel):
    version: int  # the one that was changed
    definition: dict[str, Any]


@router.put("/types/{type_id}")
async def change_type(type_id: str, body: TypeChange, ask: Asks) -> dict[str, Any]:
    changed = await ask.kb.db.run(
        lambda s: _type(types.change(s, ask.access, type_id, body.version, body.definition))
    )
    ask.kb.worker.wake()
    return changed


@router.delete("/types/{type_id}")
async def remove_type(type_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: types.remove(s, ask.access, type_id))
    return {"removed": type_id}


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
    count: Annotated[int, Query(ge=1, le=entries.PAGE_MAX)] = entries.PAGE_MAX,
) -> dict[str, Any]:
    """*where*: ``field:value`` each, for what the entries must hold."""
    parts = [x.partition(":") for x in where or []]
    listing = entries.Listing(
        type, q, tuple((key, value) for key, _, value in parts), sort, start, count
    )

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
        return _entry(s, ask, entry)

    added = await ask.kb.db.run(_add)
    ask.kb.worker.wake()
    return added


def _entry(s: Session, ask: Asking, entry: Entry) -> dict[str, Any]:
    """Everything of one entry."""
    reader = entries.Reader(s, ask.access)
    (shown,) = reader.many([entry])
    space = reader.spaces[entry.space_id]
    files = documents.files_of(s, entry.id)
    names = _names(s, files)
    here = {f.key for f in definition(reader.type(entry.type_id).definition).here(space.kind)}
    return {
        **shown,
        "type": _type(reader.type(entry.type_id)),
        "files": [_document(d, names) for d in files if d.field in here],
        "linked_from": reader.linked_from(entry),
        "may_write": ask.access.may("write", space),
    }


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
        lambda s: _entry(s, ask, entries.find(s, ask.access, entry_id)[0])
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
        return _entry(s, ask, entry)

    changed = await ask.kb.db.run(_change)
    ask.kb.worker.wake()
    return changed


@router.delete("/entries/{entry_id}", status_code=202)
async def erase_entry(entry_id: str, ask: Asks) -> dict[str, Any]:
    await ask.kb.db.run(lambda s: entries.erase(s, ask.access, entry_id))
    ask.kb.worker.wake()
    return {"erased": entry_id}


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

    def _begin(s: Session) -> documents.Sending:
        entry, space = entries.file_field(s, ask.access, entry_id, field)
        return documents.begin(
            s, ask.access, space.id, name,
            web=False, replace=replace, entry_id=entry.id, field=field,
        )  # fmt: skip

    return await _send_file(ask, await ask.kb.db.run(_begin), name, file)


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
        projects += await ask.kb.pipeline.shared_projects()
    hits: list[dict[str, Any]] = []
    for start in range(0, len(projects), SEARCH_MAX):
        hits += await ask.kb.pipeline.search(
            body.query, projects[start : start + SEARCH_MAX], body.top_k, actor=ask.caller.sub
        )
    hits.sort(key=lambda h: -float(h["score"]))

    def _shown(s: Session) -> dict[str, Any]:
        reader = entries.Reader(s, ask.access)
        exact = entries.by_words(s, chosen, body.query, body.top_k)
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
        shown: dict[str, Any] = {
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
            results.append({**shown, "project": hit["project"], "document": hit["source_id"]})
            continue
        shown["space"] = space.id
        where = (space.id, str(hit["source_id"]))
        doc, entry = docs.get(where), found.get(where)
        if doc is not None and doc.status != "erasing":
            results.append({**shown, "document": doc.id, "title": doc.title or doc.name})
        elif entry is not None and entry.id not in listed and reader.may_read(entry):
            results.append({**shown, "entry": reader.brief(entry), "title": entry.title})
        # What neither table has is gone, as far as anyone may know.
    return results


app.include_router(router)
