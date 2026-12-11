"""Passing on a file from the pipeline."""

from __future__ import annotations

from collections.abc import AsyncIterator

import httpx
from fastapi.responses import StreamingResponse

from kb_api.db import Document, Space
from kb_api.errors import not_found
from kb_api.pipeline_client import Pipeline, PipelineRefused


async def download(
    pipeline: Pipeline, doc: Document, space: Space, kind: str
) -> StreamingResponse:
    """*kind*: ``original`` (as it was added) or ``markdown`` (as it was read)."""
    if kind not in ("original", "markdown") or not doc.doc_id or doc.status == "erasing":
        raise not_found()
    opened = pipeline.download(space.project, doc.doc_id, kind)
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
