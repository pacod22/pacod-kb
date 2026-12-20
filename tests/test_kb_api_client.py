"""The operator's tools' way into kb-api (pipeline/kb_api_client.py), and ``kb ingest`` on it:
against kb-api and the pipeline as they run together (tests/levels_support.py)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import httpx
import pytest
from typer.testing import CliRunner

from kb_api import worker as worker_module
from pipeline import cli
from pipeline import kb_api_client as client_module
from pipeline.kb_api_client import KbApi, KbApiError
from tests.levels_support import OPERATOR_KEY, Levels


@pytest.fixture()
def shared(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> Levels:
    """Every round reads every shared project; a wait has kb-api's background work done."""
    monkeypatch.setattr(worker_module, "SHARED_EVERY_SECS", 0.0)
    monkeypatch.setattr(worker_module, "SHARED_ALL_EVERY_SECS", 0.0)
    monkeypatch.setattr(client_module, "_sleep", lambda _secs: levels.settle())
    levels.settle()
    return levels


def kb(levels: Levels, tool: str = "cli", key: str = OPERATOR_KEY) -> KbApi:
    return KbApi(tool, "http://testserver", key, client=levels.client)


def _manifests(levels: Levels, project: str = "alpha") -> dict[str, dict[str, Any]]:
    answer = levels.kb.get("/documents", project=project).json()["documents"]
    return {str(m["doc_id"]): m for m in answer}


def test_a_file_through_kb_api(shared: Levels) -> None:
    api = kb(shared)
    space = api.space_of("alpha")
    assert space["keep_history"] is True  # a shared space's, at first
    taken = api.add_file(space["id"], "n.md", b"# n\n\nFirst words.\n")
    doc = api.wait(taken["id"])
    assert (doc["status"], doc["added_by"]["sub"]) == ("ok", "op_cli")
    assert api.named(space["id"], "n.md") is not None
    assert api.named(space["id"], "other.md") is None

    with pytest.raises(KbApiError) as told:
        api.add_file(space["id"], "n.md", b"# n\n\nSecond words.\n")
    assert (told.value.status, told.value.code, told.value.refused) == (409, "name_taken", True)
    again = api.wait(api.add_file(space["id"], "n.md", b"# n\n\nSecond.\n", replace=True)["id"])
    assert again["id"] == doc["id"] and again["doc_id"] != doc["doc_id"]
    assert _manifests(shared)[doc["doc_id"]]["valid_until"] is not None

    api.erase(doc["id"])
    shared.settle()
    assert api.named(space["id"], "n.md") is None


def test_what_kb_api_says_no_to_and_what_it_cannot_answer(shared: Levels) -> None:
    with pytest.raises(KbApiError) as told:
        kb(shared).space_of("nowhere")
    assert (told.value.status, told.value.code) == (404, "no_space")
    with pytest.raises(KbApiError) as told:
        kb(shared, key="not-it").spaces()
    assert (told.value.status, told.value.refused) == (403, True)

    def down(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("refused")

    gone = KbApi("cli", "http://kb-api.test", OPERATOR_KEY,
                 client=httpx.Client(transport=httpx.MockTransport(down)))  # fmt: skip
    with pytest.raises(KbApiError) as told:
        gone.spaces()
    assert (told.value.status, told.value.code, told.value.refused) == (0, "unreachable", False)


def test_without_the_key_the_tools_say_so(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("KB_OPERATOR_SECRET", raising=False)
    with pytest.raises(KbApiError) as told:
        KbApi.from_env("cli")
    assert told.value.code == "no_operator"


def test_kb_ingest(shared: Levels, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(KbApi, "from_env", classmethod(lambda _cls, tool: kb(shared, tool)))
    monkeypatch.setattr(cli, "_default_project", lambda: "alpha")
    run = CliRunner()
    note = tmp_path / "note.md"
    note.write_text("# Note\n\nFirst words.\n")
    done = run.invoke(cli.app, ["ingest", str(note)])
    assert done.exit_code == 0, done.output
    said = done.stdout.splitlines()[-1]  # the log goes to stderr
    assert said.startswith("OK  doc_") and said.endswith("alpha  note.md"), done.output

    # A new version of it, by its name, whatever the file is called: history kept.
    newer = tmp_path / "note-v2.md"
    newer.write_text("# Note\n\nSecond words.\n")
    done = run.invoke(cli.app, ["ingest", str(newer), "--replaces", "note.md"])
    assert done.exit_code == 0, done.output
    space = kb(shared).space_of("alpha")
    names = [d["name"] for d in kb(shared).documents(space["id"])]
    assert names.count("note.md") == 1 and "note-v2.md" not in names
    assert sum(1 for m in _manifests(shared).values() if m.get("valid_until")) == 1

    for args, said in (
        ([str(note)], "is here already"),
        ([str(tmp_path / "none.md")], "No such file"),
        ([str(note), "--replaces", "missing.md"], "No document 'missing.md'"),
        ([str(note), "--project", "nowhere"], "no shared space"),
    ):
        done = run.invoke(cli.app, ["ingest", *args])
        assert done.exit_code == 1 and said in done.output, (args, done.output)
