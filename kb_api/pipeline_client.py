"""The pipeline, where the documents are: called with the key that alone reaches levels."""

from __future__ import annotations

import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any, BinaryIO

import httpx

from kb_api.errors import Refused, unavailable

logger = logging.getLogger(__name__)

# How long the list of shared projects is believed.
_SHARED_FOR_SECS = 60.0
# So many documents can be named for one target of a search.
_IDS_MAX = 10_000
# How long a web page may take.
_PAGE_SECS = 60.0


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
        self, method: str, path: str, *, actor: str | None = None, **kwargs: Any
    ) -> Any:
        headers = {"X-KB-Actor": actor} if actor else {}
        try:
            r = await self.http.request(method, path, headers=headers, **kwargs)
        except httpx.HTTPError as exc:
            logger.warning("The pipeline cannot be reached: %s", type(exc).__name__)
            raise unavailable("The document store") from exc
        if r.is_success:
            return r.json()
        raise PipelineRefused(r.status_code, _detail(r))

    # ---- spaces --------------------------------------------------------------------------

    async def make_project(self, project: str) -> None:
        """Make sure *project* exists."""
        try:
            await self._call("POST", "/projects", json={"name": project})
        except PipelineRefused as exc:
            if exc.status != 400 or project not in await self._projects():
                raise

    async def _projects(self) -> list[str]:
        answer = await self._call("GET", "/projects")
        return [str(p["slug"]) for p in answer["projects"]]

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
    ) -> tuple[str, str]:
        """Ingest a file: the job's id and the document's."""
        form = {"project": project, "external_id": external_id, "no_ai": str(no_ai).lower()}
        answer = await self._call(
            "POST", "/ingest/file", files={"file": (name, file)}, data=form, actor=actor
        )
        return str(answer["job_id"]), str(answer["doc_id"])

    async def send_url(
        self, project: str, external_id: str, url: str, *, no_ai: bool, actor: str
    ) -> tuple[str, str]:
        """Ingest a web page, fetched from public addresses only."""
        body = {
            "url": url,
            "project": project,
            "external_id": external_id,
            "no_ai": no_ai,
            "public_only": True,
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

    async def extract(self, body: dict[str, Any], *, actor: str) -> str:
        """Have a round of finding the entries in a document done: the job's id."""
        answer = await self._call("POST", "/extract", json=body, actor=actor)
        return str(answer["job_id"])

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
        ids = [d["doc_id"] for d in answer["documents"] if d.get("external_id") == external_id]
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
    ) -> list[dict[str, Any]]:
        """The passages that mean something like *query*.

        *only*: a project's documents to look in, by the pipeline's ids. *for_ai*: the passages
        are marked as what they are, so that they are not taken for instructions."""
        targets: list[dict[str, Any]] = []
        for project in projects:
            ids = None if only is None else only[project]
            if ids is None:
                targets.append({"project": project})
                continue
            for start in range(0, len(ids), _IDS_MAX):  # several targets of a project add up
                targets.append({"project": project, "doc_ids": ids[start : start + _IDS_MAX]})
        body = {"query": query, "top_k": top_k, "wrap_untrusted": for_ai, "targets": targets}
        limit = {} if within_secs is None else {"timeout": within_secs}
        answer = await self._call("POST", "/query", json=body, actor=actor, **limit)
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

    async def forget_job(self, job_id: str) -> None:
        """Remove a finished job's record, and the copy of the upload kept with it."""
        try:
            await self._call("DELETE", f"/jobs/{job_id}")
        except (PipelineRefused, Refused) as exc:
            logger.info("Job %s stays in the pipeline's list: %s", job_id, exc)

    async def erase_person(self, sub: str) -> None:
        await self._call("POST", f"/people/{sub}/erase")


def _detail(r: httpx.Response) -> str:
    try:
        body = r.json()
    except ValueError:
        return ""
    detail = body.get("detail") if isinstance(body, dict) else None
    return detail if isinstance(detail, str) else ""
