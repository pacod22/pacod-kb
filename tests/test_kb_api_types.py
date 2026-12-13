"""The types of entries in kb-api: the folder's, and those made on screen (kb_api/types.py)."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import pytest

from kb_api import types
from kb_api.db import Audit, Entry, EntryType
from kb_api.fields import Definition, definition
from tests.levels_support import Levels, Person, levels_database, levels_running
from tests.pipeline_support import Kb

CITY = {"key": "city", "label": "City", "kind": "text"}
NOTES = {"key": "notes", "label": "Notes", "kind": "text", "shown_to": "owner"}
SEE = {"key": "see", "label": "See also", "kind": "link"}
PAPERS = {"key": "papers", "label": "Papers", "kind": "file"}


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


def _code(r: Any) -> tuple[int, str]:
    return r.status_code, r.json()["error"]["code"]


def _types(person: Person, space: str) -> dict[str, dict[str, Any]]:
    found = person.ok("GET", f"/v1/spaces/{space}/types")["types"]
    return {t["key"]: t for t in found}


def _body(*fields: dict[str, Any], name: str = "Supplier", **more: Any) -> dict[str, Any]:
    return {"name": name, "plural": f"{name}s", "fields": list(fields), **more}


def _change(person: Person, kind: str, version: int, *fields: dict[str, Any]) -> Any:
    body = {"version": version, "definition": _body(*fields)}
    return person.call("PUT", f"/v1/types/{kind}", json=body)


# ---- made on screen -------------------------------------------------------------------------


def test_a_type_is_made_and_changed(levels: Levels, curator: Person, acme: str) -> None:
    body = _body(
        {"label": "Città di Roma!", "kind": "text"}, {"label": "città di roma", "kind": "date"},
        {"label": "2nd", "kind": "number"}, {"label": "Град", "kind": "text"}, CITY,
        about="Who sells to us", icon="truck", views=["cards"],
    )  # fmt: skip
    made = curator.ok("POST", f"/v1/spaces/{acme}/types", json=body)
    assert [f["key"] for f in made["fields"]] == [
        "citta_di_roma", "citta_di_roma_2", "x_2nd", "x", "city",
    ]  # fmt: skip
    assert (made["key"], made["space"], made["version"]) == ("suppliers", acme, 1)
    assert (made["about"], made["icon"], made["views"]) == ("Who sells to us", "truck", ["cards"])
    again = curator.ok("POST", f"/v1/spaces/{acme}/types", json=_body(CITY))
    assert again["key"] == "suppliers_2" and again["id"] != made["id"]

    fields = [{**f, "hidden": f["key"] == "x"} for f in made["fields"]]
    changed = _change(curator, made["id"], 1, *fields, {"label": "New", "kind": "tags"}).json()
    assert changed["version"] == 2 and changed["fields"][-1]["key"] == "new"
    assert [f["key"] for f in changed["fields"] if f["hidden"]] == ["x"]
    assert _code(_change(curator, made["id"], 1, *fields)) == (409, "changed")
    log = [a.action for a in levels.rows(Audit) if a.action.startswith("type.")]
    assert log == ["type.added", "type.added", "type.changed"]


@pytest.mark.parametrize(
    "body",
    [
        {}, {"name": "X"}, {**_body(CITY), "fields": "none"}, {**_body(CITY), "fields": ["x"]},
        _body({"label": "", "kind": "text"}), _body({"label": "A", "kind": "colour"}),
        _body(CITY, CITY), _body(CITY, nonsense=1), _body({"kind": "text"}),
    ],
)  # fmt: skip
def test_a_type_that_is_not_right(curator: Person, acme: str, body: dict[str, Any]) -> None:
    assert _code(curator.post(f"/v1/spaces/{acme}/types", body)) == (422, "bad_definition")
    assert _types(curator, acme) == {}


def test_a_field_neither_goes_nor_becomes_another(curator: Person, acme: str) -> None:
    kind = curator.makes_type(acme, CITY, SEE)
    r = _change(curator, kind, 1, CITY)
    assert _code(r) == (422, "field_gone") and "“See also” can be hidden" in r.text
    r = _change(curator, kind, 1, {**CITY, "kind": "yes_no"}, SEE)
    assert _code(r) == (422, "field_kind") and "“City” stays a text field." in r.text
    assert _change(curator, kind, 1, SEE, {**CITY, "label": "Town"}).status_code == 200


def test_what_colleagues_see_does_not_become_the_owners(
    curator: Person, acme: str, sales: str
) -> None:
    """It would be there still, and nobody could see it or take it away."""
    kind = curator.makes_type(acme, CITY, SEE, PAPERS, NOTES)
    own = {f["key"]: {**f, "shown_to": "owner"} for f in (CITY, SEE, PAPERS)}
    mine = curator.writes(curator.private(), kind, "Mine", city="Sofia")
    shared = curator.writes(sales, kind, "Bolt", city="Sofia", see=[mine["id"]])
    r = curator.call(
        "POST", f"/v1/entries/{shared['id']}/files", data={"field": "papers"},
        files={"file": ("a.md", b"# A\n\nText.\n")},
    )  # fmt: skip
    assert r.status_code == 202
    for key in own:
        fields = [own[key] if f["key"] == key else f for f in (CITY, SEE, PAPERS, NOTES)]
        assert _code(_change(curator, kind, 1, *fields)) == (422, "field_shared"), key
    assert curator.saves(shared, city=None).status_code == 200
    r = _change(curator, kind, 1, own["city"], SEE, PAPERS, NOTES)
    assert r.status_code == 200, r.text
    assert curator.entry(mine["id"])["values"] == {"city": "Sofia"}


def test_a_change_of_type_reaches_its_entries(
    levels: Levels, curator: Person, acme: str, sales: str
) -> None:
    kind = curator.makes_type(acme, CITY, name="Supplier")
    made = curator.writes(sales, kind, "Bolt", city="Sofia")
    private = curator.writes(curator.private(), kind, "Own", city="Sofia")
    levels.settle()
    assert "Sofia" in curator.found("where?")
    # For colleagues only: agents' search has it no longer, people's has.
    assert _change(curator, kind, 1, {**CITY, "shown_to": "colleagues"}).status_code == 200
    levels.settle()
    assert "Sofia" not in curator.found("where?")
    found = curator.ok("POST", "/v1/search", json={"query": "sofia"})["entries"]
    assert {e["id"] for e in found} == {made["id"], private["id"]}
    # Hidden: neither has.
    assert _change(curator, kind, 2, {**CITY, "hidden": True}).status_code == 200
    assert curator.ok("POST", "/v1/search", json={"query": "sofia"})["entries"] == []
    assert curator.entry(made["id"])["values"] == {}
    # Shown again, it is as it was.
    assert _change(curator, kind, 3, CITY).status_code == 200
    levels.settle()
    assert curator.entry(made["id"])["values"] == {"city": "Sofia"}
    assert "Sofia" in curator.found("where?")


def test_a_removed_type_keeps_its_entries(
    levels: Levels, curator: Person, member: Person, acme: str
) -> None:
    unused = curator.makes_type(acme, CITY, name="Unused")
    used = curator.makes_type(acme, CITY, name="Used")
    made = member.writes(member.private(), used, "Own", city="Sofia")
    # Whether someone keeps entries of it in private is not told.
    answers = [curator.ok("DELETE", f"/v1/types/{kind}") for kind in (unused, used)]
    assert answers == [{"removed": unused}, {"removed": used}]
    assert _types(curator, acme) == {}
    assert [t.id for t in levels.rows(EntryType)] == [used]
    for kind in (unused, used):
        assert _code(curator.call("DELETE", f"/v1/types/{kind}"))[0] == 404
        assert _change(curator, kind, 1, CITY).status_code == 404
        r = member.post(f"/v1/spaces/{member.private()}/entries", {"type": kind, "title": "T"})
        assert _code(r) == (422, "bad_type")
    # Its owner goes on as before.
    assert _types(member, member.private())["useds"]["retired"] is True
    assert member.saves(made, city="Varna").json()["values"] == {"city": "Varna"}
    assert _types(member, acme) == {}


# ---- the folder -----------------------------------------------------------------------------


def _file(folder: Path, name: str, *fields: dict[str, Any], **more: Any) -> None:
    body = {"key": Path(name).stem.split("-")[-1], **_body(*fields), **more}
    (folder / name).write_text(json.dumps(body))  # JSON is YAML


def _sync(levels: Levels, folder: Path) -> list[str]:
    with levels.service.db.session() as s:
        return types.sync_folder(s, types.read_folder(folder))


def test_the_folders_types_are_everywhere(
    kb: Kb, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    folder = tmp_path / "types"
    folder.mkdir()
    _file(folder, "20-suppliers.yaml", CITY)
    (folder / "10-ideas.yml").write_text(
        "key: ideas\nname: Idea\nplural: Ideas\nfields:\n  - {key: a, label: A, kind: text}\n"
    )
    (folder / "README.md").write_text("not a type")
    monkeypatch.setenv("KB_TYPES_DIR", str(folder))
    with levels_database(kb.storage, tmp_path) as database:
        with levels_running(kb, database, monkeypatch) as levels:
            acme = levels.add_organisation()
            curator = levels.person("curator", "kb.org_curator", *levels.at())
            sales = levels.workspace(curator, acme)
            fake = levels.fake
            for space in (acme, sales, curator.private()):
                assert list(_types(curator, space)) == ["ideas", "suppliers"]
            found = _types(curator, sales)["suppliers"]
            assert (found["id"], found["space"]) == ("std_suppliers", None)
            made = curator.writes(sales, "std_suppliers", "Bolt", city="Sofia")
            # They come from the files, and nobody but pacod-id's administrators changes them on
            # screen.
            assert _change(curator, "std_suppliers", 1, CITY).status_code == 404
            assert curator.call("DELETE", "/v1/types/std_suppliers").status_code == 404
            # One made on screen gets another key.
            own = curator.ok("POST", f"/v1/spaces/{acme}/types", json=_body(CITY))
            assert own["key"] == "suppliers_2"
        # The files change, and kb-api starts again.
        (folder / "10-ideas.yml").unlink()
        _file(folder, "20-suppliers.yaml", {**CITY, "label": "Town"})
        with levels_running(kb, database, monkeypatch, fake) as levels:
            curator = Person(levels, curator.sub)
            found = _types(curator, sales)
            assert set(found) == {"suppliers", "suppliers_2"}
            assert found["suppliers"]["fields"][0]["label"] == "Town"
            assert curator.entry(made["id"])["values"] == {"city": "Sofia"}


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_the_folder_changes(levels: Levels, curator: Person, sales: str, tmp_path: Path) -> None:
    folder = tmp_path / "types"
    folder.mkdir()
    date = {"key": "since", "label": "Since", "kind": "date"}
    _file(folder, "suppliers.yaml", CITY, date, SEE, PAPERS)
    assert _sync(levels, folder) == []
    made = curator.writes(sales, "std_suppliers", "Bolt", city="Sofia")

    def _fields() -> dict[str, dict[str, Any]]:
        (found,) = (t for k, t in _types(curator, sales).items() if k == "suppliers")
        return {f["key"]: f for f in found["fields"]}

    # A field that holds nothing may go, or become another; what another one holds stays.
    _file(folder, "suppliers.yaml", {**date, "kind": "text"})
    assert _sync(levels, folder) == []
    assert list(_fields()) == ["since", "city"] and _fields()["since"]["kind"] == "text"
    assert _fields()["city"]["hidden"] is True
    assert curator.entry(made["id"])["values"] == {}
    # It comes back as it was.
    _file(folder, "suppliers.yaml", CITY, date)
    assert _sync(levels, folder) == []
    assert curator.entry(made["id"])["values"] == {"city": "Sofia"}
    # What would lose something is left undone, and said.
    before = _fields()
    for fields, problem in (
        ([{**CITY, "kind": "number"}, date], "suppliers: the field city holds something"),
        ([{**CITY, "shown_to": "owner"}, date], "suppliers: “City” is filled in where"),
    ):
        _file(folder, "suppliers.yaml", *fields)
        (told,) = _sync(levels, folder)
        assert told.startswith(problem) and _fields() == before
    # Nothing changed: nothing is written again.
    _file(folder, "suppliers.yaml", CITY, date)
    _sync(levels, folder)
    (row,) = levels.rows(EntryType)
    version = row.version
    _sync(levels, folder)
    assert levels.rows(EntryType)[0].version == version


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_a_type_taken_from_the_folder(
    levels: Levels, curator: Person, sales: str, tmp_path: Path
) -> None:
    folder = tmp_path / "types"
    folder.mkdir()
    _file(folder, "suppliers.yaml", CITY)
    _file(folder, "ideas.yaml", CITY)
    assert _sync(levels, folder) == []
    made = curator.writes(sales, "std_suppliers", "Bolt")
    (folder / "suppliers.yaml").write_text("key: [")
    (folder / "ideas.yaml").unlink()
    (told,) = _sync(levels, folder)
    assert told.startswith("suppliers.yaml: ")
    # With a file nobody can read, none counts as taken away.
    assert set(_types(curator, sales)) == {"suppliers", "ideas"}
    (folder / "suppliers.yaml").unlink()
    assert _sync(levels, folder) == []
    found = _types(curator, sales)
    assert set(found) == {"suppliers"} and found["suppliers"]["retired"] is True
    assert curator.saves(made, city="Sofia").status_code == 200
    r = curator.post(f"/v1/spaces/{sales}/entries", {"type": "std_suppliers", "title": "T"})
    assert _code(r) == (422, "bad_type")
    _file(folder, "suppliers.yaml", CITY)
    assert _sync(levels, folder) == []
    assert _types(curator, sales)["suppliers"]["retired"] is False
    assert [e.title for e in levels.rows(Entry)] == ["Bolt"]


def test_a_folder_with_mistakes(tmp_path: Path) -> None:
    folder = tmp_path / "types"
    assert types.read_folder(None) == types.Folder()
    assert types.read_folder(folder).problems == [f"{folder} is not a folder"]
    folder.mkdir()
    _file(folder, "1-good.yaml", CITY)
    _file(folder, "2-twice.yaml", CITY, key="good")
    _file(folder, "3-kind.yaml", {**CITY, "kind": "colour"})
    _file(folder, "4-key.yaml", CITY, key="A B")
    _file(folder, "5-more.yaml", CITY, nonsense=1)
    (folder / "6-empty.yaml").write_text("")
    (folder / "7-list.yaml").write_text("- a\n- b\n")
    (folder / "8-code.yaml").write_text("!!python/object/apply:os.system ['true']\n")
    (folder / "9-bytes.yaml").write_bytes(b"\xff\xfe\x00")
    found = types.read_folder(folder)
    assert [t.key for t in found.types] == ["good"]
    assert [p.split(":")[0] for p in found.problems] == [
        "2-twice.yaml", "3-kind.yaml", "4-key.yaml", "5-more.yaml", "6-empty.yaml",
        "7-list.yaml", "8-code.yaml", "9-bytes.yaml",
    ]  # fmt: skip
    assert "fields.0.kind" in found.problems[1]


def test_more_fields_than_a_type_may_have(levels: Levels, curator: Person, sales: str) -> None:
    """Those a file left out that hold something count too."""
    many = [{**CITY, "key": f"k{n}"} for n in range(60)]
    first = types.Folder([types.FolderType(key="big", **_body(*many))])
    second = types.Folder([types.FolderType(key="big", **_body(*(
        {**CITY, "key": f"n{n}"} for n in range(60)
    )))])  # fmt: skip
    with levels.service.db.session() as s:
        assert types.sync_folder(s, first) == []
    curator.writes(sales, "std_big", "Bolt", k0="x")
    with levels.service.db.session() as s:
        (told,) = types.sync_folder(s, second)
    assert told.startswith("big: with the fields still in use")
    (row,) = levels.rows(EntryType)
    assert definition(row.definition).fields[0].key == "k0"


# ---- the installation's, on screen ------------------------------------------------------------


@pytest.fixture()
def root(levels: Levels) -> Person:
    """One of pacod-id's administrators."""
    return levels.person("root", "id.admin")


def _installation(person: Person) -> dict[str, dict[str, Any]]:
    return {t["key"]: t for t in person.ok("GET", "/v1/types")["types"]}


def test_pacod_ids_administrators_make_the_installations_types(
    levels: Levels, root: Person, curator: Person, member: Person, acme: str, sales: str
) -> None:
    for person in (curator, member):
        assert _code(person.call("GET", "/v1/types")) == (403, "not_allowed")
        assert _code(person.post("/v1/types", _body(CITY))) == (403, "not_allowed")
    made = root.ok("POST", "/v1/types", json=_body(CITY))
    assert made["id"].startswith("typ_")
    assert (made["key"], made["space"], made["on_screen"]) == ("suppliers", None, True)
    for space in (acme, sales, curator.private()):
        found = _types(curator, space)["suppliers"]
        assert (found["id"], found["space"]) == (made["id"], None)
    # They see what it is, but nothing of how much there is of it.
    curator.writes(sales, made["id"], "Bolt", city="Sofia")
    answer = root.ok("GET", "/v1/types")
    (listed,) = answer["types"]
    assert listed["id"] == made["id"] and "entries" not in listed
    assert answer["writes_files"] is False  # unless KB_TYPES_MODE says so
    # Only they change it.
    for person in (curator, member):
        assert _change(person, made["id"], 1, CITY).status_code == 404
        assert person.call("DELETE", f"/v1/types/{made['id']}").status_code == 404
    changed = _change(root, made["id"], 1, CITY, {"label": "Since", "kind": "date"})
    assert changed.status_code == 200 and changed.json()["version"] == 2
    # pacod-id's administrators change no space's.
    own = curator.makes_type(acme, CITY)
    assert _change(root, own, 1, CITY).status_code == 404
    log = [(a.action, a.space_id) for a in levels.rows(Audit) if a.subject == made["id"]]
    assert log == [("type.added", ""), ("type.changed", "")]


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_the_installations_types_have_keys_of_their_own(
    levels: Levels, root: Person, curator: Person, acme: str, sales: str, tmp_path: Path
) -> None:
    """A type is told apart from the others by its key wherever it is."""
    folder = tmp_path / "types"
    folder.mkdir()
    _file(folder, "20-ideas.yaml", CITY)
    _file(folder, "10-terms.yaml", CITY)
    assert _sync(levels, folder) == []
    curator.makes_type(sales, CITY, name="Supplier")
    made = [
        root.ok("POST", "/v1/types", json=_body(CITY, name=name))["key"]
        for name in ("Supplier", "Idea", "Zebra", "Apple")
    ]
    assert made == ["suppliers_2", "ideas_2", "zebras", "apples"]
    assert curator.ok("POST", f"/v1/spaces/{acme}/types", json=_body(CITY, name="Zebra"))[
        "key"
    ] == "zebras_2"
    # The folder's first, in the order of the files; then those made on screen.
    assert list(_types(curator, acme)) == [
        "terms", "ideas", "apples", "ideas_2", "suppliers_2", "zebras", "zebras_2",
    ]  # fmt: skip
    assert list(_installation(root)) == ["terms", "ideas", "apples", "ideas_2", "suppliers_2",
                                         "zebras"]  # fmt: skip


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_the_folder_leaves_alone_what_the_screen_decides(
    levels: Levels, root: Person, curator: Person, sales: str, tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
) -> None:  # fmt: skip
    caplog.set_level(logging.INFO, logger="kb_api.types")
    folder = tmp_path / "types"
    folder.mkdir()
    _file(folder, "10-suppliers.yaml", CITY)
    _file(folder, "20-ideas.yaml", CITY)
    assert _sync(levels, folder) == []
    assert {k: t["on_screen"] for k, t in _installation(root).items()} == {
        "suppliers": False, "ideas": False,
    }  # fmt: skip
    made = curator.writes(sales, "std_suppliers", "Bolt", city="Sofia")
    assert _change(root, "std_suppliers", 1, {**CITY, "label": "Town"}).status_code == 200
    assert _installation(root)["suppliers"]["on_screen"] is True
    # The file changes: it no longer counts, and the log says so.
    _file(folder, "10-suppliers.yaml", {**CITY, "label": "Place"}, SEE)
    caplog.clear()
    assert _sync(levels, folder) == []
    assert "kb-api ignores 10-suppliers.yaml" in caplog.text
    found = _types(curator, sales)["suppliers"]
    assert ([f["label"] for f in found["fields"]], found["version"]) == (["Town"], 2)
    # Removed on screen, a type stays retired, with its file and without.
    answers = [root.ok("DELETE", f"/v1/types/{kind}") for kind in ("std_ideas", "std_suppliers")]
    assert answers == [{"removed": "std_ideas"}, {"removed": "std_suppliers"}]
    for files in (True, False):
        if not files:
            for file in folder.iterdir():
                file.unlink()
        assert _sync(levels, folder) == []
        assert {(t.id, t.retired, t.on_screen) for t in levels.rows(EntryType)} == {
            ("std_ideas", True, True), ("std_suppliers", True, True),
        }  # fmt: skip
        assert _installation(root) == {}
    # Its entries go on as before; no new one comes.
    assert curator.saves(made, city="Varna").status_code == 200
    r = curator.post(f"/v1/spaces/{sales}/entries", {"type": "std_suppliers", "title": "T"})
    assert _code(r) == (422, "bad_type")


@pytest.mark.parametrize("kb", ["filesystem"], indirect=True)
def test_a_file_does_not_take_the_key_of_a_type_made_on_screen(
    levels: Levels, root: Person, tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="kb_api.types")
    made = root.ok("POST", "/v1/types", json=_body(CITY, name="Project"))
    folder = tmp_path / "types"
    folder.mkdir()
    _file(folder, "projects.yaml", CITY, SEE)
    assert _sync(levels, folder) == []
    assert "kb-api ignores projects.yaml" in caplog.text
    (folder / "projects.yaml").unlink()
    assert _sync(levels, folder) == []
    ((row_id, retired, fields),) = [
        (t.id, t.retired, definition(t.definition).fields) for t in levels.rows(EntryType)
    ]
    assert (row_id, retired, [f.key for f in fields]) == (made["id"], False, ["city"])


def test_an_administrator_learns_nothing_of_what_entries_hold(
    levels: Levels, root: Person, curator: Person, member: Person, sales: str
) -> None:
    kinds = {
        where: root.ok("POST", "/v1/types", json=_body(CITY, PAPERS, name=where))["id"]
        for where in ("Nowhere", "Private", "Shared")
    }
    member.writes(member.private(), kinds["Private"], "Own", city="Sofia")
    curator.writes(sales, kinds["Shared"], "Bolt", city="Sofia")
    owners = {**CITY, "shown_to": "owner"}
    answers = []
    for kind in kinds.values():
        for fields in ((owners, PAPERS), (CITY,), ({**CITY, "kind": "number"}, PAPERS)):
            r = _change(root, kind, 1, *fields)
            answers.append((kind, r.status_code, r.json()))
    told = {kind: [a[1:] for a in answers if a[0] == kind] for kind in kinds.values()}
    assert told[kinds["Nowhere"]] == told[kinds["Private"]] == told[kinds["Shared"]]
    assert [status for status, _ in told[kinds["Nowhere"]]] == [422, 422, 422]
    removed = [root.ok("DELETE", f"/v1/types/{kind}") for kind in kinds.values()]
    assert removed == [{"removed": kind} for kind in kinds.values()]
    assert all(t.retired and t.on_screen for t in levels.rows(EntryType))


# ---- the folder, written from the screen ----------------------------------------------------

PEOPLE = (
    "key: people\nname: Person\nplural: People\n"
    "fields:\n  - {key: org, label: Organisation, kind: text}\n"
)


def _written(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A folder of types that kb-api, started after this, writes into."""
    folder = tmp_path / "types"
    folder.mkdir()
    (folder / "10-people.yaml").write_text(PEOPLE)
    _file(folder, "90-ideas.yaml", CITY)
    monkeypatch.setenv("KB_TYPES_DIR", str(folder))
    monkeypatch.setenv("KB_TYPES_MODE", "rw")
    return folder


def _people(version: int, *fields: dict[str, Any]) -> dict[str, Any]:
    body = {"name": "Person", "plural": "People", "fields": list(fields)}
    return {"version": version, "definition": body}


def test_a_file_says_what_the_type_says(tmp_path: Path) -> None:
    made = Definition.model_validate(_body(
        {**CITY, "required": True, "in_lists": True, "hint": "Where — and “why”: #1"},
        {"key": "rating", "label": "Rating", "kind": "choice", "choices": ["Good", "So: so", "1"]},
        {"key": "see", "label": "See also", "kind": "link", "to": ["people"]},
        {"key": "since", "label": "Since", "kind": "date"},
        {"key": "site", "label": "Site", "kind": "web", "watched": True},
        {**NOTES, "long": True, "hidden": True}, PAPERS,
        about="Whom we buy from: «all»", icon="truck", people=True, views=["board", "table"],
        board_by="rating", starts="since", title_label="Company",
    ))  # fmt: skip
    text = types.file_text("suppliers", made)
    assert text.startswith("# Written by kb-api") and types.read_back(text) == made
    folder = tmp_path / "types"
    folder.mkdir()
    assert types._next_name(folder, "x") == "10-x.yaml"
    _file(folder, "9-zeta.yaml", CITY)
    _file(folder, "10-alpha.yaml", CITY)
    (folder / "notes.txt").write_text("not a type")
    # Numbers count as numbers: 9 before 10, and 10 before 20.
    assert [t.key for t in types.read_folder(folder).types] == ["zeta", "alpha"]
    assert types.write_file(folder, "suppliers", made, new=True) == "20-suppliers.yaml"
    found = types.read_folder(folder)
    assert [t.key for t in found.types] == ["zeta", "alpha", "suppliers"]
    assert types.read_back((folder / "20-suppliers.yaml").read_text()) == made
    with pytest.raises(types.FolderTrouble, match="has the key suppliers already"):
        types.write_file(folder, "suppliers", made, new=True)
    # Written anew, in place of its own; nothing else is left there.
    less = Definition.model_validate(_body(CITY, name="Seller"))
    assert types.write_file(folder, "suppliers", less, new=False) == "20-suppliers.yaml"
    assert types.read_back((folder / "20-suppliers.yaml").read_text()) == less
    assert sorted(p.name for p in folder.iterdir()) == [
        "10-alpha.yaml", "20-suppliers.yaml", "9-zeta.yaml", "notes.txt",
    ]  # fmt: skip
    assert types.remove_file(folder, "suppliers") == "20-suppliers.yaml"
    assert types.remove_file(folder, "suppliers") is None
    # A file that cannot be read may be the type's: none is written over it, or beside it.
    (folder / "30-broken.yaml").write_text("key: [")
    for write in (
        lambda: types.write_file(folder, "alpha", less, new=False),
        lambda: types.write_file(folder, "other", less, new=True),
        lambda: types.remove_file(folder, "alpha"),
    ):
        with pytest.raises(types.FolderTrouble, match="30-broken.yaml"):
            write()
    assert sorted(p.name for p in folder.iterdir()) == [
        "10-alpha.yaml", "30-broken.yaml", "9-zeta.yaml", "notes.txt",
    ]  # fmt: skip


def test_what_the_screen_does_is_written_into_the_folder(
    kb: Kb, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="kb_api")
    folder = _written(tmp_path, monkeypatch)
    with levels_database(kb.storage, tmp_path) as database:
        with levels_running(kb, database, monkeypatch) as levels:
            acme = levels.add_organisation()
            root = levels.person("root", "id.admin")
            curator = levels.person("curator", "kb.org_curator", *levels.at())
            assert "kb-api writes the types changed on screen into the folder" in caplog.text
            assert root.ok("GET", "/v1/types")["writes_files"] is True
            # A new one gets a file after the others, and follows it.
            made = root.ok("POST", "/v1/types", json=_body(CITY))
            assert (made["key"], made["file"], made["on_screen"]) == (
                "suppliers", "100-suppliers.yaml", False,
            )  # fmt: skip
            written = {t.key: t for t in types.read_folder(folder).types}
            assert list(written) == ["people", "ideas", "suppliers"]
            # A change: its file anew, one written by hand too.
            company = {"key": "org", "label": "Company", "kind": "text"}
            role = {"label": "Role", "kind": "text"}
            changed = root.ok("PUT", "/v1/types/std_people", json=_people(1, company, role))
            assert (changed["file"], changed["on_screen"]) == ("10-people.yaml", False)
            people = types.read_back((folder / "10-people.yaml").read_text())
            assert [(f.key, f.label) for f in people.fields] == [
                ("org", "Company"), ("role", "Role"),
            ]  # fmt: skip
            # A space's type has no file.
            curator.makes_type(acme, CITY, name="Gadget")
            # Removed: its file goes.
            gone = root.ok("DELETE", "/v1/types/std_ideas")
            assert gone == {"removed": "std_ideas", "file": "90-ideas.yaml"}
            assert sorted(p.name for p in folder.iterdir()) == [
                "10-people.yaml", "100-suppliers.yaml",
            ]  # fmt: skip
            assert {k: t["on_screen"] for k, t in _installation(root).items()} == {
                "people": False, "suppliers": False,
            }  # fmt: skip
            rows = {t.id: (t.version, t.on_screen, t.retired) for t in levels.rows(EntryType)}
            fake = levels.fake
        # kb-api starts again: the files say what the screen did, and nothing changes.
        caplog.clear()
        with levels_running(kb, database, monkeypatch, fake) as levels:
            assert {
                t.id: (t.version, t.on_screen, t.retired) for t in levels.rows(EntryType)
            } == rows
            assert "ignores" not in caplog.text
            assert list(_installation(Person(levels, root.sub))) == ["people", "suppliers"]


def test_a_file_that_is_not_written_leaves_the_type_to_the_screen(
    kb: Kb, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    folder = _written(tmp_path, monkeypatch)
    with levels_database(kb.storage, tmp_path) as database:
        with levels_running(kb, database, monkeypatch) as levels:
            levels.add_organisation()
            root = levels.person("root", "id.admin")
            (folder / "50-broken.yaml").write_text("key: [")
            made = root.ok("POST", "/v1/types", json=_body(CITY))
            assert made["on_screen"] is True and "50-broken.yaml" in made["file_problem"]
            changed = root.ok("PUT", "/v1/types/std_people", json=_people(
                1, {"key": "org", "label": "Company", "kind": "text"},
            ))  # fmt: skip
            assert changed["on_screen"] is True and "50-broken.yaml" in changed["file_problem"]
            assert (folder / "10-people.yaml").read_text() == PEOPLE
            assert "The file of the type people was not written" in caplog.text
            # Once the folder is right again, the next change writes the file, which counts again.
            (folder / "50-broken.yaml").unlink()
            changed = root.ok("PUT", "/v1/types/std_people", json=_people(
                2, {"key": "org", "label": "Firm", "kind": "text"},
            ))  # fmt: skip
            assert (changed["file"], changed["on_screen"]) == ("10-people.yaml", False)
            assert "Firm" in (folder / "10-people.yaml").read_text()
