"""kb's shared projects as spaces of kind ``shared``, kept in step with the pipeline.

kb-ui used to add to the shared projects straight through the pipeline, and so did the
pipeline's own tools, before both went through kb-api (docs/levels.md, Adding documents, and
The operator's tools). kb-api learns of those
documents by reading the pipeline now and then (kb_api/worker.py) and keeps one space per
project and one document per document that is current there. A replaced document keeps its
row, which then points at the version that replaced it.

What people add through kb-api (``POST /v1/spaces/{id}/documents``) is kb-api's own, as in any
space: its row has who added it, the pipeline's document has the row's id as its
``external_id``, and kb_api/worker.py follows it. The reading here leaves those rows, and the
versions they hold, alone; it takes care of the rows it made itself (nobody's).

Nothing here sends anything to the pipeline. A shared space is never set ``erasing``: erasing a
space erases its project, and a shared project is not kb-api's to erase. When a project is gone
its space is simply dropped, with its documents.
"""

from __future__ import annotations

from pathlib import PurePosixPath
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from kb_api.db import Document, Entry, Space, now
from kb_api.spaces import POLICIES, new_id

KIND = "shared"
_ERROR_MAX = 500
_STATUS = {"ok": "ok", "review": "held"}  # anything else failed
_SETTLED = ("ok", "held", "failed")  # what kb-api's worker no longer follows


def keep_projects(s: Session, projects: list[dict[str, Any]]) -> list[Space]:
    """One shared space for each of *projects* (the pipeline's, no level's), named as the
    project is; those whose project is gone are dropped. The spaces, in the order given."""
    have = {x.project: x for x in s.scalars(select(Space).where(Space.kind == KIND))}
    kept = []
    for project in projects:
        slug, name = str(project["slug"]), str(project.get("name") or project["slug"])
        space = have.pop(slug, None)
        if space is None:
            space = Space(
                id=new_id("spc"), kind=KIND, organisation_id="", owner=None, name=name,
                slug=slug, project=slug, project_made=True, in_step=True, status="active",
                created_at=now(), created_by="", **POLICIES[KIND],
            )  # fmt: skip
            s.add(space)
        elif space.name != name:
            space.name = name
        kept.append(space)
    for gone in have.values():
        s.delete(gone)  # its documents go with it (ON DELETE CASCADE)
    s.flush()
    return kept


def keep_documents(s: Session, space: Space, manifests: list[dict[str, Any]]) -> None:
    """The space's documents as *manifests* (every version of every document of its project)
    say they are now: one row for each current version."""
    every = {str(m["doc_id"]): m for m in manifests}
    current = sorted(
        (m for m in manifests if not m.get("valid_until")),
        key=lambda m: (str(m.get("retrieved_at") or ""), str(m["doc_id"])),
    )
    every_row = list(s.scalars(select(Document).where(Document.space_id == space.id)))
    own = [d for d in every_row if d.added_by or d.status not in _SETTLED]
    own_docs = {d.doc_id for d in own if d.doc_id}
    # What kb-api sent is named by its own id (a document's, an entry's text's); a name given
    # at the pipeline by another of its callers is no id of kb-api's. kb-api's, and the version
    # a document of kb-api's is replacing, are not this reading's.
    named = {str(m.get("external_id") or "") for m in current} - {""}
    kb_apis = (
        set(s.scalars(select(Document.id).where(Document.id.in_(named))))
        | set(s.scalars(select(Entry.id).where(Entry.id.in_(named))))
        if named
        else set()
    )
    current = [
        m for m in current
        if str(m.get("external_id") or "") not in kb_apis and str(m["doc_id"]) not in own_docs
    ]  # fmt: skip
    rows = {d.doc_id: d for d in every_row if d not in own}
    kept: list[tuple[Document, dict[str, Any]]] = []
    for m in current:
        doc_id = str(m["doc_id"])
        row = rows.pop(doc_id, None) or rows.pop(_earlier(doc_id, every, rows) or "", None)
        if row is None:
            row_id = new_id("doc")
            row = Document(
                id=row_id, space_id=space.id, doc_id=doc_id, name=row_id, status="ok",
                added_at=str(m.get("retrieved_at") or "") or now(), added_by="",
            )  # fmt: skip
            s.add(row)
        kept.append((row, m))
    if rows:  # erased, or replaced by nothing that is current
        s.execute(delete(Document).where(Document.id.in_([d.id for d in rows.values()])))
    taken = {d.name for d in own if not d.path and d.entry_id is None}
    names = _names([m for _, m in kept], taken)
    # Out of one another's way first: two of them may swap names.
    moving = [(row, name) for (row, _), name in zip(kept, names, strict=True) if row.name != name]
    for row, _ in moving:
        row.name = row.id
    s.flush()
    for row, name in moving:
        row.name = name
    for row, m in kept:
        doc_id = str(m["doc_id"])
        if row.doc_id != doc_id:  # a newer version
            row.doc_id, row.added_at = doc_id, str(m.get("retrieved_at") or "") or now()
        row.title = str(m.get("title") or "")
        row.web = _web(m)
        row.status = _STATUS.get(str(m.get("status") or "ok"), "failed")
        row.error = "" if row.status == "ok" else str(m.get("error") or "")[:_ERROR_MAX]
    s.flush()


def _earlier(doc_id: str, every: dict[str, dict[str, Any]], rows: dict[str, Document]) -> str:
    """The version *doc_id* replaced, directly or not, that has a row; blank: none has."""
    seen = {doc_id}
    prior = str(every.get(doc_id, {}).get("supersedes") or "")
    while prior and prior not in rows and prior not in seen:
        seen.add(prior)
        prior = str(every.get(prior, {}).get("supersedes") or "")
    return prior if prior in rows else ""


def _web(m: dict[str, Any]) -> bool:
    return str(m.get("source_uri") or "").startswith(("http://", "https://"))


def _name(m: dict[str, Any]) -> str:
    """A web page's address; a file's name; else its title."""
    uri, file = str(m.get("source_uri") or ""), str(m.get("source_file") or "")
    if _web(m):
        return uri
    for path in (file, uri):
        if path and (name := PurePosixPath(path.replace("\\", "/")).name):
            return name
    return str(m.get("title") or "") or str(m["doc_id"])


def _names(manifests: list[dict[str, Any]], taken: set[str]) -> list[str]:
    """A name for each, none twice nor one of those *taken*: "a.pdf", "a.pdf (2)", …, the oldest
    keeping its own."""
    taken = set(taken)
    out = []
    for m in manifests:
        base = name = _name(m)
        n = 1
        while name in taken:
            n += 1
            name = f"{base} ({n})"
        taken.add(name)
        out.append(name)
    return out
