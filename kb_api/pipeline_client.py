"""The pipeline, where the documents are: called with the key that alone reaches levels."""

from __future__ import annotations

import logging
import secrets
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import asdict, dataclass, field
from typing import Any, BinaryIO
from urllib.parse import quote

import httpx

from kb_api.errors import Refused, unavailable

logger = logging.getLogger(__name__)

# How long the list of shared projects is believed.
_SHARED_FOR_SECS = 60.0
# So many documents can be named for one target of a search.
_IDS_MAX = 10_000
# How long a web page may take.
_PAGE_SECS = 60.0
# How long recording a step may take: the answer it logs is waiting.
_RECORD_SECS = 3.0
# How long moving a collection may take: every point is copied.
_MOVE_SECS = 900.0


@dataclass(frozen=True)
class ReadingOptions:
    """How the pipeline reads a document beyond its defaults: the options its sender chose, a
    replaced one's history kept (as the space's policy has it), and a document of no name the
    first version takes the place of (*supersedes*)."""

    doc_type: str | None = None
    llm_convert: bool | None = None
    validate_language: bool | None = None
    trusted: bool = False
    json_convert: bool | None = None
    keep_history: bool = False
    supersedes: str = ""
    vectors: bool = True  # False: indexed for keyword search alone, with no vectors

    def fields(self) -> dict[str, Any]:
        out: dict[str, Any] = {}
        if not self.vectors:
            out["vectors"] = False
        if self.keep_history:
            out["keep_history"] = True
        if self.doc_type is not None:
            out["doc_type"] = self.doc_type
        if self.trusted:
            out["trusted"] = True
        if self.json_convert is not None:
            out["json_convert"] = self.json_convert
        if self.llm_convert is not None:
            out["llm_convert"] = self.llm_convert
        if self.validate_language is not None:
            out["validate_language"] = self.validate_language
        if self.supersedes:
            out["supersedes"] = self.supersedes
        return out


def _collection_path(collection: str, *rest: str) -> str:
    return "/".join(["/qdrant/collections", *(quote(p, safe="") for p in (collection, *rest))])


def _form_value(value: Any) -> str:
    """A form field as the pipeline's form reads it."""
    return str(value).lower() if isinstance(value, bool) else str(value)


class PipelineRefused(Exception):  # noqa: N818 - an answer
    """The pipeline answered *status*."""

    def __init__(self, status: int, detail: str) -> None:
        super().__init__(f"the pipeline answered {status}: {detail}")
        self.status, self.detail = status, detail


class Pipeline:
    def __init__(
        self, url: str, secret: str, *, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self.http = httpx.AsyncClient(
            base_url=url, headers={"X-API-Key": secret}, timeout=120.0, transport=transport
        )
        self._shared: tuple[float, list[str]] | None = None

    async def aclose(self) -> None:
        await self.http.aclose()

    async def _call(
        self,
        method: str,
        path: str,
        *,
        actor: str | None = None,
        run: Run | None = None,
        **kwargs: Any,
    ) -> Any:
        headers = {"X-KB-Actor": actor} if actor else {}
        if run is not None:  # the run of the log a search is a step of
            headers.update({"X-KB-Run": run.id, "X-KB-Run-Kind": run.kind})
        try:
            r = await self.http.request(method, path, headers=headers, **kwargs)
        except httpx.HTTPError as exc:
            logger.warning("The pipeline cannot be reached: %s", type(exc).__name__)
            raise unavailable("The document store") from exc
        if r.is_success:
            return r.json()
        raise PipelineRefused(r.status_code, _detail(r))

    # ---- spaces --------------------------------------------------------------------------

    async def make_project(self, project: str, collection: str = "") -> None:
        """Make sure *project* exists; new, its collection is *collection* (blank: named as
        the project)."""
        body = {"name": project, **({"collection_name": collection} if collection else {})}
        try:
            await self._call("POST", "/projects", json=body)
        except PipelineRefused as exc:
            if exc.status != 400 or project not in await self._projects():
                raise

    async def collections(self) -> dict[str, str]:
        """Each project's collection, by the project."""
        answer = await self._call("GET", "/projects")
        return {str(p["slug"]): str(p["collection_name"]) for p in answer["projects"]}

    async def move_collection(self, project: str, collection: str) -> None:
        """*project*'s collection under the name *collection*, its points copied over; 409
        while the pipeline is busy."""
        await self._call(
            "POST", f"/projects/{project}/collection", json={"collection_name": collection},
            timeout=_MOVE_SECS,
        )

    async def _projects(self) -> list[str]:
        answer = await self._call("GET", "/projects")
        return [str(p["slug"]) for p in answer["projects"]]

    async def shared_project_list(self) -> list[dict[str, Any]]:
        """The projects that are no level's, as the pipeline tells of them: ``slug``, ``name``
        and ``doc_count`` (every version of every document)."""
        answer = await self._call("GET", "/projects")
        return [p for p in answer["projects"] if not str(p["slug"]).startswith("kbl_")]

    async def manifests(self, project: str) -> list[dict[str, Any]] | None:
        """What the pipeline keeps of each document of *project*, each version too; None: the
        project is gone."""
        try:
            answer = await self._call("GET", "/documents", params={"project": project})
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return list(answer["documents"])

    async def shared_projects(self) -> list[str]:
        """The projects that are no level's."""
        at = time.monotonic()
        if self._shared is None or at - self._shared[0] > _SHARED_FOR_SECS:
            names = await self._projects()
            self._shared = (at, [n for n in names if not n.startswith("kbl_")])
        return self._shared[1]

    async def erase_project(self, project: str) -> str | None:
        """Remove a project and everything kept about it: the job's id; None: it is gone."""
        try:
            answer = await self._call("POST", f"/projects/{project}/erase")
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return str(answer["job_id"])

    # ---- the spaces' collections, for kb's administrators (kb_api/vector_collections.py) ---------

    async def held_collections(self) -> list[dict[str, Any]]:
        """Every collection kb keeps, the levels' too: ``name``, ``points``,
        ``indexed_vectors`` and the ``project`` that owns it."""
        answer = await self._call("GET", "/qdrant/collections")
        return list(answer["collections"])

    async def read_collection(
        self, collection: str, *rest: str, params: dict[str, Any] | None = None
    ) -> Any:
        """``GET /qdrant/collections/{collection}/{rest…}``; None when there is no such thing."""
        try:
            return await self._call("GET", _collection_path(collection, *rest), params=params)
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise

    async def search_collection(self, collection: str, body: dict[str, Any]) -> Any:
        return await self._call("POST", _collection_path(collection, "search"), json=body)

    @asynccontextmanager
    async def export_collection(
        self, collection: str, params: dict[str, Any]
    ) -> AsyncIterator[httpx.Response]:
        """The collection's points as the pipeline writes them, to be read in pieces."""
        try:
            async with self.http.stream(
                "GET", _collection_path(collection, "export"), params=params
            ) as r:
                if not r.is_success:
                    await r.aread()
                    raise PipelineRefused(r.status_code, _detail(r))
                yield r
        except httpx.HTTPError as exc:
            raise unavailable("The document store") from exc

    # ---- documents -----------------------------------------------------------------------

    async def send_file(
        self,
        project: str,
        external_id: str,
        name: str,
        file: BinaryIO,
        *,
        no_ai: bool,
        actor: str,
        reading: ReadingOptions | None = None,
    ) -> tuple[str, str]:
        """Ingest a file: the job's id and the document's (as queued: the job's result says
        which it became). *reading*: as the space's policy has it read."""
        form = {"project": project, "external_id": external_id, "no_ai": str(no_ai).lower()}
        if reading is not None:
            form.update({k: _form_value(v) for k, v in reading.fields().items()})
        answer = await self._call(
            "POST", "/ingest/file", files={"file": (name, file)}, data=form, actor=actor
        )
        return str(answer["job_id"]), str(answer["doc_id"])

    async def send_url(
        self,
        project: str,
        external_id: str,
        url: str,
        *,
        no_ai: bool,
        actor: str,
        reading: ReadingOptions | None = None,
    ) -> tuple[str, str]:
        """Ingest a web page, fetched from public addresses only."""
        body: dict[str, Any] = {
            "url": url,
            "project": project,
            "external_id": external_id,
            "no_ai": no_ai,
            "public_only": True,
            **(reading.fields() if reading is not None else {}),
        }
        answer = await self._call("POST", "/ingest/url", json=body, actor=actor)
        return str(answer["job_id"]), str(answer["doc_id"])

    async def send_text(
        self, project: str, external_id: str, title: str, text: str
    ) -> tuple[str, str]:
        """Ingest a short text: the job's id and the document's."""
        body = {"project": project, "external_id": external_id, "title": title, "text": text}
        answer = await self._call("POST", "/ingest/text", json=body)
        return str(answer["job_id"]), str(answer["doc_id"])

    async def reading_turn(
        self, body: dict[str, Any], *, actor: str
    ) -> tuple[str, dict[str, Any]]:
        """Have a turn of the reader done (kb_api/extracting.py): the job's id, and the version
        of the reader it runs with what of it kb-api applies (``agent``)."""
        answer = await self._call("POST", "/reading/turn", json=body, actor=actor)
        agent = answer.get("agent")
        return str(answer["job_id"]), agent if isinstance(agent, dict) else {}

    async def copy_document(
        self, project: str, doc_id: str, to_project: str, external_id: str
    ) -> tuple[str, str]:
        """Copy a document into another project: the job's id and the copy's."""
        answer = await self._call(
            "POST",
            f"/documents/{doc_id}/copy",
            params={"project": project},
            json={"project": to_project, "external_id": external_id},
        )
        return str(answer["job_id"]), str(answer["doc_id"])

    async def document(self, project: str, doc_id: str) -> dict[str, Any] | None:
        """``manifest`` and ``body``; None when the pipeline does not have it."""
        try:
            answer: dict[str, Any] = await self._call(
                "GET", f"/documents/{doc_id}", params={"project": project}
            )
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return answer

    async def find(self, project: str, external_id: str) -> str | None:
        """The document's id, for one whose ingest was accepted without our hearing of it."""
        try:
            answer = await self._call("GET", "/documents", params={"project": project})
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        # The current version: a document kept with its history has superseded ones too.
        ids = [
            d["doc_id"]
            for d in answer["documents"]
            if d.get("external_id") == external_id and not d.get("valid_until")
        ]
        return str(ids[0]) if ids else None

    @asynccontextmanager
    async def download(
        self, project: str, doc_id: str, kind: str
    ) -> AsyncIterator[httpx.Response]:
        """The original file or its Markdown, to be read in pieces."""
        path = f"/documents/{doc_id}/download/{kind}"
        try:
            async with self.http.stream("GET", path, params={"project": project}) as r:
                if not r.is_success:
                    await r.aread()
                    raise PipelineRefused(r.status_code, _detail(r))
                yield r
        except httpx.HTTPError as exc:
            raise unavailable("The document store") from exc

    async def erase_document(self, project: str, doc_id: str) -> str | None:
        """Remove a document and its traces: the job's id; None: its project is gone."""
        try:
            answer = await self._call(
                "POST", f"/documents/{doc_id}/erase", params={"project": project}
            )
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return str(answer["job_id"])

    async def search(
        self,
        query: str,
        projects: list[str],
        top_k: int,
        *,
        actor: str,
        only: dict[str, list[str]] | None = None,
        for_ai: bool = False,
        within_secs: float | None = None,
        run: Run | None = None,
        keyword: bool = True,
    ) -> list[dict[str, Any]]:
        """The passages that mean something like *query*.

        *only*: a project's documents to look in, by the pipeline's ids. *for_ai*: the passages
        are marked as what they are, so that they are not taken for instructions. *keyword*
        False: the vector store alone, each passage's ``score`` its similarity to *query*."""
        targets: list[dict[str, Any]] = []
        for project in projects:
            ids = None if only is None else only[project]
            if ids is None:
                targets.append({"project": project})
                continue
            for start in range(0, len(ids), _IDS_MAX):  # several targets of a project add up
                targets.append({"project": project, "doc_ids": ids[start : start + _IDS_MAX]})
        body = {"query": query, "top_k": top_k, "wrap_untrusted": for_ai, "targets": targets}
        if not keyword:
            body["keyword"] = False
        limit = {} if within_secs is None else {"timeout": within_secs}
        answer = await self._call("POST", "/query", json=body, actor=actor, run=run, **limit)
        results: list[dict[str, Any]] = answer["results"]
        return results

    async def look_at(self, url: str) -> list[str]:
        """The paragraphs of a web page, as it is now."""
        answer = await self._call("POST", "/web/check", json={"url": url}, timeout=_PAGE_SECS)
        return [str(p) for p in answer["paragraphs"]]

    # ---- jobs ------------------------------------------------------------------------------

    async def job(self, job_id: str) -> dict[str, Any] | None:
        """A job; None when the pipeline no longer knows it (it was restarted)."""
        try:
            answer: dict[str, Any] = await self._call("GET", f"/jobs/{job_id}")
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return answer

    async def restart_job(self, job_id: str) -> str | None:
        """Have a document's job run again, from the copy of the file it kept: the new job's
        id; None when the pipeline no longer keeps the job or its copy."""
        try:
            answer = await self._call("POST", f"/jobs/{job_id}/restart")
        except PipelineRefused as exc:
            # 400: a job of the time before copies were kept.
            if exc.status in (400, 404):
                return None
            raise
        return str(answer["job_id"])

    async def forget_job(self, job_id: str) -> None:
        """Remove a finished job's record, and the copy of the upload kept with it."""
        try:
            await self._call("DELETE", f"/jobs/{job_id}")
        except (PipelineRefused, Refused) as exc:
            logger.info("Job %s stays in the pipeline's list: %s", job_id, exc)

    async def erase_person(self, sub: str) -> None:
        await self._call("POST", f"/people/{sub}/erase")

    # ---- the log of AI, search and tool requests (pipeline/tracing.py) ----------------------

    async def record(self, run: Run, steps: list[dict[str, Any]], *, finish: bool = False) -> None:
        """Add kb-api's steps to *run*. Best effort: the log never holds up what it logs."""
        body = {"run": run.given(), "steps": steps, "finish": finish}
        try:
            await self._call("POST", "/traces/steps", json=body, timeout=_RECORD_SECS)
        except (PipelineRefused, Refused) as exc:
            logger.info("A step of run %s was not logged: %s", run.id, exc)

    async def erase_traces(self, project: str, external_ids: list[str]) -> None:
        """Blank what the log holds of entries or files the pipeline has no document of."""
        body = {"project": project, "external_ids": external_ids}
        await self._call("POST", "/traces/erase", json=body)

    async def traces(self, params: dict[str, Any]) -> dict[str, Any]:
        answer: dict[str, Any] = await self._call("GET", "/traces", params=params)
        return answer

    async def trace(self, run_id: str, step_id: int | None = None) -> dict[str, Any] | None:
        path = f"/traces/{run_id}" + ("" if step_id is None else f"/steps/{step_id}")
        try:
            answer: dict[str, Any] = await self._call("GET", path)
        except PipelineRefused as exc:
            if exc.status == 404:
                return None
            raise
        return answer


@dataclass
class Run:
    """A run of the pipeline's log that kb-api begins: an AI agent's call of a tool, a person's
    search, a reading for entries (its id is the extraction's)."""

    id: str
    kind: str
    title: str = ""
    project: str | None = None
    doc_id: str | None = None
    actor: str | None = None
    agent: str | None = None
    refs: list[dict[str, str]] = field(default_factory=list)
    duration_ms: int = 0

    @classmethod
    def new(cls, prefix: str, kind: str, **kw: Any) -> Run:
        return cls(id=f"{prefix}_{secrets.token_hex(10)}", kind=kind, **kw)

    def given(self) -> dict[str, Any]:
        out = {k: v for k, v in asdict(self).items() if v not in (None, "", [], 0)}
        out["title"] = self.title[:300]
        return out


def _detail(r: httpx.Response) -> str:
    try:
        body = r.json()
    except ValueError:
        return ""
    detail = body.get("detail") if isinstance(body, dict) else None
    return detail if isinstance(detail, str) else ""
