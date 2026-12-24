"""The documents of a space: files and web pages people add, to it or to one of its entries.

A document goes through: ``sending`` (on its way to the pipeline), ``reading`` (the pipeline's
job runs), then ``ok``, ``held`` (kept back by the security scan) or ``failed``; and
``erasing`` until its last trace is gone. kb_api/worker.py moves it on from ``reading`` and
``erasing``. One that is copied from another space (``copy_of``) begins as ``reading``, and the
worker starts the pipeline's job too.

One that failed can be read again (:func:`begin_again`) while the pipeline keeps its job, with
the copy of its file: the worker keeps the job of one whose reading a restart cut short, and
forgets every other. One that failed is also replaced by adding it again, without *replace*.
"""

from __future__ import annotations

import unicodedata
from dataclasses import dataclass
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from kb_api.access import Access
from kb_api.db import Document, Entry, Extraction, Proposal, Space, Suggestion, now, record
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.spaces import new_id, visible

NAME_MAX = 200
PATH_MAX = 500
URL_MAX = 2000
ERROR_MAX = 300
ERASE_MAX = 500  # documents erased at once
# A restart cut its reading short, and nothing is kept to read it again from.
INTERRUPTED = "The knowledge base was restarted while it read this. Add it again."
# The same, its job kept with a copy of the file (Read again, `begin_again`).
CUT_SHORT = "The knowledge base was restarted while it read this. Read it again."
NO_ANSWER = "The document store did not answer. Add it again."
NOT_COPIED = "The original was changed or erased before it could be copied."
NOT_KEPT = "Its file is no longer kept. Add it again."


def file_name(given: str | None) -> str:
    """An upload's name without any folders, as it will be shown."""
    name = unicodedata.normalize("NFC", (given or "").replace("\\", "/").rsplit("/", 1)[-1])
    name = "".join(c for c in name if unicodedata.category(c)[0] != "C").strip()
    if not name or len(name) > NAME_MAX:
        raise Refused(422, "bad_name", f"A file's name has 1 to {NAME_MAX} characters.")
    return name


def folder_path(given: str | None, name: str = "") -> str:
    """The folders a file came from, as ``a/b``: a picked folder's path of it, its own *name*
    left off."""
    text = unicodedata.normalize("NFC", (given or "").replace("\\", "/"))
    parts = [part for part in text.split("/") if part.strip() not in ("", ".")]
    if parts and name and parts[-1] == name:
        parts.pop()
    folders = []
    for part in parts:
        folder = "".join(c for c in part if unicodedata.category(c)[0] != "C").strip()
        if folder == "..":
            raise Refused(422, "bad_path", "A folder's path cannot lead up.")
        if folder:
            folders.append(folder)
    path = "/".join(folders)
    if len(path) > PATH_MAX:
        raise Refused(422, "bad_path", f"A folder's path has at most {PATH_MAX} characters.")
    return path


def page_address(given: str) -> str:
    url = given.strip()
    if not url.lower().startswith(("http://", "https://")) or len(url) > URL_MAX:
        raise Refused(422, "bad_url", "That is not a web address.")
    return url


@dataclass(frozen=True)
class Sending:
    """A document about to go to the pipeline, and what it was before."""

    id: str
    space_id: str
    project: str
    project_made: bool
    private: bool
    before: tuple[str, str, str] | None  # an existing document's status, error and job
    advanced: bool = False  # read for entries too: its owner chose to have AI read it
    # A shared space's, and the version the pipeline holds now of the one it replaces (blank:
    # none), which stays its doc_id until the new one is read (accepted).
    shared: bool = False
    replaces: str = ""
    # As the space's policy has it read: a replaced document's history kept. *supersedes*: a
    # document taken in from a shared project, which the first version kb-api sends takes the
    # place of, its history kept whatever the policy.
    keep_history: bool = False
    supersedes: str = ""
    vectors: bool = True  # False: indexed for keyword search alone
    collection: str = ""  # its project's collection, should the pipeline not have it yet
    # The job a failed document it replaces kept, with its copy of the old file: forgotten
    # once the pipeline has the new one, or once nobody knows whether it has it.
    kept_job: str = ""
    # It replaces one that had failed, without the person asking for a replacement.
    again: bool = False


def begin(
    s: Session,
    access: Access,
    space_id: str,
    name: str,
    *,
    web: bool,
    replace: bool,
    entry_id: str | None = None,
    field: str = "",
    path: str = "",
    mode: str = "basic",
    replaces: str = "",
    vectors: bool = True,
) -> Sending:
    """*entry_id* and *field*: the entry it is a file of. *path*: the folders it came from.
    *mode*: ``advanced`` has it read for entries too, once it is read (kb_api/extracting.py),
    a file or a web page alike. *replaces*: a file of the space by its id, which this one
    replaces whatever its name: it keeps its own name and folders (a document taken in from a
    shared project has a name no upload need match). *vectors*: False, it is indexed for
    keyword search alone, with nothing of it in the vector store."""
    space = visible(s, access, space_id)
    if not access.may_add_documents(space):
        raise not_allowed()
    if mode == "advanced" and not space.advanced:
        # Its policy: read for searches only (pacod-main proposals/pacod-kb.md).
        raise Refused(422, "not_here", "Documents here are not read for entries.")
    if replaces:
        doc = s.get(Document, replaces)
        if doc is None or doc.space_id != space.id or doc.entry_id is not None or doc.web or web:
            raise Refused(404, "not_found", "There is no such file here to replace.")
        replace = True
    else:
        doc = s.scalars(
            select(Document).where(
                Document.space_id == space.id,
                Document.name == name,
                Document.path == path,
                Document.entry_id.is_(None) if entry_id is None else Document.entry_id == entry_id,
            )
        ).first()
    before = None
    if doc is None:
        doc = Document(
            id=new_id("doc"),
            space_id=space.id,
            doc_id="",
            name=name,
            web=web,
            status="sending",
            added_at=now(),
            added_by=access.sub,
            entry_id=entry_id,
            field=field,
            path=path,
            mode=mode,
        )
        s.add(doc)
    else:
        must_be_settled(doc)
        # One that failed is read again in its place: adding a folder again re-reads those
        # alone, whatever else of it is here already.
        again = doc.status == "failed" and not replace
        if not replace and not again:
            raise Refused(409, "name_taken", f"“{name}” is here already.")
        before = (doc.status, doc.error, doc.job_id)
        # Its job is the old version's: should this one not get through, nothing reads that
        # one again in its place.
        doc.status, doc.field, doc.mode, doc.job_id = "sending", field, mode, ""
        doc.copy_of, doc.copy_stamp = None, ""
        # What was being found in the one it replaces is of no use.
        s.execute(
            delete(Extraction).where(
                Extraction.document_id == doc.id, Extraction.status.in_(("waiting", "asking"))
            )
        )
    # One taken in from a shared project, replaced through kb-api for the first time.
    adopted = space.kind == "shared" and before is not None and not doc.added_by and doc.doc_id
    return Sending(
        id=doc.id,
        space_id=space.id,
        project=space.project,
        project_made=space.project_made,
        private=space.kind == "private",
        before=before,
        advanced=mode == "advanced",
        shared=space.kind == "shared",
        replaces=doc.doc_id if before is not None else "",
        keep_history=space.keep_history or bool(adopted),
        supersedes=doc.doc_id if adopted else "",
        vectors=vectors,
        collection=space.collection,
        kept_job=before[2] if before is not None and before[0] == "failed" else "",
        again=before is not None and before[0] == "failed" and not replace,
    )


def must_be_settled(doc: Document) -> None:
    if doc.status in ("sending", "reading"):
        raise Refused(409, "busy", "It is being read just now. Try again in a moment.")
    if doc.status == "erasing":
        raise Refused(409, "busy", "It is being erased just now. Try again in a moment.")


def project_made(s: Session, space_id: str) -> None:
    space = s.get(Space, space_id)
    if space is not None:
        space.project_made = True


def accepted(s: Session, sending: Sending, job_id: str, doc_id: str, actor: str) -> Document:
    """The pipeline took it."""
    doc = s.get(Document, sending.id)
    if doc is None:
        raise not_found()
    doc.job_id, doc.error, doc.vectors = job_id, "", sending.vectors
    if not (sending.shared and sending.replaces):
        # A shared space's document being replaced stays the version the pipeline holds until
        # the new one is read (kb_api/worker.py), or the space's reading of its project would
        # take that version for a document of its own (kb_api/shared.py).
        doc.doc_id = doc_id
    doc.status, doc.added_at, doc.added_by = "reading", now(), actor
    space = s.get(Space, doc.space_id)
    entry = s.get(Entry, doc.entry_id) if doc.entry_id else None
    if (
        space is None
        or space.status != "active"
        or (entry is not None and entry.status != "active")
    ):
        doc.status = "erasing"  # what it was for went meanwhile
    record(
        s,
        actor,
        "document.added" if sending.before is None else "document.replaced",
        doc.space_id,
        doc.id,
    )
    return doc


def refused(s: Session, sending: Sending) -> None:
    """The pipeline did not take it: as if it had not been sent."""
    doc = s.get(Document, sending.id)
    if doc is None:
        return
    if sending.before is None:
        s.delete(doc)
    else:
        doc.status, doc.error, doc.job_id = sending.before


def lost(s: Session, sending: Sending) -> None:
    """Nobody knows whether the pipeline took it. It stays in sight, to be added again or
    erased: what the pipeline may have of it must not be left behind unseen."""
    doc = s.get(Document, sending.id)
    if doc is not None:
        doc.status, doc.error = "failed", NO_ANSWER


def find(s: Session, access: Access, document_id: str) -> tuple[Document, Space]:
    """The document and its space, when the person may read it."""
    doc = s.get(Document, document_id)
    if doc is None:
        raise not_found()
    return doc, visible(s, access, doc.space_id)


def list_of(s: Session, space: Space) -> list[Document]:
    """The documents of the space itself; those of its entries are shown there."""
    docs = s.scalars(
        select(Document).where(Document.space_id == space.id, Document.entry_id.is_(None))
    )
    return sorted(docs, key=lambda d: d.added_at, reverse=True)


def every(s: Session) -> list[tuple[Document, Space]]:
    """The documents of every space that is not locked or going, each with its space, newest
    first: kb's administrators' list (kb-ui's Documents). Those of entries are left out, as in
    :func:`list_of`."""
    query = (
        select(Document, Space)
        .join(Space, Space.id == Document.space_id)
        .where(Document.entry_id.is_(None), Space.status == "active", Space.kind != "shared")
    )
    rows = [(doc, space) for doc, space in s.execute(query).tuples()]
    return sorted(rows, key=lambda row: row[0].added_at, reverse=True)


def files_of(s: Session, entry_id: str) -> list[Document]:
    docs = s.scalars(select(Document).where(Document.entry_id == entry_id))
    return sorted(docs, key=lambda d: (d.name.casefold(), d.id))


def erase(s: Session, access: Access, document_id: str) -> Document:
    doc, space = find(s, access, document_id)
    if not access.may_add_documents(space):
        raise not_allowed()
    if doc.status == "sending":
        must_be_settled(doc)
    if doc.status != "erasing":
        # A failed one's job, kept with its file, is forgotten with it (kb_api/worker.py).
        doc.status, doc.job_id = "erasing", doc.job_id if doc.status == "failed" else ""
        s.execute(delete(Proposal).where(Proposal.document_id == doc.id))
        s.execute(delete(Suggestion).where(Suggestion.document_id == doc.id))
        record(s, access.sub, "document.erased", space.id, doc.id)
    return doc


def may_erase(access: Access, space: Space, doc: Document) -> bool:
    return doc.status not in ("sending", "erasing") and access.may_add_documents(space)


def erase_many(s: Session, access: Access, space_id: str, ids: list[str]) -> dict[str, Any]:
    """Several documents of one space erased at once, each as :func:`erase` would, by itself:
    one that cannot be erased is said why and leaves the others be."""
    space = visible(s, access, space_id)
    if not access.may_add_documents(space):
        raise not_allowed()
    erased: list[dict[str, str]] = []
    refused: list[dict[str, str]] = []
    for document_id in dict.fromkeys(ids):
        try:
            with s.begin_nested():
                doc = s.get(Document, document_id)
                if doc is None or doc.space_id != space.id:
                    raise not_found()
                erase(s, access, document_id)
        except Refused as exc:
            refused.append({"id": document_id, "code": exc.code, "message": exc.message})
        else:
            erased.append({"id": doc.id, "name": doc.name})
    return {"erased": erased, "refused": refused}


# ---- read again ------------------------------------------------------------------------------


@dataclass(frozen=True)
class Again:
    """A failed document on its way to be read again: the job that kept its file, and the
    error it had."""

    id: str
    space_id: str
    job_id: str
    error: str


def may_read_again(access: Access, space: Space, doc: Document) -> bool:
    return doc.status == "failed" and bool(doc.job_id) and access.may_add_documents(space)


def failed_ones(s: Session, access: Access, space_id: str) -> list[str]:
    """The space's documents that may be read again, oldest first."""
    space = visible(s, access, space_id)
    if not access.may_add_documents(space):
        raise not_allowed()
    query = select(Document).where(
        Document.space_id == space.id, Document.status == "failed", Document.job_id != ""
    )
    return [doc.id for doc in sorted(s.scalars(query), key=lambda d: (d.added_at, d.id))]


def begin_again(s: Session, access: Access, document_id: str) -> Again:
    """Mark it ``sending`` while the pipeline is asked to read it again."""
    doc, space = find(s, access, document_id)
    if not access.may_add_documents(space):
        raise not_allowed()
    if doc.status != "failed" or not doc.job_id:
        raise Refused(409, "not_failed", "Only one that failed, its file kept, is read again.")
    if doc.mode == "advanced" and not space.advanced:
        raise Refused(422, "not_here", "Documents here are not read for entries.")
    again = Again(id=doc.id, space_id=space.id, job_id=doc.job_id, error=doc.error)
    doc.status = "sending"
    return again


def read_again(s: Session, again: Again, job_id: str, actor: str) -> None:
    """The pipeline reads it again, as job *job_id*."""
    doc = s.get(Document, again.id)
    if doc is None or doc.status != "sending":
        return
    doc.status, doc.error, doc.job_id = "reading", "", job_id
    space = s.get(Space, doc.space_id)
    entry = s.get(Entry, doc.entry_id) if doc.entry_id else None
    if (
        space is None
        or space.status != "active"
        or (entry is not None and entry.status != "active")
    ):
        doc.status, doc.job_id = "erasing", ""  # what it was for went meanwhile
    record(s, actor, "document.again", doc.space_id, doc.id)


def not_kept(s: Session, again: Again) -> None:
    """The pipeline has no longer the file: it is to be added again."""
    doc = s.get(Document, again.id)
    if doc is not None and doc.status == "sending":
        doc.status, doc.error, doc.job_id = "failed", NOT_KEPT, ""


def not_again(s: Session, again: Again) -> None:
    """It was not read again: as it was."""
    doc = s.get(Document, again.id)
    if doc is not None and doc.status == "sending":
        doc.status, doc.error = "failed", again.error
