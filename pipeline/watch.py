"""Watch mode: the web sources of KB_ROOT/watch.json, read again through kb-api
(pipeline/kb_api_client.py) as the tool ``watch``.

Each source is a web page of the project's shared space. Reading it again makes a new version
when the page changed, kept as history or not as the space's policy says, and keeps the version
it was when it did not. A page that went back to an earlier text becomes a new version with that
text. A new version held for review, or with no text, does not take the place of the one before
in searches.

watch.json::

    [{"url": "https://example.com/policy", "doc_type": "web_page", "label": "Policy"}]

``doc_type`` is sent where the space's policy offers the reading options.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Callable
from pathlib import Path
from typing import Any

from pipeline.kb_api_client import SETTLED, KbApi, KbApiError

logger = logging.getLogger(__name__)


def watch_sources(
    watch_file: Path,
    kb: KbApi,
    project: str,
    *,
    within: float | None = None,
    progress_cb: Callable[[int, int, str], None] | None = None,
) -> list[dict[str, Any]]:
    """One pass over the sources of *watch_file*, each read again into *project*'s shared space.

    *within*: how long to wait for each page to be read, for its outcome; ``None`` does not
    wait (a pipeline job, which would keep the readings it waits for from running). Returns one
    result for each source: ``new``, ``unchanged``, ``updated``, ``review`` or ``error`` once
    read; ``sent`` without waiting, or still being read after *within*; ``waiting`` while kb-api
    is still reading the page from before, and when kb-api could not be asked (the pass stops
    there).
    """
    if not watch_file.exists():
        logger.warning("Watch file not found: %s", watch_file)
        return []
    sources: list[dict[str, Any]] = json.loads(watch_file.read_text(encoding="utf-8"))
    space = kb.space_of(project)
    offered = bool(space.get("reading_options"))
    before = {str(d["id"]): str(d.get("doc_id") or "") for d in kb.documents(space["id"])}

    results: list[dict[str, Any]] = []
    total = len(sources)
    if progress_cb is not None:
        progress_cb(0, total, "watch started")
    for idx, entry in enumerate(sources, start=1):
        url: str = entry["url"]
        label: str = entry.get("label", url)
        options = {"doc_type": entry.get("doc_type", "web_page")} if offered else {}
        logger.info("Checking %s (%s)", label, url)
        try:
            taken = kb.add_page(space["id"], url, replace=True, options=options)
        except KbApiError as exc:
            if exc.busy:  # the page is being read: the next run reads it again
                logger.info("Watch: %s waits: %s", label, exc.message)
                results.append({"url": url, "label": label, "status": "waiting",
                                "error": exc.message})  # fmt: skip
            elif not exc.refused:
                logger.warning("Watch: kb-api cannot be asked: %s", exc.message)
                results.append({"url": url, "label": label, "status": "waiting",
                                "error": exc.message})  # fmt: skip
                break
            else:
                logger.error("Watch: kb-api refused %s: %s", url, exc.message)
                results.append({"url": url, "label": label, "status": "error",
                                "error": exc.message})  # fmt: skip
        else:
            document = str(taken["id"])
            result = {"url": url, "label": label, "document": document}
            result.update(_outcome(kb, document, before.get(document), within))
            logger.info("Watch: %s %s", label, result["status"])
            results.append(result)
        if progress_cb is not None:
            progress_cb(idx, total, f"checked {idx}/{total} sources")
    return results


def _outcome(
    kb: KbApi, document: str, prior: str | None, within: float | None
) -> dict[str, Any]:
    """What became of a source sent again: *prior* is the version it held before (None: it
    was not there)."""
    if within is None:
        return {"status": "sent"}
    doc = kb.wait(document, within=within)
    doc_id = str(doc.get("doc_id") or "")
    if doc["status"] not in SETTLED:
        return {"status": "sent"}
    if doc["status"] == "failed":
        return {"status": "error", "error": doc.get("error") or "it could not be read"}
    if doc["status"] == "held":
        return {"status": "review", "doc_id": doc_id[:8]}
    if prior is None:
        return {"status": "new", "doc_id": doc_id[:8]}
    if prior == doc_id:
        return {"status": "unchanged", "doc_id": doc_id[:8]}
    return {"status": "updated", "prior_doc_id": prior[:8], "new_doc_id": doc_id[:8]}
