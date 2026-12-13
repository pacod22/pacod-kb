"""The pages of sharing: proposing, deciding, what someone left behind, erasing everywhere."""

from __future__ import annotations

import re
from typing import Any

import pytest

from kb_api.db import Document, Entry, Space
from tests.levels_support import Levels, Person, Screens
from tests.test_web_entries import EVIL, _text, _worked_out

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "city", "label": "City", "kind": "text"},
    {"key": "status", "label": "Status", "kind": "choice", "choices": ["Open", "Won"]},
    {"key": "email", "label": "Email", "kind": "email"},
    {"key": "topics", "label": "Topics", "kind": "tags"},
    {"key": "see", "label": "See also", "kind": "link"},
    {"key": "papers", "label": "Papers", "kind": "file"},
    {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"},
]


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def ada(levels: Levels, sales: str) -> Person:
    return levels.person("ada", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(acme, *FIELDS, name="Supplier")


def _file(person: Person, entry: str, text: str, name: str) -> str:
    r = person.call(
        "POST", f"/v1/entries/{entry}/files", data={"field": "papers"},
        files={"file": (name, f"# {name}\n\n{text}\n".encode())},
    )  # fmt: skip
    assert r.status_code == 202, r.text
    person.levels.settle()
    return str(r.json()["id"])


def _propose(person: Person, source: str, space: str, **more: Any) -> str:
    body = {"source": source, "space": space, **more}
    return str(person.ok("POST", "/v1/proposals", json=body)["proposals"][0])


def _form(page: str, action: str) -> dict[str, Any]:
    """What a browser would send of the form that goes to *action*, as it stands."""
    (form,) = re.findall(rf'<form method="post" action="[^"]*{action}".*?</form>', page, re.S)
    sent: dict[str, Any] = {}

    def _add(tag: str) -> None:
        at = dict(re.findall(r'(\w+)="([^"]*)"', tag))
        sent.setdefault(at["name"], []).append(at.get("value", ""))

    for tag in re.findall(r"<input[^>]*>", form, re.S):
        kind = re.search(r'type="(\w+)"', tag)
        ticked = " checked" in tag or (kind and kind[1] in ("hidden", "text"))
        if ticked and " disabled" not in tag:
            _add(tag)
    return sent


# ---- proposing --------------------------------------------------------------------------------


def test_sharing_an_entry(
    screens: Screens, levels: Levels, ada: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    own = ada.private()
    nuts = ada.writes(own, supplier, "Nuts")
    there = curator.writes(sales, supplier, "There already")
    bolt = ada.writes(own, supplier, "Bolt", city="Sofia", notes="Nightingale",
                      see=[nuts["id"], there["id"]])  # fmt: skip
    offer = _file(ada, bolt["id"], "Steel.", "offer.md")
    draft = _file(ada, bolt["id"], "Wood.", "draft.md")
    screens.sign_in(ada)
    eid = bolt["id"]
    entry = screens.page(f"/entries/{eid}")
    assert f'href="/kb/spaces/entries/{eid}/share"' in entry and "erase-everywhere" not in entry
    page = screens.page(f"/entries/{eid}/share")
    text = _text(page)
    for shown in (
        "Sales", "Everyone in Acme", "offer.md", "draft.md", "Nuts",
        "What only you see stays with you: Notes.", "A link goes along when",
    ):
        assert shown in text, shown
    assert "There already" not in text and "Nightingale" not in text
    sent = _form(page, "/share")
    assert sent["space"] == [sales] and sorted(sent["file"]) == sorted([offer, draft])
    assert "also" not in sent

    page = screens.done(
        f"/entries/{eid}/share", **{**sent, "file": [offer]}, also=[nuts["id"]], note="Good."
    )
    assert "Proposed. Those who decide on it find it under Review." in page
    assert "not yet decided" in _text(page)
    text = _text(screens.page("/review"))
    assert "Bolt Supplier Sales" in text and "Nuts Supplier Sales" in text
    assert "For you to decide" not in text and text.count("waiting") == 2
    assert "you decide there" not in text

    # It shows on the page of sharing too; and is taken back from the entry's own.
    text = _text(screens.page(f"/entries/{eid}/share"))
    assert "Sales waiting since" in text
    page = screens.page(f"/entries/{eid}")
    (path,) = re.findall(r'action="/kb/spaces(/proposals/[^"]+/withdraw)"', page)
    page = screens.done(path, **_form(page, "/withdraw"))
    assert "Withdrawn." in page and "not yet decided" not in page and "Bolt" in page

    screens.sign_in(curator)
    page = screens.page()
    assert "One proposal waits" in page
    text = _text(screens.page("/review"))
    assert "Nuts Supplier Acme / Sales, ada" in text and "What you proposed" not in text


def test_nowhere_to_share(
    screens: Screens, ada: Person, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt")
    wide = curator.writes(acme, supplier, "Wide")
    screens.sign_in(ada)  # reads it, and no more
    assert "/share" not in screens.page(f"/entries/{made['id']}")
    assert screens.get(f"/entries/{made['id']}/share").status_code == 404
    r = screens.post(f"/entries/{made['id']}/share", space=acme)
    assert r.status_code == 403
    assert screens.post(f"/spaces/{made['id']}/share", space=acme).status_code == 404
    assert "Nothing is proposed." in screens.page("/review")
    screens.sign_in(curator)
    assert screens.get(f"/entries/{made['id']}/share").status_code == 200
    assert screens.get(f"/entries/{wide['id']}/share").status_code == 404


def test_a_proposal_that_does_not_work_comes_back(
    screens: Screens, curator: Person, ada: Person, sales: str, supplier: str
) -> None:
    bolt = ada.writes(ada.private(), supplier, "Bolt")
    screens.sign_in(ada)
    assert curator.call("DELETE", f"/v1/types/{supplier}").status_code == 200
    r = screens.post(f"/entries/{bolt['id']}/share", space=sales, note="Look & see")
    assert r.status_code == 409 and "Look &amp; see" in r.text


# ---- deciding ---------------------------------------------------------------------------------


def test_approving_a_new_one(
    screens: Screens, levels: Levels, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    own = ada.private()
    nuts = ada.writes(own, supplier, "Nuts")
    bolt = ada.writes(own, supplier, "Bolt", city="Sofia", status="Open",
                      see=[nuts["id"]], notes="Nightingale")  # fmt: skip
    offer = _file(ada, bolt["id"], "Steel.", "offer.md")
    draft = _file(ada, bolt["id"], "Wood.", "draft.md")
    proposal = _propose(ada, bolt["id"], sales, note="Good\npeople", also=[nuts["id"]])
    screens.sign_in(curator)
    assert f'href="/kb/spaces/proposals/{proposal}"' in screens.page("/review")
    page = screens.page(f"/proposals/{proposal}")
    text = _text(page)
    for shown in (
        "Proposed for Sales by Ada on", "What Ada says", "Good people", "City Sofia",
        "Status Open", "offer.md", "draft.md", "It leads to these, which are proposed as well:",
        "Nuts", "Approve", "Decline it",
    ):
        assert shown in text, shown
    assert "ightingale" not in page and "type is new" not in page and "already" not in text
    looked = screens.get(f"/proposals/{proposal}/files/{offer}")
    assert looked.status_code == 200 and b"Steel." in looked.content
    assert looked.headers["content-disposition"].startswith("attachment")
    assert looked.headers["content-type"] == "application/octet-stream"

    sent = _form(page, "/approve")
    assert sorted(sent["files_shown"]) == sorted(sent["file"]) == sorted([offer, draft])
    page = screens.done(f"/proposals/{proposal}/approve", **{**sent, "file": [draft]})
    assert "Approved. It is there now." in page and "Bolt" in page and "Sofia" in page
    levels.settle()
    (copy,) = [e for e in levels.rows(Entry) if e.space_id == sales]
    assert [f["name"] for f in curator.entry(copy.id)["files"]] == ["draft.md"]
    # Once more: someone was quicker.
    page = screens.done(f"/proposals/{proposal}/approve", **sent)
    assert "That is no longer waiting" in page
    assert "That is no longer waiting" in screens.done(f"/proposals/{proposal}/decline")
    assert screens.get(f"/proposals/{proposal}").status_code == 404

    screens.sign_in(ada)
    page = screens.page(f"/entries/{bolt['id']}")
    assert f'href="/kb/spaces/entries/{copy.id}"' in page and "Sales A copy is there" in _text(page)
    assert "approved" in _text(screens.page("/review"))
    assert "Copied from Bolt" in _text(screens.page(f"/entries/{copy.id}"))
    text = _text(screens.page(f"/entries/{bolt['id']}/share"))
    assert "Sales has it already" in text
    ada.saves(ada.entry(bolt["id"]), city="Varna")
    assert "has changed since" in _text(screens.page(f"/entries/{bolt['id']}"))
    text = _text(screens.page(f"/entries/{bolt['id']}/share"))
    assert "Sales has it as it was before" in text


def test_a_curator_approves_their_own(
    screens: Screens, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    bolt = curator.writes(curator.private(), supplier, "Bolt")
    screens.sign_in(curator)
    sent = _form(page := screens.page(f"/entries/{bolt['id']}/share"), "/share")
    assert "you decide there" in page
    page = screens.done(f"/entries/{bolt['id']}/share", **sent)
    assert "This is yours to decide" in page
    (path,) = re.findall(r'action="/kb/spaces(/proposals/[^"]+/approve)"', page)
    assert "It is there now." in screens.done(path, **_form(page, "/approve"))


def test_declining(
    screens: Screens, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    bolt = ada.writes(ada.private(), supplier, "Bolt")
    proposal = _propose(ada, bolt["id"], sales)
    screens.sign_in(curator)
    page = screens.done(f"/proposals/{proposal}/decline", reason="We have <b>them</b>")
    assert "Declined. Whoever proposed it is told." in page
    screens.sign_in(ada)
    for path in ("/review", f"/entries/{bolt['id']}", f"/entries/{bolt['id']}/share"):
        assert "We have &lt;b&gt;them&lt;/b&gt;" in screens.page(path), path


def test_putting_two_together(
    screens: Screens, levels: Levels, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    nuts = curator.writes(sales, supplier, "Nuts")
    there = curator.writes(sales, supplier, "BOLT", city="Sofia", topics=["Steel"])
    bolt = ada.writes(ada.private(), supplier, "Bolt", city="Varna", status="Won",
                      topics=["Copper"], see=[nuts["id"]])  # fmt: skip
    proposal = _propose(ada, bolt["id"], sales)
    screens.sign_in(curator)
    page = screens.page(f"/proposals/{proposal}")
    assert "Is it here already?" in page and "What to keep" not in page
    (path,) = re.findall(r'href="/kb/spaces(/proposals/[^"]+into=[^"]+)"', page)
    page = screens.page(path.replace("&amp;", "&"))
    text = _text(page)
    for shown in ("chosen", "What to keep", "City", "Sofia", "Varna", "Status", "Won", "Steel",
                  "Copper", "See also", "Nuts", "both"):  # fmt: skip
        assert shown in text, shown
    sent = _form(page, "/approve")
    assert sent["into"] == [there["id"]] and sent["version"] == ["1"]
    assert {k: v for k, v in sent.items() if k.startswith("pick.")} == {
        "pick.title": ["now"], "pick.city": ["now"], "pick.status": ["proposed"],
        "pick.topics": ["both"], "pick.see": ["proposed"],
    }
    # Someone changed it meanwhile: the page again, with how it is now.
    assert curator.saves(there, city="Burgas").status_code == 200
    r = screens.post(f"/proposals/{proposal}/approve", **sent)
    assert r.status_code == 409 and "Burgas" in r.text and 'role="alert"' in r.text
    sent = _form(r.text, "/approve")
    page = screens.done(
        f"/proposals/{proposal}/approve", **{**sent, "pick.city": "proposed"}
    )
    entry = curator.entry(there["id"])
    assert entry["values"] == {"city": "Varna", "status": "Won", "topics": ["Copper", "Steel"]}
    assert [x["title"] for x in entry["links"]["see"]] == ["Nuts"] and entry["title"] == "BOLT"

    # What changes later is an update of it.
    ada.saves(ada.entry(bolt["id"]), city="Plovdiv")
    proposal = _propose(ada, bolt["id"], sales)
    page = screens.page(f"/proposals/{proposal}")
    assert "It is there already, as BOLT . These are the changes since." in _text(page)
    sent = _form(page, "/approve")
    assert sent["pick.city"] == ["proposed"] and sent["pick.title"] == ["now"]
    screens.done(f"/proposals/{proposal}/approve", **sent)
    assert curator.entry(there["id"])["values"]["city"] == "Plovdiv"


def test_a_type_that_is_new_there(
    screens: Screens, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    recipe = ada.makes_type(ada.private(), FIELDS[0], name="Recipe")
    soup = ada.writes(ada.private(), recipe, "Soup", city="Sofia")
    proposal = _propose(ada, soup["id"], sales)
    screens.sign_in(curator)
    page = screens.page(f"/proposals/{proposal}")
    assert "Its type is new here" in page and "Recipes, a new type" in page
    assert _form(page, "/approve")["type"] == [""]
    page = screens.page(f"/proposals/{proposal}?type={supplier}")
    assert "Only what this type has a field for comes along." in page
    sent = _form(page, "/approve")
    assert sent["type"] == [supplier]
    page = screens.done(f"/proposals/{proposal}/approve", **sent)
    assert "Soup" in page and "City Sofia" in _text(page)
    assert f"type={supplier}" in page


# ---- documents --------------------------------------------------------------------------------


def test_sharing_a_document(
    screens: Screens, levels: Levels, ada: Person, curator: Person, sales: str
) -> None:
    doc = ada.has(ada.private(), "Barley grows.", "barley.md")
    theirs = curator.has(sales, "Wheat grows.", "barley.md")
    screens.sign_in(ada)
    assert f'href="/kb/spaces/documents/{doc}/share"' in screens.page(f"/documents/{doc}")
    page = screens.page(f"/documents/{doc}/share")
    assert "What goes along" not in page
    page = screens.done(f"/documents/{doc}/share", **_form(page, "/share"))
    assert "Proposed. Those who decide" in page and "not yet decided" in _text(page)
    ((proposal),) = re.findall(r"/proposals/(\w+)/withdraw", page)
    assert "barley.md" in _text(screens.page("/review"))

    screens.sign_in(curator)
    page = screens.page(f"/proposals/{proposal}")
    assert "Another document of this name is there." in page
    looked = screens.get(f"/proposals/{proposal}/files/{doc}")
    assert b"Barley grows." in looked.content
    sent = _form(page, "/approve")
    r = screens.post(f"/proposals/{proposal}/approve", **sent)
    assert r.status_code == 409 and "Another document of this name" in r.text
    screens.done(f"/proposals/{proposal}/approve", **sent, replace="1")
    levels.settle()
    assert "Barley grows." in screens.page(f"/documents/{theirs}")

    levels.set(Document, doc, added_at="2031-01-01T00:00:00+00:00")
    proposal = _propose(ada, doc, sales)
    page = screens.page(f"/proposals/{proposal}")
    assert "It is there already: this one takes its place." in page
    levels.set(Document, doc, added_at="2031-01-02T00:00:00+00:00")
    page = screens.page(f"/proposals/{proposal}")
    assert "ada has to propose it again" in page and "/approve" not in page
    screens.sign_in(ada)
    assert "has changed since" not in _text(screens.page(f"/documents/{doc}"))  # it is proposed


# ---- what someone left ------------------------------------------------------------------------


def test_recovering_what_someone_left(
    screens: Screens, levels: Levels, ada: Person, curator: Person, acme: str, sales: str,
    supplier: str,
) -> None:
    own = ada.private()
    screens.sign_in(ada)
    assert "can copy things out of it" in _text(screens.page(f"/{own}"))
    bolt = ada.writes(own, supplier, "Bolt", city="Sofia", notes="Nightingale")
    ada.writes(own, supplier, "Nuts")
    doc = ada.has(own, "Barley grows.", "barley.md")
    curator.has(sales, "Wheat grows.", "barley.md")
    screens.sign_in(curator)
    assert "Who left" not in screens.page() and "Who left" not in screens.page(f"/{acme}")
    levels.heard(levels.fake.unbind(ada.sub))
    levels.settle()

    assert f'href="/kb/spaces/{acme}/leavers"' in screens.page()
    assert "Who left" in screens.page(f"/{acme}")
    page = screens.page(f"/{acme}/leavers")
    assert "ada 2 entries, 1 document" in _text(page)
    assert f'href="/kb/spaces/leavers/{own}"' in page
    page = screens.page(f"/leavers/{own}")
    text = _text(page)
    for shown in ("What ada left", "Bolt", "City: Sofia", "Nuts", "barley.md",
                  "Acme / For everyone", "Acme / Sales"):  # fmt: skip
        assert shown in text, shown
    assert "ightingale" not in page and "Your private space" not in text
    page = screens.done(f"/leavers/{own}", to=sales, id=[bolt["id"]])
    assert "Copied." in page and "copied to Sales" in _text(page)
    assert [e.title for e in levels.rows(Entry) if e.space_id == sales] == ["Bolt"]
    r = screens.post(f"/leavers/{own}", to=sales, id=[doc])
    assert r.status_code == 409 and "barley.md" in r.text
    assert re.search(rf'value="{doc}" checked', r.text) and "selected" in r.text
    levels.set(Space, own, status="erasing")
    assert screens.get(f"/leavers/{own}").status_code == 404
    assert "Nobody has left anything behind." in screens.page(f"/{acme}/leavers")


def test_only_curators_see_who_left(
    screens: Screens, levels: Levels, ada: Person, curator: Person, acme: str, supplier: str
) -> None:
    own = ada.private()
    ada.writes(own, supplier, "Bolt")
    levels.heard(levels.fake.unbind(ada.sub))
    levels.settle()
    other = levels.person("other", "kb.org_member", *levels.at())
    screens.sign_in(other)
    assert "Who left" not in screens.page() and "Who left" not in screens.page(f"/{acme}")
    assert screens.get(f"/{acme}/leavers").status_code == 403
    assert screens.get(f"/leavers/{own}").status_code == 404
    assert screens.post(f"/leavers/{own}", to=acme, id=["x"]).status_code == 404


# ---- erasing everywhere -----------------------------------------------------------------------


def test_erasing_everywhere(
    screens: Screens, levels: Levels, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    mine = ada.writes(ada.private(), supplier, "Ada Lovelace")
    _propose(ada, mine["id"], sales)
    screens.sign_in(curator)
    (proposal,) = re.findall(r"/proposals/(\w+)", screens.page("/review"))
    page = screens.done(f"/proposals/{proposal}/approve", revision="1")
    (copy,) = [e.id for e in levels.rows(Entry) if e.space_id == sales]
    assert f'action="/kb/spaces/entries/{copy}/erase-everywhere"' in page
    page = screens.done(f"/entries/{copy}/erase-everywhere")
    assert "It is being erased, with every copy there may be." in page
    levels.settle()
    assert levels.rows(Entry) == []
    assert "erased, on" not in screens.page()

    screens.sign_in(ada)
    page = screens.page()
    assert "An entry you kept for yourself was erased, on 20" in _text(page)
    assert "Lovelace" not in page
    page = screens.done("/notices/read", **_form(page, "/notices/read"))
    assert "erased, on" not in page


def test_only_an_organisations_curators_erase_everywhere(
    screens: Screens, levels: Levels, ada: Person, curator: Person, sales: str, supplier: str
) -> None:
    levels.give(ada.sub, "kb.ws_curator", *levels.at(workspace=sales))
    made = ada.writes(sales, supplier, "Bolt")
    screens.sign_in(ada)
    page = screens.page(f"/entries/{made['id']}")
    assert "/erase" in page and "erase-everywhere" not in page
    assert screens.post(f"/entries/{made['id']}/erase-everywhere").status_code == 403


# ---- what people type -------------------------------------------------------------------------


def test_hostile_text_stays_text(
    screens: Screens, levels: Levels, ada: Person, curator: Person, acme: str, sales: str
) -> None:
    levels.fake.accounts[ada.sub]["display_name"] = EVIL
    own = ada.private()
    kind = ada.makes_type(
        own,
        {"key": "a", "label": EVIL[:60], "kind": "text"},
        {"key": "b", "label": "B", "kind": "choice", "choices": [EVIL[:60], "x"]},
        {"key": "c", "label": "C", "kind": "tags"},
        {"key": "d", "label": "D", "kind": "link"},
        {"key": "o", "label": EVIL[:60], "kind": "text", "shown_to": "owner"},
        {"key": "papers", "label": EVIL[:60], "kind": "file"},
        name=EVIL[:59],
    )
    target = ada.writes(own, kind, f"{EVIL} 2")
    made = ada.writes(own, kind, EVIL, a=EVIL, b=EVIL[:60], c=[EVIL[:50]], d=[target["id"]],
                      o=EVIL)  # fmt: skip
    _file(ada, made["id"], "Steel.", "steel.md")
    doc = ada.has(own, "Barley.", "barley.md")
    for row in levels.rows(Document):
        levels.set(Document, row.id, name=f"{EVIL}{row.id}", title=EVIL)
    proposals = [
        _propose(ada, x, sales, note=EVIL) for x in (made["id"], target["id"], doc)
    ]

    def _check(*paths: str) -> None:
        for path in paths:
            page = screens.page(path)
            assert "<script>alert" not in page and not _worked_out(_text(page)), path
            for handler in re.findall(r' (?:on\w+|hx-on[^=]*)="([^"]*)"', page):
                assert "alert" not in handler, path

    ours = [f"/entries/{made['id']}", f"/entries/{made['id']}/share",
            f"/documents/{doc}", f"/documents/{doc}/share", "/review"]  # fmt: skip
    screens.sign_in(ada)
    _check(*ours)
    screens.sign_in(curator)
    _check("/review", *(f"/proposals/{x}" for x in proposals))
    screens.done(f"/proposals/{proposals[0]}/approve", revision="1")
    ada.saves(ada.entry(made["id"]), f"{EVIL} 3", a=f"{EVIL} 3", c=["x"])
    again = _propose(ada, made["id"], sales)
    _check(f"/proposals/{again}", f"/proposals/{proposals[1]}?into={EVIL}&type={EVIL}")
    screens.done(f"/proposals/{proposals[1]}/decline", reason=EVIL)
    screens.sign_in(ada)
    _check(*ours, f"/entries/{target['id']}", f"/entries/{target['id']}/share")
    levels.heard(levels.fake.unbind(ada.sub))
    levels.settle()
    screens.sign_in(curator)
    _check("", f"/{acme}/leavers", f"/leavers/{own}")
