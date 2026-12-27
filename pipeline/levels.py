"""Levels: the projects that hold what an organisation, a workspace or a person keeps.

They are ordinary projects whose slug and Qdrant collection start with ``kbl_``; kb-api makes
them and decides who reads them (docs/levels.md). The pipeline knows three callers:

* **kb-api**, by ``PIPELINE_LEVELS_SECRET``: sees every project, and alone adds, replaces,
  copies or removes a document (:data:`DOCUMENT_WRITES`);
* **the operator's scripts**, by ``PIPELINE_API_SECRET``: to them a level does not exist. They
  cannot list, read, search, change or name one, and they write no document: the operator's
  tools (the CLI, the dropzone, URL watches) go through kb-api, with its operator key;
* **kb-ui**, by ``PIPELINE_UI_SECRET``: reaches what the scripts reach (people's documents go
  through kb-api). Without that key kb-ui holds the scripts' (and a warning says so at start):
  two keys, so that either can be changed alone.

The prefix alone decides, so nothing has to be looked up, and what a deleted level leaves
behind (an orphaned document, an old job) stays hidden too. Who is asking is kept in a context
variable that the API's key check sets (``pipeline.api._authenticate``). Job runners, the CLI
and the watcher run outside a request and see everything.

Hiding happens where the data is read, not route by route: :class:`VisibleProjects` and
:class:`VisibleDocuments` wrap the registry and the document store the routes use, and the key
check refuses a path or query parameter that names something hidden. What a route takes from
its body or reads elsewhere, it checks itself with :func:`visible`.
tests/test_levels_confinement.py walks every route with the ordinary key.
"""

from __future__ import annotations

from collections.abc import Iterable
from contextvars import ContextVar
from typing import Any, Literal

from pipeline.document_store import DocumentStore
from pipeline.projects import Project, ProjectStore, _slug, is_level

__all__ = [
    "DOCUMENT_WRITES",
    "DOCUMENT_WRITES_REFUSED",
    "NO_DOCUMENT_WRITES",
    "Caller",
    "VisibleDocuments",
    "VisibleProjects",
    "by_levels_key",
    "is_level",
    "job_visible",
    "set_caller",
    "visible",
]

# "internal": no request (a job, the CLI); "shared": PIPELINE_API_SECRET; "ui":
# PIPELINE_UI_SECRET (kb-ui's); "levels": kb-api.
Caller = Literal["internal", "shared", "ui", "levels"]
_CONFINED: tuple[Caller, ...] = ("shared", "ui")  # those to whom a level does not exist

# The routes that add, replace, copy or remove a document: kb-api's alone (docs/levels.md,
# How the pipeline keeps levels apart). The operator's maintenance stays the other keys': a URL
# watch's or the dropzone's run (which send to kb-api), a job's restart, re-indexing, rebuilding,
# the Qdrant pages.
NO_DOCUMENT_WRITES: tuple[Caller, ...] = ("shared", "ui")
DOCUMENT_WRITES_REFUSED = (
    "Only kb-api adds and removes documents: kb-ui and the operator's tools go through it"
    " (docs/levels.md)"
)
DOCUMENT_WRITES = frozenset(
    {
        "POST /ingest/url",
        "POST /ingest/urls",
        "POST /ingest/file",
        "POST /ingest/text",
        "DELETE /documents/{doc_id}",
        "POST /documents/{doc_id}/erase",
        "POST /documents/{doc_id}/copy",
    }
)
_caller: ContextVar[Caller] = ContextVar("kb_pipeline_caller", default="internal")


def set_caller(caller: Caller) -> None:
    _caller.set(caller)


def by_levels_key() -> bool:
    """True while serving kb-api."""
    return _caller.get() == "levels"


def visible(name: str | None) -> bool:
    """Whether the caller may know of the project (or collection) *name*."""
    return _caller.get() not in _CONFINED or not is_level(name)


def job_visible(params: dict[str, Any]) -> bool:
    """Whether the caller may know of a job with these parameters.

    What kb-api queues is marked (``level``), whatever its parameters name.
    """
    return visible(params.get("project")) and (
        _caller.get() not in _CONFINED or not params.get("level")
    )


class VisibleProjects(ProjectStore):
    """The project registry as the caller may see it."""

    def __init__(self, base: ProjectStore) -> None:
        self.base = base

    def list(self) -> list[Project]:
        return [p for p in self.base.list() if visible(p.slug)]

    def get(self, slug: str) -> Project | None:
        return self.base.get(slug) if visible(slug) else None

    def create(self, name: str, description: str = "", collection_name: str = "") -> Project:
        collection = collection_name if collection_name.strip() else name
        levels = {is_level(_slug(name)), is_level(_slug(collection))}
        if levels != {False} and (levels != {True} or not visible(_slug(name))):
            raise ValueError("names starting with 'kbl_' are reserved")
        return self.base.create(name, description, collection_name)

    def delete(self, slug: str) -> None:
        if not visible(slug):
            raise KeyError(f"Project '{slug}' not found")
        self.base.delete(slug)

    def update_collection_name(self, slug: str, collection_name: str) -> Project:
        if not visible(slug):
            raise KeyError(f"Project '{slug}' not found")
        if is_level(slug) != is_level(_slug(collection_name)):
            raise ValueError("names starting with 'kbl_' are reserved")
        return self.base.update_collection_name(slug, collection_name)

    def ensure_default(self, collection_name: str) -> Project:
        return self.base.ensure_default(collection_name)


class VisibleDocuments(DocumentStore):
    """The document store as the caller may see it: a hidden document is not found."""

    def __init__(self, base: DocumentStore) -> None:
        self.base = base

    @property
    def session_factory(self) -> Any | None:
        """The database's, when the documents are in one."""
        return getattr(self.base, "session_factory", None)

    def hidden(self, doc_id: str) -> bool:
        """Whether a stored document with this full id is kept from the caller."""
        if _caller.get() not in _CONFINED:
            return False
        try:
            manifest = self.base.load_manifest(doc_id)
        except KeyError:
            return False
        return not visible(manifest.get("project"))

    def _require(self, doc_id: str) -> None:
        if self.hidden(doc_id):
            raise KeyError(doc_id)

    @staticmethod
    def _visible(docs: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
        return [d for d in docs if visible(d.get("project"))]

    # ---- reading -------------------------------------------------------------------------

    def list_all(self) -> list[dict[str, Any]]:
        return self._visible(self.base.list_all())

    def export_all(self) -> list[dict[str, Any]]:
        return self._visible(self.base.export_all())

    def load_manifest(self, doc_id: str) -> dict[str, Any]:
        manifest = self.base.load_manifest(doc_id)
        if not visible(manifest.get("project")):
            raise KeyError(doc_id)
        return manifest

    def load_body(self, doc_id: str) -> str:
        self._require(doc_id)
        return self.base.load_body(doc_id)

    def load_source_blob(self, doc_id: str) -> tuple[bytes, str]:
        self._require(doc_id)
        return self.base.load_source_blob(doc_id)

    def find_by_prefix(self, prefix: str) -> str | None:
        found = self.base.find_by_prefix(prefix)
        return None if found is not None and self.hidden(found) else found

    def find_by_source_uri(self, uri: str, project: str | None = None) -> str | None:
        found = self.base.find_by_source_uri(uri, project)
        return None if found is not None and self.hidden(found) else found

    def find_superseding(self, doc_id: str) -> str | None:
        found = self.base.find_superseding(doc_id)
        return None if found is not None and self.hidden(found) else found

    def sha256_exists(self, sha256: str) -> bool:
        return self.base.sha256_exists(sha256) and not self.hidden(sha256)

    # ---- writing -------------------------------------------------------------------------

    def save(self, doc_id: str, *args: Any, **kwargs: Any) -> None:
        self._require(doc_id)
        self.base.save(doc_id, *args, **kwargs)

    def replace(self, doc_id: str, *args: Any, **kwargs: Any) -> None:
        self._require(doc_id)
        self.base.replace(doc_id, *args, **kwargs)

    def update_manifest(self, doc_id: str, **fields: Any) -> None:
        self._require(doc_id)
        self.base.update_manifest(doc_id, **fields)

    def append_event(self, doc_id: str, event: str, detail: str = "") -> None:
        self._require(doc_id)
        self.base.append_event(doc_id, event, detail)

    def delete(self, doc_id: str) -> None:
        self._require(doc_id)
        self.base.delete(doc_id)
