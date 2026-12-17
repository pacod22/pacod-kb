"""The pages of entries and their types in the UI, over the real kb-api."""

from __future__ import annotations

import re
from html import unescape
from pathlib import Path
from typing import Any

import pytest

from kb_api import types
from kb_api.db import Entry, EntryType
from kb_api.fields import KINDS as KB_API_KINDS
from kb_api.fields import ShownTo
from tests.levels_support import Levels, Person, Screens
from web import entry_fields
from web.html import TYPE_ICONS, icon, type_icon

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

FIELDS: list[dict[str, Any]] = [
    {"key": "city", "label": "City", "kind": "text", "required": True},
    {"key": "about", "label": "About", "kind": "text", "long": True, "hint": "In a few words"},
    {"key": "staff", "label": "Staff", "kind": "number"},
    {"key": "since", "label": "Since", "kind": "date"},
    {"key": "status", "label": "Status", "kind": "choice", "choices": ["Open", "Won"]},
    {"key": "vip", "label": "VIP", "kind": "yes_no"},
    {"key": "see", "label": "See also", "kind": "link"},
    {"key": "site", "label": "Site", "kind": "web"},
    {"key": "email", "label": "Email", "kind": "email"},
    {"key": "phone", "label": "Phone", "kind": "phone", "shown_to": "colleagues"},
    {"key": "fee", "label": "Fee", "kind": "money"},
    {"key": "skills", "label": "Skills", "kind": "tags"},
    {"key": "papers", "label": "Papers", "kind": "file"},
    {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"},
]
FILLED: dict[str, Any] = {
    "city": "Sofia", "about": "First.\n\nSecond.", "staff": "1250", "since": "2026-03-31",
    "status": "Won", "vip": True, "site": "https://www.example.test/a?b=1&c=2",
    "email": "ada@example.test", "phone": "+359 88 12345",
    "fee": {"amount": "1250000.5", "currency": "EUR"}, "skills": ["red", "blue & green"],
}  # fmt: skip
EVIL = "\"'><script>alert(1)</script>{{ 7*7 }}"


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
def viewer(levels: Levels, sales: str) -> Person:
    return levels.person("viewer", "kb.ws_viewer", *levels.at(workspace=sales))


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(acme, *FIELDS, name="Supplier")


def _text(html: str) -> str:
    """What a page's main part says, without its markup."""
    main = html.split("<main", 1)[-1].split("</main>")[0]
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", main)).split())


def _worked_out(text: str) -> bool:
    """Whether a page worked out EVIL's ``{{ 7*7 }}``: it says 49 other than inside an id, whose
    hexadecimal digits hold a 49 now and then, or a day or a time (a history saved at 06:49)."""
    return "49" in re.sub(r"[0-9a-f]{8,}|\d{4}-\d{2}-\d{2}|\d{2}:\d{2}", "", text)


def _list(screens: Screens, space: str, kind: str, query: str = "") -> str:
    return screens.page(f"/{space}/entries?type={kind}{query}")


def _titles(html: str) -> list[str]:
    found = re.findall(r'class="strong break" href="/kb/spaces/entries/ent_\w+">([^<]+)<', html)
    return [unescape(x) for x in found]


# ---- a space --------------------------------------------------------------------------------


def test_a_space_shows_its_types_and_what_changed(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    screens.sign_in(curator)
    text = _text(screens.page(f"/{sales}"))
    assert "Suppliers 0 entries" in text and "Changed last" not in text
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    page = screens.page(f"/{sales}")
    assert "Suppliers 1 entry" in _text(page) and "Bolt Supplier" in _text(page)
    assert f'href="/kb/spaces/entries/{made["id"]}"' in page
    assert f'href="/kb/spaces/{sales}/entries?type={supplier}"' in page
    assert "1 entry, 0 documents" in _text(screens.page())


def test_a_space_without_types(
    screens: Screens, curator: Person, viewer: Person, sales: str
) -> None:
    screens.sign_in(curator)
    assert f'href="/kb/spaces/{sales}/types/new"' in screens.page(f"/{sales}")
    screens.sign_in(viewer)
    page = screens.page(f"/{sales}")
    assert "types/new" not in page and "Nobody has set that up yet." in page


# ---- an entry -------------------------------------------------------------------------------


def test_an_entry_is_written_on_screen(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    other = curator.writes(sales, supplier, "Nuts", city="Varna")
    screens.sign_in(curator)
    form = screens.page(f"/{sales}/entries/new?type={supplier}")
    # A control for each field, but for the files, and for what is the owner's alone.
    names = set(re.findall(r'name="(f\.[\w.]+)"', form))
    assert names == {f"f.{f['key']}" for f in FIELDS} - {"f.fee", "f.papers", "f.notes"} | {
        "f.fee.amount", "f.fee.currency",
    }
    assert "In a few words" in form and "Agents do not see this" in form
    typed = {
        "title": "Bolt", "f.city": "Sofia", "f.about": "First.\r\n\r\nSecond.",
        "f.staff": "1250", "f.since": "2026-03-31", "f.status": "Won", "f.vip": "yes",
        "f.see": ["", other["id"]], "f.site": FILLED["site"], "f.email": "ada@example.test",
        "f.phone": "+359 88 12345", "f.fee.amount": "1250000.5", "f.fee.currency": "eur",
        "f.skills": "red, blue & green", "q": "",
    }  # fmt: skip
    page = screens.done(f"/{sales}/entries?type={supplier}", **typed)
    text = _text(page)
    for shown in (
        "Saved.", "Bolt", "City Sofia", "Staff 1,250", "Since 2026-03-31", "Status Won",
        "VIP Yes", "See also Nuts", "Email ada@example.test", "Phone", "+359 88 12345",
        "Fee 1,250,000.5 EUR", "red blue & green", "About First.  Second.".replace("  ", " "),
    ):  # fmt: skip
        assert shown in text, shown
    assert 'href="https://www.example.test/a?b=1&amp;c=2"' in page
    assert 'rel="noopener noreferrer"' in page
    (made,) = [e for e in levels.rows(Entry) if e.title == "Bolt"]
    values = curator.entry(made.id)["values"]
    assert values == FILLED

    # The form to change it has everything in it, and saving it as it is changes nothing.
    form = screens.page(f"/entries/{made.id}/edit")
    again = _filled_in(form)
    assert again["f.see"] == ["", other["id"]] and again["f.vip"] == "yes"
    assert again["f.about"] == FILLED["about"] and again["f.skills"] == "red, blue & green"
    screens.done(f"/entries/{made.id}", **again)
    assert curator.entry(made.id)["version"] == 1
    # Emptied, its fields are empty.
    blank = {k: "" for k in again if k.startswith("f.")} | {"f.city": "Ruse", "f.vip": "no"}
    screens.done(f"/entries/{made.id}", **again | blank)
    shown = curator.entry(made.id)
    assert shown["values"] == {"city": "Ruse", "vip": False} and shown["links"] == {}


def _filled_in(form: str) -> dict[str, Any]:
    """What a browser would send for the page's form as it stands."""
    body = form.split("<main", 1)[-1]
    sent: dict[str, Any] = {}

    def _add(name: str, value: str) -> None:
        value = unescape(value)
        if name in sent and name.startswith("f."):
            old = sent[name] if isinstance(sent[name], list) else [sent[name]]
            sent[name] = [*old, value]
        else:
            sent[name] = value

    for tag in re.findall(r"<input [^>]*>", body):
        given = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        if "name" in given and given.get("type") not in ("submit", "file"):
            _add(given["name"], given.get("value", ""))
    control = r'<%s [^>]*name="([^"]+)"[^>]*>(.*?)</%s>'
    for name, inner in re.findall(control % ("textarea", "textarea"), body, re.S):
        _add(name, inner)
    for name, inner in re.findall(control % ("select", "select"), body, re.S):
        chosen = re.findall(r'<option value="([^"]*)" selected', inner)
        _add(name, chosen[0] if chosen else "")
    return sent


def test_a_form_that_is_not_right_comes_back_as_it_was(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    other = curator.writes(sales, supplier, "Nuts", city="Varna")
    screens.sign_in(curator)
    typed: dict[str, Any] = {
        "title": "Bolt", "f.city": "", "f.site": "nonsense", "f.see": ["", other["id"]],
        "f.status": "Won", "f.vip": "no", "f.fee.amount": "12", "f.fee.currency": "euro",
        "f.skills": "a, b", "f.about": "Long.",
    }  # fmt: skip
    r = screens.post(f"/{sales}/entries?type={supplier}", **typed)
    assert r.status_code == 422
    text = _text(r.text)
    for shown in ("This is needed.", "This is a web address", "A currency has three letters"):
        assert shown in text, shown
    assert r.text.count('aria-invalid="true"') == 3
    again = _filled_in(r.text)
    for key in ("title", "f.site", "f.see", "f.status", "f.vip", "f.fee.amount", "f.about"):
        assert again[key] == typed[key], key
    assert again["f.skills"] == "a, b" and "Nuts" in text
    # A link that has gone meanwhile is left out.
    curator.ok("DELETE", f"/v1/entries/{other['id']}")
    r = screens.post(f"/{sales}/entries?type={supplier}", **typed)
    assert r.status_code == 422 and "One of these is not there any more." in r.text
    assert "Nuts" not in r.text


def test_someone_else_saved_it_first(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Plovdiv")
    curator.saves(made, city="Sofia")
    made = curator.entry(made["id"])
    screens.sign_in(curator)
    mine = _filled_in(screens.page(f"/entries/{made['id']}/edit"))
    assert curator.saves(made, city="Varna", staff="5").status_code == 200
    r = screens.post(f"/entries/{made['id']}", **mine | {"f.city": "Ruse"})
    assert r.status_code == 409
    text = _text(r.text)
    assert "Someone changed this while you did" in text and "curator: City Sofia Varna" in text
    assert "Plovdiv" not in text  # what was there when the form was opened is no news
    assert curator.entry(made["id"])["values"]["city"] == "Varna"
    again = _filled_in(r.text)
    assert again["f.city"] == "Ruse" and again["version"] == "3"
    screens.done(f"/entries/{made['id']}", **again)
    assert curator.entry(made["id"])["values"] == {"city": "Ruse"}
    for version in ("", "x", "²", "9" * 20, "-1"):
        r = screens.post(f"/entries/{made['id']}", **again | {"version": version})
        assert r.status_code == 404, version


def test_hostile_text_stays_text(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    """Names and values go nowhere as markup, as script or as a template."""
    kind = curator.makes_type(
        sales,
        {"key": "a", "label": EVIL[:60], "kind": "text", "hint": EVIL},
        {"key": "b", "label": "B", "kind": "choice", "choices": [EVIL[:60], "x"]},
        {"key": "c", "label": "C", "kind": "tags"},
        {"key": "d", "label": "D", "kind": "link"},
        {"key": "e", "label": "E", "kind": "text", "long": True},
        name=EVIL[:59],
    )
    target = curator.writes(sales, kind, EVIL)
    made = curator.writes(
        sales, kind, EVIL, a=EVIL, b=EVIL[:60], c=[EVIL[:50]], d=[target["id"]], e=EVIL
    )
    curator.saves(made, a="x")
    curator.saves(curator.entry(made["id"]), a=EVIL)
    screens.sign_in(curator)
    eid = made["id"]
    for path in (
        "", f"/{sales}", f"/{sales}/entries?type={kind}",
        f"/{sales}/entries?type={kind}&view=cards",
        f"/{sales}/entries?type={kind}&q={EVIL}", f"/{sales}/entries?type={kind}&f.c={EVIL[:50]}",
        f"/entries/{eid}", f"/entries/{eid}/edit", f"/entries/{eid}/history",
        f"/entries/{target['id']}", f"/{sales}/types", f"/{sales}/types/{kind}",
        f"/entries/choices?field={EVIL}&q=script&to={EVIL}", f"/search?q={EVIL}",
        f"/entries/choices?field={EVIL}&q=script", f"/entries/chosen?field={EVIL}&id={eid}",
    ):  # fmt: skip
        page = screens.page(path)
        assert "<script>alert" not in page and not _worked_out(_text(page)), path
        for handler in re.findall(r' (?:on\w+|hx-on[^=]*)="([^"]*)"', page):
            assert "alert" not in handler, path


def test_an_entry_for_someone_who_only_reads(
    screens: Screens, levels: Levels, curator: Person, viewer: Person, sales: str, supplier: str
) -> None:
    secret = curator.writes(curator.private(), supplier, "Nightingale", city="Nowhere")
    made = curator.writes(sales, supplier, "Bolt", city="Sofia", see=[secret["id"]])
    screens.sign_in(curator)
    page = screens.page(f"/entries/{made['id']}")
    assert "Nightingale" in page and "Acme / Your private space" in _text(page)
    screens.sign_in(viewer)
    page = screens.page(f"/entries/{made['id']}")
    assert "Bolt" in page and "ightingale" not in page and "Papers" not in page
    for word in ("/edit", "/erase", "Upload", "entries/new"):
        assert word not in page, word
    assert "entries/new" not in _list(screens, sales, supplier)
    assert screens.get(f"/{sales}/entries/new?type={supplier}").status_code == 403
    assert screens.get(f"/entries/{made['id']}/edit").status_code == 403
    assert screens.get(f"/{sales}/types").status_code == 403
    assert screens.get(f"/{sales}/types/new").status_code == 403
    assert screens.post(f"/{sales}/types", do="add").status_code == 403
    r = screens.post(f"/{sales}/entries?type={supplier}", title="X", **{"f.city": "x"})
    assert r.status_code == 403
    r = screens.post(f"/entries/{made['id']}", title="X", version="1", **{"f.city": "x"})
    assert r.status_code == 403
    assert screens.post(f"/entries/{made['id']}/erase").status_code == 403
    for path in (f"/entries/{secret['id']}", f"/entries/{secret['id']}/history",
                 f"/entries/{secret['id']}/files", f"/entries/{secret['id']}/edit",
                 f"/entries/chosen?field=see&id={secret['id']}"):  # fmt: skip
        r = screens.get(path)
        assert r.status_code == 404 and "ightingale" not in r.text, path
    assert "ightingale" not in screens.page("/entries/choices?field=see&q=night")
    assert [e.title for e in levels.rows(Entry)] == ["Nightingale", "Bolt"]


def test_a_field_no_longer_used(screens: Screens, curator: Person, sales: str) -> None:
    city = {"key": "city", "label": "City", "kind": "text"}
    kind = curator.makes_type(sales, city, {"key": "x", "label": "Other", "kind": "file"})
    made = curator.writes(sales, kind, "Bolt", city="Sofia")
    body = {"name": "Thing", "plural": "Things", "fields": [
        {**city, "hidden": True}, {"key": "x", "label": "Other", "kind": "file"}]}  # fmt: skip
    curator.ok("PUT", f"/v1/types/{kind}", json={"version": 1, "definition": body})
    screens.sign_in(curator)
    for path in (f"/{sales}/entries?type={kind}", f"/entries/{made['id']}",
                 f"/entries/{made['id']}/edit", f"/{sales}/entries/new?type={kind}"):  # fmt: skip
        text = _text(screens.page(path))
        assert "City" not in text and "Sofia" not in text, path
    # Saving it keeps what is in it.
    form = _filled_in(screens.page(f"/entries/{made['id']}/edit"))
    screens.done(f"/entries/{made['id']}", **form | {"title": "Nuts"})
    curator.ok("PUT", f"/v1/types/{kind}", json={"version": 2, "definition": {
        **body, "fields": [city, *body["fields"][1:]]}})  # fmt: skip
    assert curator.entry(made["id"])["values"] == {"city": "Sofia"}


def test_an_owners_own_fields(screens: Screens, curator: Person, supplier: str) -> None:
    private = curator.private()
    screens.sign_in(curator)
    form = screens.page(f"/{private}/entries/new?type={supplier}")
    assert 'name="f.notes"' in form and "Only you see this" in form
    page = screens.done(
        f"/{private}/entries?type={supplier}", title="Bolt", **{"f.city": "x", "f.notes": "Hush."}
    )
    assert "Hush." in page


def test_addresses_that_lead_nowhere(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    screens.sign_in(curator)
    for path in (
        f"/{sales}/entries", f"/{sales}/entries?type=nonsense", f"/{sales}/entries?type=typ_none",
        f"/{sales}/entries/new", f"/{sales}/entries/new?type=std_none", "/entries/ent_none",
        "/entries/nonsense", "/entries/..%2Fspaces", "/entries/ent_none/edit", "/entries/chosen",
        f"/{sales}/types/typ_none", f"/{sales}/types/{supplier}",
        f"/spc_none/entries?type={supplier}", "/spc_none/types",
    ):  # fmt: skip
        assert screens.get(path).status_code == 404, path


def test_a_type_no_longer_offered(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    curator.ok("DELETE", f"/v1/types/{supplier}")
    screens.sign_in(curator)
    assert screens.get(f"/{sales}/entries/new?type={supplier}").status_code == 404
    r = screens.post(f"/{sales}/entries?type={supplier}", title="X", **{"f.city": "x"})
    assert r.status_code == 422
    # Its entries stay.
    page = _list(screens, sales, supplier)
    assert _titles(page) == ["Bolt"] and "entries/new" not in page
    form = screens.page(f"/entries/{made['id']}/edit")
    screens.done(f"/entries/{made['id']}", **_filled_in(form) | {"f.city": "Varna"})
    assert curator.entry(made["id"])["values"] == {"city": "Varna"}


def test_choosing_what_a_link_leads_to(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    other = curator.makes_type(sales, name="Deal")
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    deal = curator.writes(sales, other, "Bolt deal")
    screens.sign_in(curator)
    page = screens.page("/entries/choices?field=see&q=bolt")
    assert "Bolt deal" in page and page.count("<button") == 2
    page = screens.page("/entries/choices?field=see&q=bolt&to=deals")
    assert page.count("<button") == 1 and "Acme / Sales" in page
    assert "Nothing matches." in screens.page("/entries/choices?field=see&q=zzz")
    assert screens.page("/entries/choices?field=see&q=").strip() == ""
    chip = screens.page(f"/entries/chosen?field=see&id={deal['id']}")
    assert f'<input type="hidden" name="f.see" value="{deal["id"]}">' in chip


def test_an_erased_entry_leads_back_to_its_list(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    screens.sign_in(curator)
    page = screens.done(f"/entries/{made['id']}/erase")
    assert "It is being erased." in page and "Suppliers" in page and "Bolt" not in _titles(page)
    levels.settle()
    assert levels.rows(Entry) == []


def _chosen(html: str) -> list[str]:
    return re.findall(r'name="entry" value="(ent_\w+)" form="erase-entries"', html)


def test_entries_chosen_in_the_list_are_erased(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    made = {t: curator.writes(sales, supplier, t, city="Sofia") for t in ("Bolt", "Nuts", "Gear")}
    screens.sign_in(curator)
    page = _list(screens, sales, supplier, "&q=sofia&sort=-title")
    assert sorted(_chosen(page)) == sorted(m["id"] for m in made.values())
    (action,) = re.findall(r'id="erase-entries" method="post" action="([^"]+)"', page)
    action = unescape(action)
    assert action.startswith(f"/kb/spaces/{sales}/entries/erase?") and "q=sofia" in action
    assert 'name="entry"' in _list(screens, sales, supplier, "&view=cards")

    # The list comes back as it was: the same words, the same order.
    chosen = [made["Bolt"]["id"], made["Gear"]["id"]]
    r = screens.browser.post(action, data={"entry": chosen}, follow_redirects=False)
    assert r.status_code == 303
    assert "q=sofia" in r.headers["location"] and "sort=-title" in r.headers["location"]
    shown = screens.browser.get(r.headers["location"]).text
    assert "They are being erased." in shown and _titles(shown) == ["Nuts"]
    levels.settle()
    assert [e.title for e in levels.rows(Entry)] == ["Nuts"]

    # One alone, and the one that is gone by now: said which, and why.
    r = screens.browser.post(action, data={"entry": [made["Nuts"]["id"], chosen[0]]})
    assert r.status_code == 409
    assert "One entry erased." in r.text and "One entry not: There is nothing here" in r.text
    r = screens.browser.post(action, data={})
    assert r.status_code == 422 and "Choose the entries to erase." in r.text


def test_the_last_page_emptied_shows_the_one_before(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    from web.routers.entries import PER_PAGE

    rows = [{"title": f"Bolt {n:03}", "cells": {"city": "Sofia"}} for n in range(PER_PAGE + 1)]
    curator.ok("POST", f"/v1/spaces/{sales}/import", json={"type": supplier, "rows": rows})
    screens.sign_in(curator)
    last = _list(screens, sales, supplier, "&at=2")
    (only,) = _chosen(last)
    curator.ok("POST", f"/v1/spaces/{sales}/entries/erase", json={"entries": [only]})
    again = _list(screens, sales, supplier, "&at=2")
    assert len(_titles(again)) == PER_PAGE and "Page 1 of 1" not in again


def test_those_who_only_read_choose_nothing(
    screens: Screens, curator: Person, viewer: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    screens.sign_in(viewer)
    page = _list(screens, sales, supplier)
    assert "Bolt" in _titles(page) and _chosen(page) == [] and "erase-entries" not in page
    r = screens.post(f"/{sales}/entries/erase?type={supplier}", entry=[made["id"]])
    assert r.status_code == 403


def test_the_history(screens: Screens, curator: Person, sales: str, supplier: str) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    curator.saves(made, city="Varna")
    screens.sign_in(curator)
    text = _text(screens.page(f"/entries/{made['id']}/history"))
    assert "City: Sofia Varna" in text and text.endswith("curator Added")


def test_an_entry_held_back(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    screens.sign_in(curator)
    assert "held this back" not in screens.page(f"/entries/{made['id']}")
    levels.set(Entry, made["id"], held=True)
    assert "held this back" in screens.page(f"/entries/{made['id']}")


# ---- files ----------------------------------------------------------------------------------


def test_files_of_an_entry(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    path = f"/entries/{made['id']}"
    screens.sign_in(curator)
    files = [("files", ("offer.md", b"# Offer\n\nAt a price.\n"))]
    page = screens.done(f"{path}/files", field="papers", files=files)
    assert "offer.md" in page and f'hx-get="/kb/spaces{path}/files"' in page
    levels.settle()
    alone = screens.page(f"{path}/files")
    assert "offer.md" in alone and "hx-get" not in alone and "<main" not in alone
    (doc,) = re.findall(r"/kb/spaces/documents/(doc_\w+)", alone)
    shown = screens.page(f"/documents/{doc}")
    assert f'href="/kb/spaces{path}"' in shown and "At a price." in shown
    # Not among the space's own documents.
    assert "offer.md" not in screens.page(f"/{sales}/documents")
    r = screens.post(f"{path}/files", field="papers", files=[*files, ("files", ("b.md", b"# B"))])
    assert r.status_code == 409 and "offer.md: “offer.md” is here already." in r.text
    assert "b.md" in r.text
    levels.settle()
    screens.done(f"{path}/files", field="papers", files=files, replace="true")
    levels.settle()
    assert "It is being erased." in screens.done(f"/documents/{doc}/erase")
    r = screens.post(f"{path}/files", field="city", files=files)
    assert r.status_code == 422


# ---- lists ----------------------------------------------------------------------------------


def test_a_list_is_searched_filtered_and_sorted(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    for title, staff, status in (("Bolt", 9, "Won"), ("Nuts", 10, "Open"), ("Rivet", 8, "Won")):
        curator.writes(
            sales, supplier, title, city="Sofia", staff=staff, status=status, skills=[title, "a&b"]
        )
    screens.sign_in(curator)
    page = _list(screens, sales, supplier)
    assert _titles(page) == ["Bolt", "Nuts", "Rivet"] and "3 in all" in page
    # Its first few fields are the columns.
    head = _text(page.split("<thead>")[1].split("</thead>")[0])
    assert head == "Title City Staff Since Status Changed"
    assert _titles(_list(screens, sales, supplier, "&q=NUT")) == ["Nuts"]
    assert _titles(_list(screens, sales, supplier, "&f.status=Won")) == ["Bolt", "Rivet"]
    assert _titles(_list(screens, sales, supplier, "&f.status=Won&sort=staff")) == ["Rivet", "Bolt"]
    assert _titles(_list(screens, sales, supplier, "&sort=-staff")) == ["Nuts", "Bolt", "Rivet"]
    page = _list(screens, sales, supplier, "&f.skills=a%26b&view=cards")
    assert _titles(page) == ["Bolt", "Nuts", "Rivet"] and "Skills: a&amp;b" in page
    assert "<thead>" not in page
    assert "Nothing matches." in _list(screens, sales, supplier, "&q=zzz")
    # What no field is called is no filter, and a page after the last is the last one there is
    # (as when its entries were erased).
    assert len(_titles(_list(screens, sales, supplier, "&f.nonsense=1&view=nonsense"))) == 3
    assert _titles(_list(screens, sales, supplier, "&at=7")) == ["Bolt", "Nuts", "Rivet"]
    assert len(_titles(_list(screens, sales, supplier, "&at=-7"))) == 3
    # A link in the list keeps what was asked for.
    page = _list(screens, sales, supplier, "&f.status=Won&q=b")
    (to_cards,) = re.findall(r'href="([^"]*view=cards[^"]*)"', page)
    assert "f.status=Won" in to_cards and "q=b" in to_cards


def test_a_list_alone_for_the_page_that_shows_it(
    screens: Screens, curator: Person, sales: str, supplier: str
) -> None:
    curator.writes(sales, supplier, "Bolt", city="Sofia")
    screens.sign_in(curator)
    r = screens.get(f"/{sales}/entries?type={supplier}", headers={"HX-Target": "entries"})
    assert _titles(r.text) == ["Bolt"] and "<html" not in r.text


def test_a_long_list_has_pages(
    screens: Screens, curator: Person, sales: str, supplier: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    from web.routers import entries

    monkeypatch.setattr(entries, "PER_PAGE", 2)
    for title in "abc":
        curator.writes(sales, supplier, title, city="x")
    screens.sign_in(curator)
    page = _list(screens, sales, supplier)
    assert _titles(page) == ["a", "b"] and "Page 1 of 2" in page and "at=2" in page
    page = _list(screens, sales, supplier, "&at=2")
    assert _titles(page) == ["c"] and "at=1" in page and "More" not in _text(page)


def test_the_columns_a_type_names(screens: Screens, curator: Person, sales: str) -> None:
    fields = [{**f, "in_lists": f["key"] in ("fee", "see", "about")} for f in FIELDS]
    kind = curator.makes_type(sales, *fields, name="Deal")
    target = curator.writes(sales, kind, "Nuts", city="x")
    curator.writes(sales, kind, "Bolt", city="x", see=[target["id"]], fee=FILLED["fee"])
    screens.sign_in(curator)
    page = _list(screens, sales, kind)
    assert _text(page.split("<thead>")[1].split("</thead>")[0]) == "Title See also Fee Changed"
    assert "Bolt Nuts 1,250,000.5 EUR" in _text(page)


# ---- search ---------------------------------------------------------------------------------


def test_search_finds_entries(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    made = curator.writes(sales, supplier, "Bolt", city="Sofia")
    levels.settle()
    screens.sign_in(curator)
    page = screens.page("/search?q=bolt+sofia")
    assert f'href="/kb/spaces/entries/{made["id"]}"' in page and "Bolt Supplier Acme / Sales" in (
        _text(page)
    )
    page = screens.page("/search?q=whatever")
    text = _text(page)
    assert f'href="/kb/spaces/entries/{made["id"]}"' in page
    # Its type and title stand above, not in the passage again.
    assert "Supplier: Bolt" not in text and "City: Sofia" in text


# ---- types ----------------------------------------------------------------------------------


def _type(**more: Any) -> dict[str, Any]:
    return {
        "do": "save", "type_id": "", "version": "0", "name": "Deal", "plural": "Deals",
        "about": "What we sell", "icon": "truck", "title_label": "Name", "view": "cards",
        "views": ["table", "cards"],
        "field.0.key": "", "field.0.label": "City", "field.0.kind": "text",
        "field.0.shown_to": "colleagues", "field.0.hint": "Where", "field.0.required": "1",
        "field.0.in_lists": "1",
        "field.1.key": "", "field.1.label": "Terms", "field.1.kind": "choice",
        "field.1.shown_to": "agents", "field.1.choices": "30 days\r\n\r\n 60 days ",
        "field.2.key": "", "field.2.label": "Contact", "field.2.kind": "link",
        "field.2.shown_to": "agents", "field.2.to": ["suppliers"],
        **more,
    }  # fmt: skip


def test_a_type_is_made_on_screen(
    screens: Screens, levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    screens.sign_in(curator)
    assert 'name="field.0.label"' in screens.page(f"/{sales}/types/new")
    page = screens.done(f"/{sales}/types", **_type())
    assert "Saved." in page and "Deals" in page and "Suppliers" in page
    (made,) = [
        t for t in curator.ok("GET", f"/v1/spaces/{sales}/types")["types"] if t["name"] == "Deal"
    ]
    assert (made["about"], made["icon"], made["title_label"]) == ("What we sell", "truck", "Name")
    assert made["views"] == ["cards", "table"]
    city, terms, contact = made["fields"]
    assert city["required"] and city["in_lists"] and city["shown_to"] == "colleagues"
    assert city["hint"] == "Where" and not terms["in_lists"]
    assert terms["choices"] == ["30 days", "60 days"] and contact["to"] == ["suppliers"]

    # The form to change it has everything in it.
    form = screens.page(f"/{sales}/types/{made['id']}")
    assert 'value="truck" checked' in form and "30 days\n60 days" in form
    assert 'name="field.2.to" value="suppliers" checked' in form
    changed = _type(
        type_id=made["id"], version="1", **{f"field.{n}.key": k for n, k in enumerate(
            ("city", "terms", "contact"))},
        **{"field.1.hidden": "1", "field.3.key": "", "field.3.label": "New",
           "field.3.kind": "tags", "field.3.shown_to": "agents"},
    )  # fmt: skip
    screens.done(f"/{sales}/types", **changed)
    (made,) = [
        t for t in curator.ok("GET", f"/v1/spaces/{sales}/types")["types"] if t["name"] == "Deal"
    ]
    assert [f["key"] for f in made["fields"]] == ["city", "terms", "contact", "new"]
    assert [f["key"] for f in made["fields"] if f["hidden"]] == ["terms"]
    # Meanwhile changed by someone else.
    r = screens.post(f"/{sales}/types", **changed)
    assert r.status_code == 409 and "Someone changed this type meanwhile." in r.text
    assert 'value="New"' in r.text
    page = screens.done(f"/{sales}/types/{made['id']}/remove")
    assert "no longer offered" in page and "Deals" not in _text(page).split("From elsewhere")[0]
    assert [t.id for t in levels.rows(EntryType)] == [supplier]


def test_a_type_is_built_field_by_field(
    screens: Screens, levels: Levels, curator: Person, sales: str
) -> None:
    """Nothing is kept until it is saved."""
    screens.sign_in(curator)

    def _labels(**form: Any) -> list[str]:
        r = screens.browser.post(
            f"/kb/spaces/{sales}/types", data=_type(**form), headers={"HX-Request": "true"}
        )
        assert r.status_code == 200 and r.text.lstrip().startswith("<form")
        return re.findall(r'name="field\.\d+\.label" value="([^"]*)"', r.text)

    assert _labels(do="add") == ["City", "Terms", "Contact", ""]
    assert _labels(do="up-1") == ["Terms", "City", "Contact"]
    assert _labels(do="down-1") == ["City", "Contact", "Terms"]
    assert _labels(do="drop-0") == ["Terms", "Contact"]
    for nothing in ("", "up-0", "down-2", "drop-9", "drop--1", "drop-x", "up-²", "explode"):
        assert _labels(do=nothing) == ["City", "Terms", "Contact"], nothing
    # One that is kept already is hidden, not dropped.
    assert _labels(do="drop-0", **{"field.0.key": "city"}) == ["City", "Terms", "Contact"]
    assert _labels(do="", version="²") == ["City", "Terms", "Contact"]
    # Without htmx the page comes back whole.
    r = screens.post(f"/{sales}/types", **_type(do="add"))
    assert r.status_code == 200 and "<html" in r.text
    assert levels.rows(EntryType) == []


def test_what_is_folded_stays_folded(screens: Screens, curator: Person, sales: str) -> None:
    """A field's fold goes where the field goes; a choice with nothing to choose is open."""
    screens.sign_in(curator)

    def _open(**form: Any) -> tuple[list[str], list[str]]:
        r = screens.browser.post(
            f"/kb/spaces/{sales}/types", data=_type(**form), headers={"HX-Request": "true"}
        )
        assert r.status_code == 200
        fields = re.findall(r'name="field\.\d+\.label" value="([^"]*)"', r.text)
        ticked = re.findall(r'name="(field\.\d+)\.open" value="1" checked', r.text)
        folds = re.findall(r'name="fold\.(\w+)" value="1" checked', r.text)
        return [fields[int(x.split(".")[1])] for x in ticked], folds

    assert _open(do="add") == ([], [])
    folded = {"field.0.open": "1", "fold.more": "1"}
    assert _open(do="add", **folded) == (["City"], ["more"])
    assert _open(do="down-0", **folded) == (["City"], ["more"])
    assert _open(do="add", **{"field.1.choices": "", "fold.icons": "1"}) == (["Terms"], ["icons"])
    assert _open(do="add", **{"field.1.choices": "a\r\nA"}) == (["Terms"], [])
    # The folded icons show the one ticked: an icon kb-ui has not is shown, and kept, as a tag.
    for named, ticked in (("truck", "truck"), ("not-an-icon", "tag")):
        r = screens.browser.post(
            f"/kb/spaces/{sales}/types", data=_type(do="add", icon=named),
            headers={"HX-Request": "true"},
        )  # fmt: skip
        assert re.findall(r'name="icon" value="([\w-]+)" checked', r.text) == [ticked]
    # Saved, the folds are nothing kb-api hears of.
    page = screens.done(f"/{sales}/types", **_type(**folded))
    assert "Saved." in page


def test_a_types_views_keep_their_order(screens: Screens, curator: Person, sales: str) -> None:
    """Its lists show them in that order: saving it changes nothing of it."""
    status = {"key": "status", "label": "Status", "kind": "choice", "choices": ["Open", "Won"]}
    body = {"name": "Deal", "plural": "Deals", "views": ["cards", "board", "table"]}
    kind = curator.ok("POST", f"/v1/spaces/{sales}/types", json={**body, "fields": [status]})
    screens.sign_in(curator)
    form = screens.page(f"/{sales}/types/{kind['id']}")
    order = re.findall(r'name="views" value="(\w+)"', form)
    assert order[:3] == ["cards", "board", "table"]
    screens.done(f"/{sales}/types", **{
        "do": "save", "type_id": kind["id"], "version": "1", "name": "Deal", "plural": "Deals",
        "view": "cards", "views": order[:3], "field.0.key": "status", "field.0.label": "Status",
        "field.0.kind": "choice", "field.0.shown_to": "agents", "field.0.choices": "Open\r\nWon",
    })  # fmt: skip
    (made,) = curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
    assert (made["version"], made["views"]) == (2, ["cards", "board", "table"])


def test_a_field_that_becomes_another_kind(
    screens: Screens, curator: Person, sales: str
) -> None:
    """What only its earlier kind has is left behind."""
    left = {"long": "1", "required": "1", "choices": "a\r\nb", "to": "suppliers"}
    form = _type(**{"field.1.kind": "yes_no", "field.2.kind": "number"})
    for n in (1, 2):
        form |= {f"field.{n}.{k}": v for k, v in left.items()}
    screens.sign_in(curator)
    screens.done(f"/{sales}/types", **form)
    (made,) = curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
    for field in made["fields"][1:]:
        assert not field["long"] and not field["choices"] and not field["to"], field
    assert [f["required"] for f in made["fields"]] == [True, False, True]


@pytest.mark.parametrize(
    ("changed", "told"),
    [
        ({"name": " "}, "The type needs a name"),
        ({"field.0.label": ""}, "Every field needs a name."),
        ({"field.1.choices": "\r\n"}, "“Terms” needs something to choose from."),
        ({"field.1.choices": "a\r\nA"}, "two of its choices are the same"),
    ],
)
def test_a_type_that_is_not_right(
    screens: Screens, levels: Levels, curator: Person, sales: str, changed: Any, told: str
) -> None:
    screens.sign_in(curator)
    r = screens.post(f"/{sales}/types", **_type(**changed))
    assert r.status_code == 422 and told in unescape(r.text)
    assert levels.rows(EntryType) == []


def test_types_from_elsewhere_are_not_changed_here(
    screens: Screens, curator: Person, sales: str, acme: str, supplier: str
) -> None:
    screens.sign_in(curator)
    page = screens.page(f"/{sales}/types")
    assert "Suppliers" in page and f"/types/{supplier}" not in page
    for path, form in (
        (f"/{sales}/types", _type(type_id=supplier)), (f"/{sales}/types/{supplier}/remove", {}),
    ):  # fmt: skip
        assert screens.post(path, **form).status_code == 404
    assert f"/types/{supplier}" in screens.page(f"/{acme}/types")


# ---- the installation's -----------------------------------------------------------------------


@pytest.fixture()
def root(levels: Levels) -> Person:
    """One of pacod-id's administrators."""
    return levels.person("root", "id.admin")


def test_pacod_ids_administrators_make_the_installations_types(
    screens: Screens, levels: Levels, root: Person, curator: Person, sales: str, supplier: str
) -> None:
    screens.sign_in(root)
    assert 'href="/kb/spaces/types"' in screens.page()
    assert "None yet." in screens.page("/types")
    # The form is the spaces' one; it leads to the installation's types alone.
    r = screens.browser.post(
        "/kb/spaces/types", data=_type(do="add", **{"field.2.to": []}),
        headers={"HX-Request": "true"},
    )  # fmt: skip
    assert r.status_code == 200 and r.text.lstrip().startswith("<form")
    assert 'action="/kb/spaces/types"' in r.text and 'hx-post="/kb/spaces/types"' in r.text
    assert 'value="suppliers"' not in r.text
    page = screens.done("/types", **_type(**{"field.2.to": []}))
    assert "Saved." in page and "Deals" in page and "kept here" in page
    (made,) = root.ok("GET", "/v1/types")["types"]
    assert (made["key"], made["space"], made["name"]) == ("deals", None, "Deal")
    (there,) = [
        t for t in curator.ok("GET", f"/v1/spaces/{sales}/types")["types"] if t["key"] == "deals"
    ]
    assert there["id"] == made["id"]
    # Changed.
    form = screens.page(f"/types/{made['id']}")
    assert 'action="/kb/spaces/types"' in form and "no longer counts" not in form
    assert 'type="checkbox" name="field.2.to" value="deals"' in form
    changed = _type(
        type_id=made["id"], version="1", **{f"field.{n}.key": k for n, k in enumerate(
            ("city", "terms", "contact"))},
        **{"field.2.to": [], "field.0.label": "Town"},
    )  # fmt: skip
    assert "Saved." in screens.done("/types", **changed)
    (made,) = root.ok("GET", "/v1/types")["types"]
    assert (made["version"], made["fields"][0]["label"]) == (2, "Town")
    r = screens.post("/types", **changed)
    assert r.status_code == 409 and "Someone changed this type meanwhile." in r.text
    # Removed: not in any space, but its row stays.
    page = screens.done(f"/types/{made['id']}/remove")
    assert "no longer offered" in page and "None yet." in page
    assert "deals" not in {
        t["key"] for t in curator.ok("GET", f"/v1/spaces/{sales}/types")["types"]
    }
    assert {t.id for t in levels.rows(EntryType) if t.retired} == {made["id"]}


def test_a_type_of_the_folder_is_taken_over_on_screen(
    screens: Screens, levels: Levels, root: Person, curator: Person, acme: str, tmp_path: Path
) -> None:
    folder = tmp_path / "types"
    folder.mkdir()
    (folder / "10-people.yaml").write_text(
        "key: people\nname: Person\nplural: People\nfields:\n"
        "  - {key: organisation, label: Organisation, kind: text}\n"
    )
    with levels.service.db.session() as s:
        assert types.sync_folder(s, types.read_folder(folder)) == []
    screens.sign_in(root)
    page = screens.page("/types")
    assert "People" in page and "follows its file" in page
    assert "that file no longer counts" in screens.page("/types/std_people")
    form = {
        "do": "save", "type_id": "std_people", "version": "1", "name": "Person",
        "plural": "People", "view": "table", "views": ["table"],
        "field.0.key": "organisation", "field.0.label": "Company", "field.0.kind": "text",
        "field.0.shown_to": "agents",
        "field.1.key": "", "field.1.label": "Role", "field.1.kind": "text",
        "field.1.shown_to": "agents",
    }  # fmt: skip
    page = screens.done("/types", **form)
    assert "kept here" in page and "follows its file" not in page
    assert "that file no longer counts" not in screens.page("/types/std_people")
    with levels.service.db.session() as s:
        assert types.sync_folder(s, types.read_folder(folder)) == []
    (row,) = levels.rows(EntryType)
    assert row.on_screen and row.version == 2
    # A space's Types lead there, for pacod-id's administrators.
    levels.give(root.sub, "kb.org_curator", *levels.at())
    assert 'href="/kb/spaces/types/std_people"' in screens.page(f"/{acme}/types")
    screens.sign_in(curator)
    page = screens.page(f"/{acme}/types")
    assert "People" in page and "/kb/spaces/types/std_people" not in page


def test_only_pacod_ids_administrators_reach_the_installations_types(
    screens: Screens, levels: Levels, curator: Person, acme: str
) -> None:
    screens.sign_in(curator)
    assert "/kb/spaces/types" not in screens.page()
    for path in ("/types", "/types/new", "/types/std_x"):
        assert screens.get(path).status_code == 403, path
    assert screens.post("/types", **_type(do="add")).status_code == 403
    assert screens.post("/types", **_type()).status_code == 403
    assert screens.post("/types/std_x/remove").status_code == 403
    assert levels.rows(EntryType) == []


@pytest.fixture()
def written(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A folder of types kb-api writes into; asked for before kb-api starts."""
    folder = tmp_path / "types"
    folder.mkdir()
    (folder / "10-people.yaml").write_text(
        "key: people\nname: Person\nplural: People\nfields:\n"
        "  - {key: organisation, label: Organisation, kind: text}\n"
    )
    monkeypatch.setenv("KB_TYPES_DIR", str(folder))
    monkeypatch.setenv("KB_TYPES_MODE", "rw")
    return folder


def test_what_is_saved_here_is_written_into_the_folder(
    written: Path, screens: Screens, root: Person
) -> None:
    screens.sign_in(root)
    page = screens.page("/types")
    assert "what is made, changed or removed here is written there too" in page
    assert "follows its file" in page
    assert "Saving writes a file for it" in screens.page("/types/new")
    page = screens.done("/types", **_type(**{"field.2.to": []}))
    assert "Saved." in page and "kept here" not in page
    assert sorted(p.name for p in written.iterdir()) == ["10-people.yaml", "20-deals.yaml"]
    assert "Saving writes its file" in screens.page("/types/std_people")
    # A folder it cannot write in: the screen keeps the type, and says so.
    (written / "30-broken.yaml").write_text("key: [")
    form = {
        "do": "save", "type_id": "std_people", "version": "1", "name": "Person",
        "plural": "People", "view": "table", "views": ["table"],
        "field.0.key": "organisation", "field.0.label": "Company", "field.0.kind": "text",
        "field.0.shown_to": "agents",
    }  # fmt: skip
    page = screens.done("/types", **form)
    assert "Its file could not be written" in page and "kept here" in page
    (deals,) = [t for t in root.ok("GET", "/v1/types")["types"] if t["key"] == "deals"]
    page = screens.done(f"/types/{deals['id']}/remove")
    assert "Its file could not be taken away" in page and (written / "20-deals.yaml").exists()


# ---- what the UI knows of kb-api's fields ------------------------------------------------------


def test_the_ui_knows_every_kind_of_field(kb: Any) -> None:
    assert set(entry_fields.KINDS) == set(KB_API_KINDS)
    assert set(entry_fields.SHOWN_TO) == set(ShownTo.__args__)


def test_icons(kb: Any) -> None:
    for name in TYPE_ICONS:
        assert type_icon(name) == icon(name)
    assert type_icon("nonsense") == icon("tag")


def test_numbers_and_sites(kb: Any) -> None:
    assert [entry_fields.grouped(x) for x in ("1250000.5", "-1000", "0", "x")] == [
        "1,250,000.5", "-1,000", "0", "x",
    ]
    assert entry_fields.site("https://www.example.test:8080/a") == "example.test"
    assert entry_fields.site("https://[bad") == "https://[bad"
