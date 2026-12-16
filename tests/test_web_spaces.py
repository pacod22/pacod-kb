"""The levels' pages in the browser: the UI over the real kb-api (tests/levels_support.py)."""

from __future__ import annotations

import re
from html import unescape
from typing import Any

import httpx
import pytest
from fastapi.routing import iter_route_contexts

from tests.fake_id import FakeId
from tests.levels_support import ORG, Levels, Person, Screens, Through, screens_running
from tests.web_support import login_as, wait_for_seq, web_client

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def member(levels: Levels, acme: str) -> Person:
    return levels.person("member", "kb.org_member", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _nav(html: str) -> list[str]:
    nav = html.split('aria-label="Main"')[1].split("</nav>")[0]
    return [unescape(x) for x in re.findall(r"<span>([^<]+)</span>", nav)]


# ---- who sees them ------------------------------------------------------------------------------


def test_without_kb_api_nothing_is_new(kb: Any) -> None:
    fake = FakeId()
    with web_client(fake) as browser:
        login_as(browser, fake, "admin")
        home = browser.get("/kb").text
        assert "Spaces" not in home and "Shared" not in home
        assert browser.get("/kb/spaces").status_code == 404
        for path in ("/kb/pipeline/ingest", "/kb/pipeline/documents"):
            page = browser.get(path).text
            assert "Document type" in page or "Documents" in page, path
            assert "ingest-where" not in page and "Where" not in page, path
        sub = login_as(browser, fake, None)
        wait_for_seq(browser, fake.bind(sub, "kb.org_member", ("platform", "organisation:o1")))
        r = browser.get("/kb")
        assert r.status_code == 403 and "no\n        role" in r.text


def test_someone_with_a_role_in_an_organisation_alone(
    screens: Screens, member: Person
) -> None:
    screens.sign_in(member)
    r = screens.browser.get("/kb", follow_redirects=False)
    assert (r.status_code, r.headers["location"]) == (303, "/kb/spaces")
    home = screens.page()
    assert _nav(home) == ["Spaces", "Documents", "Ingest", "Explore", "Review", "Search"]
    assert "Acme" in home and "Your private space" in home
    # Their spaces' documents, and where to add to them.
    for path in ("/kb/pipeline/documents", "/kb/pipeline/ingest", "/kb/pipeline/documents/spaces"):
        assert screens.browser.get(path).status_code == 200, path
    # Nothing of the shared projects, whichever way they ask.
    for path in ("/kb/pipeline/", "/kb/pipeline/jobs", "/kb/pipeline/documents/doc1"):
        r = screens.browser.get(path)
        assert r.status_code == 403 and "Go to your spaces" in r.text, path
    for path in ("/kb/users", "/kb/broker"):
        assert screens.browser.get(path).status_code == 403, path
    r = screens.browser.get("/kb/pipeline/jobs", headers={"HX-Request": "true"})
    assert r.status_code == 403
    assert screens.browser.post("/kb/pipeline/query", data={"query": "x"}).status_code == 403
    for path in ("/kb/pipeline/ingest", "/kb/pipeline/ingest/urls"):
        r = screens.browser.post(path, data={"url": "https://example.com/", "urls_text": "x"})
        assert r.status_code == 403, path
    r = screens.browser.post("/kb/pipeline/documents/delete-bulk", data={"doc_ids": ["doc1"]})
    assert r.status_code == 403
    assert screens.get("/kb/pipeline/ingest?where=shared").status_code == 404


def test_someone_with_both_kinds_of_role(
    screens: Screens, levels: Levels, member: Person
) -> None:
    levels.give(member.sub, "kb.viewer")
    screens.sign_in(member)
    r = screens.browser.get("/kb", follow_redirects=False)
    assert r.status_code == 200 and 'href="/kb/spaces"' in r.text
    nav = _nav(r.text)
    assert nav[:5] == ["Spaces", "Explore", "Review", "Search", "Dashboard"] and "Jobs" in nav


def test_someone_with_kbs_own_role_alone(screens: Screens, levels: Levels, acme: str) -> None:
    screens.sign_in(levels.person("viewer", "kb.viewer"))
    nav = _nav(screens.browser.get("/kb").text)
    assert nav[0] == "Dashboard" and "Spaces" not in nav
    assert "No organisation is open to you." in screens.page()


def test_an_administrator_of_one_organisations_accounts_sets_nothing_up(
    screens: Screens, levels: Levels, acme: str
) -> None:
    screens.sign_in(levels.person("local", "id.admin", *levels.at()))
    assert screens.browser.get("/kb").status_code == 403
    assert screens.get().status_code == 403


def test_signed_out(screens: Screens, member: Person, acme: str) -> None:
    from web.app import app

    for r in iter_route_contexts(app.routes):
        if not r.path.startswith("/kb/spaces"):
            continue
        path = re.sub(r"{[a-z_]+}", "x", r.path)
        for method in r.methods or []:
            answer = screens.browser.request(method, path, follow_redirects=False)
            assert answer.status_code == 303, (method, path, answer.status_code)
            assert answer.headers["location"].startswith("/kb/login?next="), path


def test_kb_api_ends_the_sign_in(
    screens: Screens, levels: Levels, member: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The two hear of it a moment apart."""
    screens.sign_in(member)
    cache = levels.service.identity.cache
    monkeypatch.setattr(cache, "sid_revoked", lambda *_, **__: True)
    r = screens.get(follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"].startswith("/kb/login?next=")


def test_kb_api_is_down(
    levels: Levels, member: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    def _down(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("refused")

    with screens_running(levels, monkeypatch, httpx.MockTransport(_down)) as screens:
        screens.sign_in(member)
        r = screens.get()
        assert r.status_code == 503 and "kb-api cannot be reached" in r.text
        assert _nav(r.text) == ["Spaces", "Documents", "Ingest", "Explore", "Review", "Search"]
        for path in ("/kb/pipeline/documents", "/kb/pipeline/ingest"):
            r = screens.get(path)
            assert r.status_code == 503 and "kb-api cannot be reached" in r.text, path


def test_what_is_not_theirs_is_not_there(
    screens: Screens, levels: Levels, member: Person, curator: Person, sales: str, acme: str
) -> None:
    hidden = curator.private()
    theirs = curator.has(hidden, "The nightingale sings.")
    in_sales = curator.has(sales, "The lark sings.")
    screens.sign_in(member)
    for path in (
        f"/{hidden}", f"/{hidden}/documents", f"/{sales}", f"/{sales}/settings",
        f"/{sales}/members", f"/documents/{theirs}", f"/documents/{theirs}/original",
        f"/documents/{in_sales}", "/spc_0", "/nonsense", "/documents/x%2Fy",
    ):
        r = screens.get(path)
        assert r.status_code == 404, (path, r.status_code)
        assert "nightingale" not in r.text and "Sales" not in r.text
    for path in (f"/documents/{in_sales}/erase", f"/{sales}/pages", f"/{sales}/remove"):
        assert screens.post(path, url="https://example.com/", name="Sales").status_code == 404
    # Neither to add to, nor listed.
    for space in (hidden, sales, acme, "spc_0", "nonsense"):
        r = screens.get(f"/kb/pipeline/ingest?where={space}")
        assert r.status_code == 404, (space, r.status_code)
    ingest = screens.page("/kb/pipeline/ingest")
    assert "Your private space" in ingest and "Sales" not in ingest
    assert f'<option value="{acme}"' not in ingest
    listed = screens.page("/kb/pipeline/documents")
    assert "nightingale" not in listed and "lark" not in listed and "Sales" not in listed
    # What they may read but not change: no forms, and no for an answer.
    page = screens.page(f"/{acme}")
    assert "Upload" not in page and "Members" not in page and "Settings" not in page
    assert "Add documents" not in screens.page(f"/{acme}/documents")
    r = screens.get(f"/{acme}/members")
    assert r.status_code == 403 and "Invite" not in r.text
    assert screens.get(f"/{acme}/settings").status_code == 403
    assert screens.post(f"/{acme}/pages", url="https://example.com/").status_code == 403
    assert screens.post(f"/{acme}/workspaces", name="Mine").status_code == 403
    assert screens.get("/add-organisation").status_code == 403


def test_a_workspace_to_someone_who_only_reads_it(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    doc = curator.has(sales, "The lark sings.")
    screens.sign_in(levels.person("wanda", "kb.ws_viewer", *levels.at(workspace=sales)))
    page = screens.page(f"/{sales}")
    for word in ("Upload", "Members", "Settings"):
        assert word not in page, word
    assert "Erase" not in screens.page(f"/documents/{doc}")
    assert "Invite" not in screens.get(f"/{sales}/members").text
    for path in (f"/{sales}/members", f"/{sales}/settings"):
        assert screens.get(path).status_code == 403, path
    for path in (f"/documents/{doc}/erase", f"/{sales}/rename", f"/{sales}/remove"):
        assert screens.post(path, name="Sales").status_code == 403, path


# ---- documents ---------------------------------------------------------------------------------


def test_files_are_added_read_and_erased(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    screens.sign_in(curator)
    assert "Nothing is here yet." in screens.page(f"/{sales}/documents")
    files = [
        ("files", ("birds.md", b"# Birds\n\nThe nightingale sings.")),
        ("files", ("fish.md", b"# Fish\n\nThe herring does not.")),
    ]
    page = screens.done(f"/{sales}/files", files=files)
    assert "Added." in page and "being read" in page
    assert f'hx-get="/kb/spaces/{sales}/documents/table"' in page  # it asks again by itself
    levels.settle()
    table = screens.page(f"/{sales}/documents/table")
    assert "hx-get" not in table and "<html" not in table
    assert table.count("ready") == 2 and ">curator</td>" in table

    (birds,) = re.findall(r"/kb/spaces/documents/(doc_\w+)\"?>[^<]*irds", table)
    shown = screens.page(f"/documents/{birds}")
    assert "The nightingale sings." in shown and "birds.md" in shown
    r = screens.get(f"/documents/{birds}/original")
    assert r.content.startswith(b"# Birds")
    assert r.headers["content-disposition"].startswith("attachment")
    assert "birds.md" in r.headers["content-disposition"]
    assert r.headers["x-content-type-options"] == "nosniff"
    assert screens.get(f"/documents/{birds}/secret").status_code == 404

    assert "It is being erased." in screens.done(f"/documents/{birds}/erase")
    levels.settle()
    assert "irds" not in screens.page(f"/{sales}/documents")


def test_a_page_someone_added_never_runs_in_the_browser(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    evil = b"<html><title><img src=x onerror=alert(1)></title><script>alert(1)</script></html>"
    name = '"><script>alert(1)</script>.html'
    screens.sign_in(curator)
    screens.done(f"/{sales}/files", files=[("files", (name, evil, "text/html"))])
    levels.settle()
    table = screens.page(f"/{sales}/documents")
    assert "<script>alert" not in table and "<img src=x" not in table
    (doc,) = re.findall(r"/kb/spaces/documents/(doc_\w+)", table)
    assert "<script>alert" not in screens.page(f"/documents/{doc}")
    r = screens.get(f"/documents/{doc}/original")
    if r.status_code == 200:
        assert r.headers["content-type"] == "application/octet-stream"
        assert r.headers["content-disposition"].startswith("attachment")


def test_a_file_that_is_there_already(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    curator.has(sales, "The nightingale sings.", "birds.md")
    screens.sign_in(curator)
    files = [("files", ("birds.md", b"The lark.")), ("files", ("new.md", b"The wren."))]
    r = screens.post(f"/{sales}/files", files=files)
    assert r.status_code == 409
    assert "birds.md: “birds.md” is here already." in r.text and "Tick “Replace”" in r.text
    # Ingest again, with the space chosen.
    assert "The others were added" in r.text and f'action="/kb/spaces/{sales}/files"' in r.text
    assert "new.md" in screens.page(f"/{sales}/documents/table")  # the other one was taken
    levels.settle()
    screens.done(f"/{sales}/files", files=files[:1], replace="true")


@pytest.mark.parametrize("status", [401, 503])
def test_kb_api_goes_while_files_are_added(
    levels: Levels, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch, status: int
) -> None:
    class _Going(Through):
        async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
            if request.method == "POST":
                error = {"code": "gone", "message": "It is gone."}
                return httpx.Response(status, json={"error": error})
            return await super().handle_async_request(request)

    with screens_running(levels, monkeypatch, _Going(levels.client)) as screens:
        screens.sign_in(curator)
        r = screens.post(f"/{sales}/files", files=[("files", ("birds.md", b"The lark."))])
        if status == 401:
            assert r.status_code == 303 and "/kb/login?" in r.headers["location"]
        else:
            assert r.status_code == 503 and "birds.md" not in r.text


def test_a_web_page(
    screens: Screens, curator: Person, sales: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    page = b"<html><title>Birds</title><body><p>The nightingale sings.</p></body></html>"
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: page)
    screens.sign_in(curator)
    assert "Added." in screens.done(f"/{sales}/pages", url="https://example.com/birds")
    r = screens.post(f"/{sales}/pages", url="javascript:alert(1)")
    assert r.status_code == 422 and "That is not a web address." in r.text


def test_the_private_space_says_what_becomes_of_it(
    screens: Screens, member: Person
) -> None:
    screens.sign_in(member)
    page = " ".join(screens.page(f"/{member.private()}").split())
    assert "Only you see what is here" in page
    assert "If you leave Acme, it is locked, and erased after 30 days." in page
    assert "administrators see the names of its documents" in page
    assert "Members" not in page and "Settings" not in page


def test_search(
    screens: Screens, levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    levels.kb.result(levels.kb.text("s-1", "Shared nightingale."))
    doc = curator.has(sales, "The nightingale of Sales.", "sales.md")
    curator.has(curator.private(), "My own nightingale.", "own.md")
    screens.sign_in(curator)
    blank = screens.page("/search")
    assert "Nothing was found" not in blank and "Acme / Sales" in blank
    page = screens.page("/search?q=nightingale")
    assert "The nightingale of Sales." in page and "My own nightingale." in page
    assert f'href="/kb/spaces/documents/{doc}"' in page
    assert "Shared nightingale." not in page and "shared projects" not in page
    assert "[sales" not in page  # where a passage stands is shown apart from it
    page = screens.page(f"/search?q=nightingale&where={sales}")
    assert "The nightingale of Sales." in page and "My own nightingale." not in page
    assert f'<option value="{sales}" selected>' in page
    r = screens.get("/search?q=x&where=spc_0")
    assert r.status_code == 404 and 'name="q"' in r.text
    assert screens.get("/search?q=" + "x" * 4001).status_code == 422

    levels.give(curator.sub, "kb.viewer")
    screens.sign_in(curator)
    page = screens.page("/search?q=nightingale")
    assert "Shared nightingale." in page and 'href="/kb/pipeline/documents/' in page


# ---- organisations and workspaces ---------------------------------------------------------------


def test_from_nothing_to_a_workspace_with_members(screens: Screens, levels: Levels) -> None:
    fake = levels.fake
    root = levels.person("root", "id.admin")
    fake.organisation(ORG, "Acme", slug="acme", products=("gw",))
    screens.sign_in(root)
    assert "Add one to begin." in screens.page()
    form = screens.page("/add-organisation")
    # Browsers read it with the flag v, where a hyphen in a class has to be escaped.
    assert r'pattern="[a-z0-9]([a-z0-9\-]*[a-z0-9])?"' in form
    assert f'<option value="{ORG}">Acme</option>' in form
    page = screens.done("/add-organisation", organisation=ORG)
    assert "Name its first curator next." in page and "Nobody yet." in page
    assert "Become a curator" in page

    # Someone is invited, and then they make themselves a curator too.
    acme = levels.rows()[0].id
    page = screens.done(
        f"/{acme}/members/invite", email="jane@example.test", role="org_member"
    )
    assert "pacod-id mailed the invitation" in page and "jane@example.test" in page
    assert fake.invitations[0]["scope"] == f"organisation:{ORG}"
    page = screens.done(f"/{acme}/members/become-curator")
    assert "You are a curator here now." in page and "Become a curator" not in page
    assert f"/kb/pipeline/ingest?where={acme}" in screens.page(f"/{acme}/documents")
    assert "Upload" in screens.page(f"/kb/pipeline/ingest?where={acme}")

    page = screens.done(f"/{acme}/workspaces", name="R&D <x>")
    assert "Give it members next." in page and "R&amp;D &lt;x&gt;" in page
    sales = next(x.id for x in levels.rows() if x.kind == "workspace")
    r = screens.post(
        f"/{sales}/members/invite", email="joe@example.test", role="ws_editor", as_link="1"
    )
    assert r.status_code == 200 and "/invite?token=" in r.text
    assert fake.invitations[1]["scope"] == f"kb.workspace:{sales}"
    r = screens.post(f"/{acme}/workspaces", name="r&d <X>")
    assert r.status_code == 409 and "Another workspace here has this name." in r.text


@pytest.mark.parametrize(
    ("form", "status", "message"),
    [
        ({"name": "Other", "slug": "acme"}, 409, "already uses this short name"),
        ({"name": "Other", "slug": "Not OK"}, 422, "small letters"),
        ({"organisation": "org_unheard"}, 404, ""),
    ],
)
def test_an_organisation_that_cannot_be_added(
    screens: Screens, levels: Levels, acme: str, form: dict[str, str], status: int, message: str
) -> None:
    screens.sign_in(levels.person("root", "id.admin"))
    r = screens.post("/add-organisation", **form)
    assert r.status_code == status and message in r.text
    assert f'value="{form.get("name", "")}"' in r.text  # what was typed is kept


def test_settings(
    screens: Screens, levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    screens.sign_in(curator)
    assert screens.get(f"/{acme}/settings").status_code == 403  # every product's name
    page = screens.done(f"/{sales}/rename", name="Selling")
    assert "Renamed." in page and "Selling" in page
    r = screens.post(f"/{sales}/rename", name=" ")
    assert r.status_code == 422
    r = screens.post(f"/{sales}/remove", name="Sales")
    assert r.status_code == 422 and "Nothing was removed." in r.text
    assert "Selling" not in screens.done(f"/{sales}/remove", name=" selling ")
    levels.settle()
    assert screens.get(f"/{sales}").status_code == 404

    root = levels.person("root", "id.admin")
    screens.sign_in(root)
    screens.done(f"/{acme}/rename", name="Acme Ltd")
    assert levels.fake.scopes[f"organisation:{ORG}"]["display_name"] == "Acme Ltd"
    curator.has(acme, "Something.")
    r = screens.post(f"/{acme}/remove", name="Acme Ltd")
    assert r.status_code == 409 and "It still holds documents or entries." in r.text


def test_a_workspaces_curator(
    screens: Screens, levels: Levels, sales: str, acme: str
) -> None:
    ws_curator = levels.person("wanda", "kb.ws_curator", *levels.at(workspace=sales))
    screens.sign_in(ws_curator)
    assert "Add a workspace" not in screens.page()
    page = screens.page(f"/{sales}/settings")
    assert "Rename" in page and "Remove" not in page
    assert screens.post(f"/{sales}/remove", name="Sales").status_code == 403
    assert "Invite" in screens.page(f"/{sales}/members")
    assert screens.get(f"/{acme}").status_code == 404
    assert screens.get(f"/{acme}/members").status_code == 403


# ---- members -----------------------------------------------------------------------------------


def test_members_of_an_organisation(
    screens: Screens, levels: Levels, curator: Person, member: Person, sales: str, acme: str
) -> None:
    fake = levels.fake
    levels.person("wanda", "kb.ws_viewer", *levels.at(workspace=sales))
    levels.person("admin", "kb.admin")
    fake.bind("svc_robot", "kb.agent", ("platform", *levels.at()))
    screens.sign_in(curator)
    page = screens.page(f"/{acme}/members")
    for name in ("curator", "member", "wanda"):
        assert f"{name}@example.test" in page, name
    assert "admin@example.test" not in page  # kb's own roles are another page's
    assert "svc_robot" not in page and "gent" not in page
    assert "has a role in a workspace" in page

    page = screens.done(f"/{acme}/members/{member.sub}/role", role="org_curator")
    assert "The role is changed." in page
    assert [b["role"] for b in fake.bindings if b["principal"] == member.sub] == [
        "kb.org_curator"
    ]
    # Their own role is another curator's to change.
    r = screens.post(f"/{acme}/members/{curator.sub}/role", role="org_member")
    assert r.status_code == 409 and "Another curator" in r.text
    r = screens.post(f"/{acme}/members/{curator.sub}/remove")
    assert r.status_code == 409
    # Out of the organisation, and of its workspaces.
    assert "Removed." in screens.done(f"/{acme}/members/usr_wanda/remove")
    assert [b for b in fake.bindings if b["principal"] == "usr_wanda"] == []


def test_only_an_administrator_of_accounts_names_themselves(
    screens: Screens, levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    screens.sign_in(curator)
    for space in (acme, sales):
        assert screens.post(f"/{space}/members/become-curator").status_code == 403
    root = levels.person("root", "id.admin")
    screens.sign_in(root)
    assert screens.post(f"/{sales}/members/become-curator").status_code == 404
    assert "Become a curator" in screens.page(f"/{acme}/members")
    screens.done(f"/{acme}/members/become-curator")
    assert screens.post(f"/{sales}/members/become-curator").status_code == 403
    # They can always undo it, and so they may.
    assert "Removed." in screens.done(f"/{acme}/members/{root.sub}/remove")
    assert "Become a curator" in screens.page(f"/{acme}/members")


def test_members_of_a_workspace(
    screens: Screens, levels: Levels, curator: Person, member: Person, sales: str
) -> None:
    levels.person("wanda", "kb.ws_curator", *levels.at(workspace=sales))
    screens.sign_in(Person(levels, "usr_wanda"))
    # The organisation's curator and its member, neither with a role of the workspace's.
    assert screens.page(f"/{sales}/members").count("none here") == 2
    levels.give(member.sub, "kb.ws_viewer", *levels.at(workspace=sales))
    page = screens.page(f"/{sales}/members")
    assert page.count("none here") == 1 and "Member of Acme" in page
    # Who reaches it through the organisation is shown, and not changed here.
    assert "curator@example.test" in page and "Curator of Acme" in page
    r = screens.post(f"/{sales}/members/{curator.sub}/remove")
    assert r.status_code == 404
    assert [b["role"] for b in levels.fake.bindings if b["principal"] == curator.sub] == [
        "kb.org_curator"
    ]
    screens.done(f"/{sales}/members/{member.sub}/remove")
    assert [b["role"] for b in levels.fake.bindings if b["principal"] == member.sub] == [
        "kb.org_member"
    ]


@pytest.mark.parametrize("role", ["", "org_curator", "agent", "admin", "kb.ws_viewer", "x"])
def test_only_a_workspaces_roles_are_given_there(
    screens: Screens, levels: Levels, curator: Person, member: Person, sales: str, role: str
) -> None:
    screens.sign_in(curator)
    before = list(levels.fake.bindings)
    for path in (f"/{sales}/members/{member.sub}/role", f"/{sales}/members/invite"):
        r = screens.post(path, role=role, email="jane@example.test")
        assert r.status_code == 422 and "Choose a role." in r.text
    assert levels.fake.bindings == before and levels.fake.invitations == []


def test_members_that_are_none(
    screens: Screens, levels: Levels, curator: Person, acme: str
) -> None:
    screens.sign_in(curator)
    levels.fake.bind("svc_robot", "kb.agent", ("platform", *levels.at()))
    for who in ("svc_robot", "x;y", "usr_%2E%2E"):
        for what in ("role", "remove"):
            r = screens.post(f"/{acme}/members/{who}/{what}", role="org_member")
            assert r.status_code == 404, (who, what)
    r = screens.post(f"/{acme}/members/usr_stranger/role", role="org_member")
    assert r.status_code == 404 and "pacod-id has no such account." in r.text


def test_invitations(
    screens: Screens, levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    screens.sign_in(curator)
    screens.done(f"/{sales}/members/invite", email="jane@example.test", role="ws_viewer")
    r = screens.post(f"/{sales}/members/invite", email="jane@example.test", role="ws_viewer")
    assert r.status_code == 409 and "already pending" in r.text
    assert "jane@example.test" not in screens.page(f"/{acme}/members")  # the workspace's
    (invitation,) = levels.fake.invitations
    path = f"/{sales}/members/invitations/{invitation['id']}"
    assert screens.post(f"{path}/accept").status_code == 404
    assert "sent again" in screens.done(f"{path}/resend")
    assert "revoked" in screens.done(f"{path}/revoke")
    assert levels.fake.invitations == []
    assert screens.post(f"{path}/revoke").status_code == 404


def test_pacod_id_has_the_last_word_on_roles(
    screens: Screens, levels: Levels, curator: Person, member: Person, sales: str, acme: str
) -> None:
    """kb-api and the UI may be a moment behind it."""
    screens.sign_in(curator)
    screens.page(f"/{acme}/members")
    levels.fake.forget(curator.sub)
    r = screens.post(f"/{acme}/members/{member.sub}/role", role="org_curator")
    assert r.status_code == 403 and "You may not make this change." in r.text
