"""Advanced reading in the browser: files added in Advanced mode, with their folders, and what
was found in them shown with the document and with each entry (web/routers/spaces.py)."""

from __future__ import annotations

import re

import pytest

from tests import test_kb_api_extracting as ext
from tests.levels_support import Levels, Person, Screens
from tests.test_kb_api_extracting import COMPLETE, GOOD, TEXT, _model

# The same organisation, workspace and types as there.
acme, curator, sales, kinds = ext.acme, ext.curator, ext.sales, ext.kinds

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


def _docs(table: str) -> list[str]:
    return re.findall(r"/kb/spaces/documents/(doc_\w+)", table)


def test_files_and_a_folder_added_in_advanced_mode(
    screens: Screens, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    gw = _model(GOOD, COMPLETE)
    screens.sign_in(curator)
    form = screens.page(f"/{sales}/documents")
    assert 'name="mode" value="advanced"' in form and "webkitdirectory" in form
    assert "sends these files to the AI provider" not in form  # a workspace: not private

    # As the page sends a picked folder: each file's folder, in the order of the files.
    files = [("files", ("tender.md", f"# Tender\n\n{TEXT}".encode()))]
    page = screens.done(
        f"/{sales}/files", files=files, mode="advanced", paths=["Clients/ACME/tender.md"]
    )
    assert "an AI model reads it for entries" in page
    levels.settle()
    assert len(gw.calls) == 2
    assert "Folder path: Clients/ACME" in gw.calls[0]["user"]

    table = screens.page(f"/{sales}/documents/table")
    assert "entries found" in table and "Clients/ACME/tender.md" in table
    assert "hx-get" not in table  # nothing under way
    (doc,) = _docs(table)
    shown = screens.page(f"/documents/{doc}")
    assert "Found in it" in shown and "A call for tenders by ACME." in shown
    assert "Clients/ACME" in shown and "Advanced: also for entries" in shown
    assert shown.count(">made<") == 2 and "Read it again for entries" in shown
    assert 'hx-select="#found"' not in shown  # it does not ask again
    assert "anthropic/claude-sonnet-5-5" in shown

    (tender,) = re.findall(r'href="/kb/spaces/entries/(ent_\w+)">Website relaunch<', shown)
    entry = screens.page(f"/entries/{tender}")
    assert "Found in" in entry and f"/kb/spaces/documents/{doc}" in entry
    assert "made from it" in entry


def test_a_file_read_for_entries_afterwards(
    screens: Screens, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    doc = curator.has(sales, TEXT, "tender.md")
    screens.sign_in(curator)
    shown = screens.page(f"/documents/{doc}")
    assert "Found in it" not in shown and "Read for entries" in shown

    _model(GOOD, COMPLETE)
    r = screens.post(f"/documents/{doc}/extract")
    assert r.status_code == 303
    under_way = screens.browser.get(r.headers["location"]).text
    assert "It is being read for entries." in under_way
    assert 'hx-select="#found"' in under_way  # it asks again by itself
    assert "Read for entries" not in under_way  # not twice at once
    levels.settle()
    shown = screens.page(f"/documents/{doc}")
    assert shown.count(">made<") == 2


def test_nothing_chosen(screens: Screens, curator: Person, sales: str) -> None:
    screens.sign_in(curator)
    # The browser sends a picker left empty as a file with no name.
    r = screens.post(f"/{sales}/files", files=[("files", ("", b""))], mode="advanced")
    assert r.status_code == 422 and "Choose files, or a folder." in r.text
    r = screens.post(f"/{sales}/files", mode="advanced")
    assert r.status_code == 422 and "Choose files, or a folder." in r.text


def test_the_private_space_says_where_advanced_files_go(screens: Screens, curator: Person) -> None:
    screens.sign_in(curator)
    assert "sends these files to the AI provider" in screens.page(f"/{curator.private()}/documents")


def test_a_folders_hidden_files_are_left_aside(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    screens.sign_in(curator)
    files = [
        ("files", ("notes.md", b"# Notes\n\nThe lark sings.")),
        ("files", (".DS_Store", b"\x00\x01")),
        ("files", ("config", b"[core]")),
        ("files", (".env", b"KEY=1")),  # chosen by itself: kept
    ]
    paths = ["Work/notes.md", "Work/.DS_Store", "Work/.git/config", ""]
    screens.done(f"/{sales}/files", files=files, paths=paths)
    levels.settle()
    table = screens.page(f"/{sales}/documents/table")
    assert "notes.md" in table and ".env" in table
    assert ".DS_Store" not in table and "config" not in table


def test_a_reading_that_failed(
    screens: Screens, levels: Levels, curator: Person, sales: str, kinds: dict[str, str]
) -> None:
    from pipeline.gateway import GatewayError

    busy = GatewayError("The AI budget is used up", status=402)
    _model(busy, busy, busy)
    r = curator.add(sales, TEXT, "tender.md", mode="advanced")
    levels.settle()
    screens.sign_in(curator)
    assert "entries not found" in screens.page(f"/{sales}/documents/table")
    shown = screens.page(f"/documents/{r.json()['id']}")
    assert "It could not be read for entries: The AI budget is used up" in shown
    assert "Read it again for entries" in shown and 'hx-select="#found"' not in shown
