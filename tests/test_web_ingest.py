"""Ingest and Documents with levels: one place where documents are added, a shared project or a
space, and one list of them (web/routers/ingest.py)."""

from __future__ import annotations

import re
from collections.abc import Iterator

import httpx
import pytest

from tests import test_web_spaces as spaces_tests
from tests.levels_support import Levels, Person, Screens, screens_running

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

acme = spaces_tests.acme
curator = spaces_tests.curator
member = spaces_tests.member
sales = spaces_tests.sales

SHARED = "The shared law"


class _Pipeline:
    """The pipeline as kb-ui's own calls reach it: one project, one document; what was asked."""

    def __init__(self) -> None:
        self.asked: list[str] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.asked.append(request.url.path)
        if request.url.path == "/settings":
            return httpx.Response(200, json={"active_project": "laws"})
        if request.url.path == "/documents":
            doc = {"doc_id": "abcdef1234", "title": SHARED, "status": "ok", "doc_type": "generic"}
            return httpx.Response(200, json={"documents": [doc]})
        return httpx.Response(404)


@pytest.fixture()
def pipeline() -> _Pipeline:
    return _Pipeline()


@pytest.fixture()
def with_shared(
    levels: Levels, monkeypatch: pytest.MonkeyPatch, pipeline: _Pipeline
) -> Iterator[Screens]:
    with screens_running(levels, monkeypatch, pipeline=httpx.MockTransport(pipeline)) as screens:
        yield screens


def _options(html: str) -> list[str]:
    select = html.split('id="ingest-where"')[1].split("</select>")[0]
    return re.findall(r'<option value="([^"]+)"', select)


# ---- Ingest ----------------------------------------------------------------------------------


def test_a_space_is_chosen_and_its_documents_listed(
    screens: Screens, levels: Levels, curator: Person, acme: str, sales: str
) -> None:
    screens.sign_in(curator)
    own = curator.private()
    tab = screens.page(f"/{sales}/documents")
    assert f'href="/kb/pipeline/ingest?where={sales}"' in tab and "/files" not in tab
    page = screens.page("/kb/pipeline/ingest")
    assert _options(page) == [acme, own, sales]  # no shared one: no kb role
    assert f'action="/kb/spaces/{acme}/files"' in page  # the first they may add to
    page = screens.page(f"/kb/pipeline/ingest?where={sales}")
    assert f'<option value="{sales}" selected>' in page
    assert f'action="/kb/spaces/{sales}/files"' in page and "Add a web page" in page
    assert "Document type" not in page and "Supersedes" not in page  # the shared ones'

    files = [("files", ("birds.md", b"# Birds\n\nThe nightingale sings."))]
    added = screens.done(f"/{sales}/files", files=files)
    assert "Added." in added and "birds.md" in added  # the space's Documents
    listed = screens.page("/kb/pipeline/documents")
    assert "birds.md" in listed and "Acme › Sales" in listed
    assert 'hx-get="/kb/pipeline/documents/spaces"' in listed  # it is being read
    levels.settle()
    rows = screens.page("/kb/pipeline/documents/spaces")
    assert '<tbody id="space-docs">' in rows and "<html" not in rows  # asks no more
    assert "Birds" in rows
    listed = screens.page("/kb/pipeline/documents")
    (doc,) = re.findall(r'data-href="/kb/spaces/documents/(doc_\w+)"', listed)
    assert "hx-get" not in listed and "ready" in listed
    assert "Doc ID" not in listed and "delete-bulk" not in listed  # nothing shared to them
    assert f"/kb/spaces/documents/{doc}" in screens.page(f"/{sales}/documents")


def test_someone_who_only_reads_a_workspace_adds_nothing_to_it(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    curator.has(sales, "The lark sings.", "lark.md")
    levels.settle()
    wanda = levels.person("wanda", "kb.ws_viewer", *levels.at(workspace=sales))
    screens.sign_in(wanda)
    assert "Add documents" not in screens.page(f"/{sales}/documents")
    assert screens.get(f"/kb/pipeline/ingest?where={sales}").status_code == 404
    assert "lark" in screens.page("/kb/pipeline/documents")  # what they read is listed
    assert screens.post(f"/{sales}/files", files=[("files", ("x.md", b"x"))]).status_code == 403


def test_a_refused_page_shows_ingest_again(screens: Screens, curator: Person, sales: str) -> None:
    screens.sign_in(curator)
    r = screens.post(f"/{sales}/pages", url="javascript:alert(1)")
    assert r.status_code == 422 and "That is not a web address." in r.text
    assert f'<option value="{sales}" selected>' in r.text


# ---- the shared projects beside the spaces -------------------------------------------------


def test_a_kb_role_adds_to_the_shared_project_or_a_space(
    with_shared: Screens, levels: Levels, member: Person, pipeline: _Pipeline
) -> None:
    levels.give(member.sub, "kb.editor")
    own = member.private()
    member.has(own, "The nightingale sings.", "mine.md")
    levels.settle()
    with_shared.sign_in(member)
    page = with_shared.page("/kb/pipeline/ingest")
    assert _options(page) == ["shared", own]
    assert '<option value="shared" selected>Shared · laws</option>' in page
    assert "Document type" in page and SHARED in page  # what a new one may supersede
    page = with_shared.page(f"/kb/pipeline/ingest?where={own}")
    assert f'action="/kb/spaces/{own}/files"' in page
    assert "Basic mode sends nothing of your own space to AI" in page

    listed = with_shared.page("/kb/pipeline/documents")
    assert SHARED in listed and "mine" in listed
    assert "Your private space · Acme" in listed and ">Shared</td>" in listed
    assert "delete-bulk" in listed and "Project: <strong>laws</strong>" in listed
    # The filters: a space's document is ready, never superseded.
    assert "mine" in with_shared.page("/kb/pipeline/documents?status=active")
    for status in ("error", "superseded"):
        assert "mine" not in with_shared.page(f"/kb/pipeline/documents?status={status}")


def test_nothing_shared_reaches_someone_with_spaces_alone(
    with_shared: Screens, member: Person, pipeline: _Pipeline
) -> None:
    with_shared.sign_in(member)
    pipeline.asked.clear()
    for path in ("/kb/pipeline/ingest", "/kb/pipeline/documents"):
        page = with_shared.page(path)
        assert SHARED not in page and "laws" not in page, path
    assert pipeline.asked == []
    assert with_shared.get("/kb/pipeline/ingest?where=shared").status_code == 404


def test_kb_api_down_leaves_the_shared_ones(
    levels: Levels, member: Person, monkeypatch: pytest.MonkeyPatch, pipeline: _Pipeline
) -> None:
    def _down(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("refused")

    levels.give(member.sub, "kb.editor")
    with screens_running(
        levels, monkeypatch, httpx.MockTransport(_down), httpx.MockTransport(pipeline)
    ) as screens:
        screens.sign_in(member)
        for path in ("/kb/pipeline/ingest", "/kb/pipeline/documents"):
            page = screens.page(path)
            assert SHARED in page and "kb-api cannot be reached" in page, path


# ---- kb's administrators ---------------------------------------------------------------------


def test_an_administrator_lists_every_spaces_documents(
    screens: Screens, levels: Levels, member: Person, curator: Person, sales: str
) -> None:
    def _add(person: Person, space: str, name: str, heading: str) -> str:
        file = {"file": (name, f"# {heading}\n\nIt sings.".encode())}
        r = person.call("POST", f"/v1/spaces/{space}/documents", files=file)
        assert r.status_code == 202, r.text
        return str(r.json()["id"])

    secret = _add(member, member.private(), "diary.md", "Nightingale notes")
    in_sales = _add(curator, sales, "lark.md", "Lark notes")
    levels.settle()
    assert member.ok("GET", f"/v1/documents/{secret}")["title"] == "Nightingale notes"
    screens.sign_in(levels.person("boss", "kb.admin"))
    listed = screens.page("/kb/pipeline/documents")
    assert "diary.md" in listed and "Private space of Member · Acme" in listed
    assert "lark.md" in listed and "Acme › Sales" in listed
    assert "Nightingale" not in listed and "Lark notes" not in listed  # nothing they hold
    # Listed, not opened: neither space is theirs.
    for doc in (secret, in_sales):
        assert f"/kb/spaces/documents/{doc}" not in listed
        assert screens.get(f"/documents/{doc}").status_code == 404
