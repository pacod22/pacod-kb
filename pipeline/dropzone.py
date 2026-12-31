"""Dropzone: files placed in KB_DROPZONE (default KB_ROOT/dropzone/) are added to the active
project's shared space through kb-api (pipeline/kb_api_client.py), as the tool ``dropzone``.

A name the space has already becomes a new version of that document: kept as history or not, as
the space's policy says, and the version it was when the content has not changed. Files are moved
once kb-api has answered:

  - dropzone/done/    kb-api took it (it is read in the background: the space's Documents say how)
  - dropzone/failed/  kb-api refused it (why is in the log and the scan's job)

While kb-api cannot be asked, the files stay for the next scan. Nothing is sent while the pipeline
could not move a file afterwards.

Set DROPZONE_INTERVAL_SECS (env) to control the watcher poll interval (default 10).
Set DROPZONE_INTERVAL_SECS=0 to disable the watcher.
"""

from __future__ import annotations

import logging
import os
import shutil
import threading
import time
from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING, Any

from pipeline.kb_api_client import KbApi, KbApiError

if TYPE_CHECKING:
    from pipeline.config import Config

logger = logging.getLogger(__name__)

_STABILITY_SECS = 2

# One scan at a time (the watcher's and the Dashboard's), so that no file is sent twice.
_scan_lock = threading.Lock()


def _is_candidate(path: Path) -> bool:
    """Regular, non-hidden file (skips .DS_Store, editor temp files, ...)."""
    return path.is_file() and not path.name.startswith(".")


def _move_safe(src: Path, dest_dir: Path) -> None:
    """Move *src* to *dest_dir*, appending _N if the name already exists."""
    dest = dest_dir / src.name
    if dest.exists():
        stem, suffix = src.stem, src.suffix
        n = 1
        while dest.exists():
            dest = dest_dir / f"{stem}_{n}{suffix}"
            n += 1
    shutil.move(str(src), str(dest))


def _stable(dropzone_dir: Path) -> list[Path]:
    """The files no one has written to for a moment."""
    now = time.time()
    stable = []
    for file_path in sorted(p for p in dropzone_dir.iterdir() if _is_candidate(p)):
        try:
            mtime = file_path.stat().st_mtime
        except OSError:
            continue
        if now - mtime < _STABILITY_SECS:
            logger.debug("Dropzone: %s is too new — deferring to next scan", file_path.name)
            continue
        stable.append(file_path)
    return stable


def scan_dropzone(
    config: Config,
    kb: KbApi,
    project: str,
    *,
    progress_cb: Callable[[int, int, str], None] | None = None,
) -> list[dict[str, Any]]:
    """One pass over the dropzone: each stable file to *project*'s shared space.

    Returns one result for each file looked at: ``sent`` (with kb-api's ``document``),
    ``refused`` (with the ``error``), or ``waiting``: the file stays, for the next scan, while
    kb-api is still reading its earlier version, and when kb-api could not be asked (the scan
    stops there, and the files after it stay too). A shared space kb-api does not know (yet)
    raises :class:`KbApiError`, and a folder the files could not be moved out of or into
    :class:`PermissionError`, before any file is touched.
    """
    with _scan_lock:
        return _scan(config, kb, project, progress_cb)


def _scan(
    config: Config,
    kb: KbApi,
    project: str,
    progress_cb: Callable[[int, int, str], None] | None,
) -> list[dict[str, Any]]:
    dropzone_dir = config.kb_dropzone_dir
    if not dropzone_dir.exists():
        return []
    stable = _stable(dropzone_dir)
    if not stable:
        return []
    done_dir, failed_dir = config.kb_done_dir, config.kb_failed_dir
    done_dir.mkdir(exist_ok=True)
    failed_dir.mkdir(exist_ok=True)
    # A file that is sent and then cannot be moved would be sent again at every scan.
    stuck = [
        str(folder)
        for folder in (dropzone_dir, done_dir, failed_dir)
        if not os.access(folder, os.W_OK | os.X_OK)
    ]
    if stuck:
        raise PermissionError(
            f"nothing sent: uid {os.getuid()} cannot move files in {', '.join(stuck)}. "
            "Give it the right to write there; make up does (kb-volumes)"
        )
    space = kb.space_of(project)

    results: list[dict[str, Any]] = []
    total = len(stable)
    if progress_cb is not None:
        progress_cb(0, total, "dropzone scan started")
    for idx, file_path in enumerate(stable, start=1):
        try:
            content = file_path.read_bytes()
        except OSError as exc:
            logger.warning("Dropzone: cannot read %s: %s", file_path.name, exc)
            continue
        try:
            taken = kb.add_file(space["id"], file_path.name, content, replace=True)
        except KbApiError as exc:
            if exc.busy:  # its earlier version is being read: this one, at the next scan
                logger.info("Dropzone: %s waits: %s", file_path.name, exc.message)
                results.append({"file": file_path.name, "status": "waiting", "error": exc.message})
            elif not exc.refused:
                logger.warning("Dropzone: %s waits: %s", file_path.name, exc.message)
                results.append({"file": file_path.name, "status": "waiting", "error": exc.message})
                break
            else:
                logger.error("Dropzone: kb-api refused %s: %s", file_path.name, exc.message)
                _move_safe(file_path, failed_dir)
                results.append({"file": file_path.name, "status": "refused", "error": exc.message})
        else:
            logger.info("Dropzone: %s sent to %s (%s)", file_path.name, project, taken["id"])
            _move_safe(file_path, done_dir)
            results.append({"file": file_path.name, "status": "sent", "document": taken["id"]})
        if progress_cb is not None:
            progress_cb(idx, total, f"processed {idx}/{total} files")
    return results


def watch_dropzone_loop(
    config: Config,
    stop_event: threading.Event,
    interval_secs: int,
    on_scan_done: Callable[[list[dict[str, Any]]], None] | None = None,
    on_scan_error: Callable[[str], None] | None = None,
    *,
    kb: Callable[[], KbApi],
    target: Callable[[], str | None],
) -> None:
    """Long-running daemon loop: scan dropzone every *interval_secs* seconds.

    *target* is called before each scan and returns the project to add to, so a project switch
    made after startup is honoured; ``None`` skips the scan. *kb* gives the way to kb-api
    (:meth:`KbApi.from_env`), asked again on each scan, so a key set later is taken.

    *on_scan_done* is called with the result list after each scan that sent or refused a file
    (one where every file waits records nothing: the log says it, every *interval_secs*);
    *on_scan_error* with the error when a scan cannot start (no key, no space, kb-api not
    answering), once until it changes or a scan starts again. Both are optional.
    """
    logger.info(
        "Dropzone watcher started (interval=%ds, dir=%s)",
        interval_secs,
        config.kb_dropzone_dir,
    )
    told: str | None = None  # the error last recorded

    def failed(error: str) -> None:
        nonlocal told
        if on_scan_error is not None and error != told:
            on_scan_error(error)
        told = error

    while not stop_event.wait(interval_secs):
        dz = config.kb_dropzone_dir
        if not dz.exists() or not any(_is_candidate(p) for p in dz.iterdir()):
            continue
        project = target()
        if project is None:
            logger.debug("Dropzone: skipping scan — no project to add to")
            continue
        try:
            results = scan_dropzone(config, kb(), project)
        except KbApiError as exc:
            logger.warning("Dropzone: nothing sent: %s", exc.message)
            failed(exc.message)
            continue
        except Exception as exc:
            logger.error("Dropzone watcher error: %s", exc)
            failed(str(exc))
            continue
        told = None
        if on_scan_done is not None and any(r["status"] != "waiting" for r in results):
            on_scan_done(results)
    logger.info("Dropzone watcher stopped")
