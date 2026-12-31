"""The dropzone and URL watches through kb-api (pipeline/dropzone.py, pipeline/watch.py): against
kb-api and the pipeline as they run together (tests/levels_support.py)."""

from __future__ import annotations

import json
import os
import threading
import time
from pathlib import Path
from typing import Any

import pytest

from kb_api import worker as worker_module
from pipeline import kb_api_client as client_module
from pipeline.dropzone import scan_dropzone, watch_dropzone_loop
from pipeline.kb_api_client import KbApi, KbApiError
from pipeline.watch import watch_sources
from tests.levels_support import OPERATOR_KEY, Levels

PAGE = "<html><title>Policy</title><body><p>The {} text of the policy.</p></body></html>"


@pytest.fixture()
def shared(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> Levels:
    monkeypatch.setattr(worker_module, "SHARED_EVERY_SECS", 0.0)
    monkeypatch.setattr(worker_module, "SHARED_ALL_EVERY_SECS", 0.0)
    monkeypatch.setattr(client_module, "_sleep", lambda _secs: levels.settle())
    levels.settle()
    return levels


@pytest.fixture()
def web(monkeypatch: pytest.MonkeyPatch) -> dict[str, str]:
    """The web as the pipeline reads it: each address's text, which a test may change."""
    pages = {"https://example.com/policy": "first", "https://example.com/rules": "first"}

    def fetch(url: str, **_: Any) -> bytes:
        return PAGE.format(pages[url]).encode()

    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", fetch)
    return pages


def kb(levels: Levels, tool: str) -> KbApi:
    return KbApi(tool, "http://testserver", OPERATOR_KEY, client=levels.client)


def _dropped(levels: Levels, name: str, text: str) -> Path:
    """A file put into the dropzone a while ago (a scan leaves the newest for the next)."""
    zone = levels.kb.config.kb_dropzone_dir
    zone.mkdir(parents=True, exist_ok=True)
    path = zone / name
    path.write_text(f"# {name}\n\n{text}\n")
    then = time.time() - 60
    os.utime(path, (then, then))
    return path


def _in_space(levels: Levels, project: str = "alpha") -> dict[str, dict[str, Any]]:
    api = kb(levels, "cli")
    return {d["name"]: d for d in api.documents(api.space_of(project)["id"])}


def _manifests(levels: Levels, project: str = "alpha") -> dict[str, dict[str, Any]]:
    answer = levels.kb.get("/documents", project=project).json()["documents"]
    return {str(m["doc_id"]): m for m in answer}


# ---- the dropzone ----------------------------------------------------------------------------


def test_the_dropzone_sends_its_files_to_kb_api(shared: Levels) -> None:
    config = shared.kb.config
    _dropped(shared, "a.md", "First words.")
    _dropped(shared, ".hidden", "Never sent.")
    seen: list[str] = []
    results = scan_dropzone(config, kb(shared, "dropzone"), "alpha",
                            progress_cb=lambda _i, _n, said: seen.append(said))  # fmt: skip
    assert [(r["file"], r["status"]) for r in results] == [("a.md", "sent")]
    assert seen == ["dropzone scan started", "processed 1/1 files"]
    assert (config.kb_done_dir / "a.md").exists() and (config.kb_dropzone_dir / ".hidden").exists()
    shared.settle()
    first = _in_space(shared)["a.md"]
    assert (first["status"], first["added_by"]["sub"]) == ("ok", "op_dropzone")

    # The same name again: a new version of it, the one before kept as history.
    _dropped(shared, "a.md", "Second words.")
    assert [r["status"] for r in scan_dropzone(config, kb(shared, "dropzone"), "alpha")] == ["sent"]
    assert (config.kb_done_dir / "a_1.md").exists()
    shared.settle()
    second = _in_space(shared)["a.md"]
    assert second["id"] == first["id"] and second["doc_id"] != first["doc_id"]
    assert _manifests(shared)[first["doc_id"]]["valid_until"] is not None


def test_a_new_version_of_a_file_still_being_read_waits_for_it(shared: Levels) -> None:
    config = shared.kb.config
    _dropped(shared, "a.md", "First words.")
    _dropped(shared, "b.md", "Other words.")
    scan_dropzone(config, kb(shared, "dropzone"), "alpha")  # not read yet: no settle
    _dropped(shared, "a.md", "Second words.")
    _dropped(shared, "c.md", "More words.")
    results = scan_dropzone(config, kb(shared, "dropzone"), "alpha")
    # kb-api is busy with a.md alone: it waits, and the files after it are sent.
    assert [(r["file"], r["status"]) for r in results] == [("a.md", "waiting"), ("c.md", "sent")]
    assert (config.kb_dropzone_dir / "a.md").exists()
    assert not any(config.kb_failed_dir.iterdir())
    shared.settle()
    assert [r["status"] for r in scan_dropzone(config, kb(shared, "dropzone"), "alpha")] == ["sent"]
    shared.settle()
    assert _in_space(shared)["a.md"]["status"] == "ok"


def test_what_kb_api_refuses_fails_and_what_it_cannot_take_waits(
    shared: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    config = shared.kb.config
    for name in ("a.md", "b.md", "c.md"):
        _dropped(shared, name, "Words.")
    answers = iter([KbApiError(422, "bad", "Not this one."), KbApiError(0, "unreachable", "Down.")])

    def add_file(*_a: Any, **_k: Any) -> dict[str, Any]:
        raise next(answers)

    api = kb(shared, "dropzone")
    monkeypatch.setattr(api, "add_file", add_file)
    results = scan_dropzone(config, api, "alpha")
    assert [(r["file"], r["status"]) for r in results] == [("a.md", "refused"), ("b.md", "waiting")]
    assert (config.kb_failed_dir / "a.md").exists()
    assert (config.kb_dropzone_dir / "b.md").exists() and (config.kb_dropzone_dir / "c.md").exists()

    # A project kb-api has no space for: nothing is touched.
    with pytest.raises(KbApiError) as told:
        scan_dropzone(config, kb(shared, "dropzone"), "nowhere")
    assert told.value.code == "no_space"
    assert {p.name for p in config.kb_dropzone_dir.iterdir() if p.is_file()} == {"b.md", "c.md"}


@pytest.mark.skipif(os.getuid() == 0, reason="root may write in every folder")
@pytest.mark.parametrize("folder", ["kb_dropzone_dir", "kb_done_dir", "kb_failed_dir"])
def test_nothing_is_sent_that_could_not_be_moved(
    shared: Levels, monkeypatch: pytest.MonkeyPatch, folder: str
) -> None:
    config = shared.kb.config
    file = _dropped(shared, "a.md", "Words.")
    api = kb(shared, "dropzone")
    sent: list[Any] = []
    monkeypatch.setattr(api, "add_file", lambda *a, **_k: sent.append(a))
    errors: list[str] = []
    closed: Path = getattr(config, folder)
    closed.mkdir(exist_ok=True)
    closed.chmod(0o555)
    try:
        with pytest.raises(PermissionError, match=str(closed)):
            scan_dropzone(config, api, "alpha")
        # The watcher, which scans again and again, says it once.
        watch_dropzone_loop(config, _Ticks(3), 0, None, errors.append,
                            kb=lambda: api, target=lambda: "alpha")  # fmt: skip
    finally:
        closed.chmod(0o755)
    assert sent == [] and file.exists()
    assert len(errors) == 1 and str(closed) in errors[0]


class _Ticks(threading.Event):
    """A stop event that lets the watcher scan *n* times, at once."""

    def __init__(self, n: int) -> None:
        super().__init__()
        self.left = n

    def wait(self, timeout: float | None = None) -> bool:
        self.left -= 1
        return self.left < 0


def test_the_watcher_records_what_changed_and_an_error_once(
    shared: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    config = shared.kb.config
    _dropped(shared, "a.md", "First words.")
    scan_dropzone(config, kb(shared, "dropzone"), "alpha")  # not read yet: no settle
    _dropped(shared, "a.md", "Second words.")
    done: list[list[dict[str, Any]]] = []
    errors: list[str] = []

    def run(n: int, api: Any) -> None:
        watch_dropzone_loop(config, _Ticks(n), 0, done.append, errors.append,
                            kb=lambda: api, target=lambda: "alpha")  # fmt: skip

    run(3, kb(shared, "dropzone"))  # a.md waits each time: nothing to record
    assert (done, errors) == ([], [])

    down = KbApi("dropzone", "http://kb-api.invalid", OPERATOR_KEY, client=None)
    monkeypatch.setattr(down, "space_of", lambda _p: (_ for _ in ()).throw(
        KbApiError(0, "unreachable", "kb-api cannot be reached")))  # fmt: skip
    run(3, down)
    assert errors == ["kb-api cannot be reached"]

    shared.settle()
    run(1, kb(shared, "dropzone"))
    assert [[r["status"] for r in d] for d in done] == [["sent"]]


# ---- URL watches -------------------------------------------------------------------------------


def _watch_file(tmp_path: Path, *urls: str) -> Path:
    path = tmp_path / "watch.json"
    sources = [{"url": u, "doc_type": "web_page", "label": u.rsplit("/", 1)[-1]} for u in urls]
    path.write_text(json.dumps(sources))
    return path


def test_watched_pages_are_read_again_through_kb_api(
    shared: Levels, web: dict[str, str], tmp_path: Path
) -> None:
    policy, rules = "https://example.com/policy", "https://example.com/rules"
    wf = _watch_file(tmp_path, policy, rules)
    api = kb(shared, "watch")
    first = watch_sources(wf, api, "alpha", within=60.0)
    assert [(r["label"], r["status"]) for r in first] == [("policy", "new"), ("rules", "new")]
    assert _in_space(shared)[policy]["added_by"]["sub"] == "op_watch"

    web[policy] = "second"
    again = watch_sources(wf, api, "alpha", within=60.0)
    outcome = [(r["label"], r["status"]) for r in again]
    assert outcome == [("policy", "updated"), ("rules", "unchanged")]
    old = next(m for d, m in _manifests(shared).items() if d.startswith(first[0]["doc_id"]))
    assert old["valid_until"] is not None  # the space keeps history

    # Back to the first text: a new version with it, nothing reinstated.
    web[policy] = "first"
    back = watch_sources(wf, api, "alpha", within=60.0)
    assert [r["status"] for r in back] == ["updated", "unchanged"]
    current = _in_space(shared)[policy]["doc_id"]
    assert current[:8] not in (first[0]["doc_id"], again[0]["new_doc_id"])
    assert _manifests(shared)[current]["valid_until"] is None

    # A pipeline job does not wait for what it sends: the readings are jobs of its queue too.
    web[rules] = "second"
    sent = watch_sources(wf, api, "alpha")
    assert [r["status"] for r in sent] == ["sent", "sent"]
    shared.settle()
    assert len({d["id"] for d in _in_space(shared).values()}) == 2


def test_a_watch_says_what_failed(
    shared: Levels, web: dict[str, str], tmp_path: Path
) -> None:
    wf = _watch_file(tmp_path, "https://example.com/policy", "ftp://example.com/file")
    results = watch_sources(wf, kb(shared, "watch"), "alpha", within=60.0)
    assert [r["status"] for r in results] == ["new", "error"]
    assert results[1]["error"] == "That is not a web address."


# ---- the pipeline's runs, as the Dashboard starts them -------------------------------------


def test_the_pipelines_runs_go_through_kb_api(
    shared: Levels, web: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    real = KbApi.__dict__["from_env"]
    monkeypatch.setattr(KbApi, "from_env", classmethod(lambda _cls, tool: kb(shared, tool)))
    _dropped(shared, "run.md", "Words.")
    (shared.kb.config.kb_root / "watch.json").write_text(
        json.dumps([{"url": "https://example.com/policy", "label": "policy"}])
    )
    scan = shared.kb.result(shared.kb.post("/dropzone/scan"))
    assert (scan["sent"], [f["status"] for f in scan["files"]]) == (1, ["sent"]), scan
    watched = shared.kb.result(shared.kb.post("/watch"))
    assert [s["status"] for s in watched["sources"]] == ["sent"], watched
    shared.settle()
    names = _in_space(shared, "main")  # the active project
    assert names["run.md"]["added_by"]["sub"] == "op_dropzone"
    assert names["https://example.com/policy"]["added_by"]["sub"] == "op_watch"

    # Without the operator key a run fails, and says why.
    monkeypatch.setattr(KbApi, "from_env", real)
    monkeypatch.delenv("KB_OPERATOR_SECRET", raising=False)
    _dropped(shared, "later.md", "Words.")
    failed = shared.kb.job(shared.kb.post("/dropzone/scan"))
    assert failed["status"] == "error" and "KB_OPERATOR_SECRET" in failed["error"], failed
    assert (shared.kb.config.kb_dropzone_dir / "later.md").exists()
