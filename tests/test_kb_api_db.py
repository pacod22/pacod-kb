"""kb-api's database: its migrations in SQLite and PostgreSQL, and its transactions."""

from __future__ import annotations

import asyncio
import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from sqlalchemy import Boolean, Integer, inspect, text
from sqlalchemy.exc import IntegrityError

from kb_api import db as db_module
from kb_api.db import MIGRATIONS, Audit, Base, Database, Document, Space, now, record
from kb_api.settings import database_url
from tests.levels_support import levels_database


@pytest.fixture(params=["sqlite", *(["postgres"] if os.environ.get("KB_TEST_PG_URL") else [])])
def database(
    request: pytest.FixtureRequest, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[Database]:
    with levels_database(request.param, tmp_path) as settings:
        for name, value in settings.items():
            monkeypatch.setenv(name, value)
        database = Database(database_url())
        assert database.sqlite is (request.param == "sqlite")
        yield database
        database.close()


def _space(space_id: str, **more: object) -> Space:
    values = {
        "id": space_id, "kind": "workspace", "organisation_id": "org_1", "owner": None,
        "name": space_id, "slug": "", "project": f"kbl_{space_id}", "project_made": False,
        "in_step": False, "status": "active", "created_at": now(), "created_by": "usr_1",
    }
    return Space(**{**values, **more})


# A space as a database of any version takes it.
OLD_SPACE = text(
    "INSERT INTO spaces (id, kind, organisation_id, name, slug, project, project_made, in_step,"
    " status, created_at, created_by) VALUES ('Sales', 'workspace', 'org_1', 'Sales', '',"
    " 'kbl_Sales', false, false, 'active', '2026', 'usr_1')"
)


def test_the_migrations_make_what_the_classes_say(database: Database) -> None:
    database.migrate()
    database.migrate()  # nothing left to do
    found = inspect(database.engine)
    assert set(found.get_table_names()) == {*Base.metadata.tables, "schema_version"}
    for name, table in Base.metadata.tables.items():
        columns = {c["name"]: c for c in found.get_columns(name)}
        assert set(columns) == {c.name for c in table.columns}, name
        for column in table.columns:
            made = columns[column.name]
            assert made["nullable"] is bool(column.nullable), (name, column.name)
            for sort in (Boolean, Integer):
                assert isinstance(made["type"], sort) is isinstance(column.type, sort), (
                    name, column.name,
                )


def test_a_later_migration_keeps_what_is_there(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    database.migrate()
    with database.session() as s:
        s.add(_space("Sales"))
    more = [*MIGRATIONS, ["ALTER TABLE spaces ADD COLUMN extra text"]]
    monkeypatch.setattr(db_module, "MIGRATIONS", more)
    database.migrate()
    with database.engine.connect() as con:
        assert con.execute(text("SELECT name, extra FROM spaces")).one() == ("Sales", None)


def test_documents_from_before_entries_stay(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:1])
    database.migrate()
    with database.session() as s:
        s.execute(OLD_SPACE)
        s.execute(
            text(
                "INSERT INTO documents VALUES"
                " ('doc_1', 'Sales', 'abc', 'a.md', 'A', false, 'ok', '', '', '2026', 'usr_1')"
            )
        )
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        (doc,) = s.query(db_module.Document)
        assert (doc.name, doc.entry_id, doc.field) == ("a.md", None, "")
    # A name is still there once in a space.
    with pytest.raises(IntegrityError), database.session() as s:
        s.add(
            db_module.Document(
                id="doc_2", space_id="Sales", doc_id="", name="a.md", title="", web=False,
                status="ok", error="", job_id="", added_at=now(), added_by="usr_1",
            )
        )  # fmt: skip


def test_entries_from_before_sharing_stay(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:2])
    database.migrate()
    with database.session() as s:
        s.execute(OLD_SPACE)
        for insert in (
            "INSERT INTO entry_types (id, space_id, key, definition, position, retired, version,"
            " changed_at, changed_by)"
            " VALUES ('typ_1', 'Sales', 'things', '{}', 0, false, 1, '2026', 'usr_1')",
            "INSERT INTO entries (id, space_id, type_id, title, data, version, status,"
            " search_text, wanted, indexed, sent, job_id, doc_id, held, created_at, created_by,"
            " changed_at, changed_by)"
            " VALUES ('ent_1', 'Sales', 'typ_1', 'Bolt', '{}', 1, 'active', '', '', '', '', '',"
            " '', false, '2026', 'usr_1', '2026', 'usr_1')",
        ):
            s.execute(text(insert))
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        (entry,) = s.query(db_module.Entry)
        assert (entry.title, entry.family) == ("Bolt", "ent_1")


def test_spaces_from_before_their_owners_could_lend_them_are_not_lent(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:4])
    database.migrate()
    with database.session() as s:
        s.execute(OLD_SPACE)
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        (space,) = s.query(Space)
        assert space.for_agents is False


def test_spaces_from_before_their_policy_keep_what_their_kind_did(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A shared space kept history, offered the reading options and no Advanced mode; the others
    the other way round (pacod-main proposals/pacod-kb.md, phase 5)."""
    before = next(i for i, step in enumerate(MIGRATIONS) if "reading_options" in str(step))
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:before])
    database.migrate()
    with database.session() as s:
        s.execute(OLD_SPACE)
        s.execute(
            text(
                "INSERT INTO spaces (id, kind, organisation_id, name, slug, project,"
                " project_made, in_step, status, created_at, created_by) VALUES ('Laws',"
                " 'shared', '', 'laws', 'laws', 'laws', true, true, 'active', '2026', '')"
            )
        )
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        got = {
            x.id: (x.keep_history, x.advanced, x.reading_options) for x in s.query(Space)
        }
    assert got == {"Sales": (False, True, False), "Laws": (True, False, True)}


def test_the_folders_types_from_before_the_screen_could_change_them_follow_their_files(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:5])
    database.migrate()
    with database.session() as s:
        s.execute(
            text(
                "INSERT INTO entry_types (id, space_id, key, definition, position, retired,"
                " version, changed_at, changed_by)"
                " VALUES ('std_things', NULL, 'things', '{}', 0, false, 1, '2026', 'folder')"
            )
        )
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        (row,) = s.query(db_module.EntryType)
        assert (row.id, row.on_screen) == ("std_things", False)


def test_failed_documents_from_before_jobs_were_kept_keep_none(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Their jobs were forgotten: none of them is offered to be read again."""
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:-1])
    database.migrate()
    with database.session() as s:
        space = _space("Sales")
        s.add(space)
        s.flush()
        for doc_id, status in (("doc_failed", "failed"), ("doc_ok", "ok")):
            s.add(
                Document(
                    id=doc_id, space_id="Sales", doc_id="", name=f"{doc_id}.md", web=False,
                    status=status, added_at=now(), added_by="", job_id=f"job_{doc_id}",
                )
            )  # fmt: skip
    monkeypatch.undo()
    database.migrate()
    with database.session() as s:
        got = {d.id: d.job_id for d in s.query(Document)}
    assert got == {"doc_failed": "", "doc_ok": "job_doc_ok"}


def test_a_failing_migration_changes_nothing(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    database.migrate()
    broken = [*MIGRATIONS, ["CREATE TABLE half (id text)", "CREATE TABLE half (id text)"]]
    monkeypatch.setattr(db_module, "MIGRATIONS", broken)
    with pytest.raises(Exception, match="half"):
        database.migrate()
    assert "half" not in inspect(database.engine).get_table_names()
    monkeypatch.undo()
    assert len(MIGRATIONS) == _version(database)


def test_an_older_kb_api_leaves_a_newer_database_alone(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    database.migrate()
    monkeypatch.setattr(db_module, "MIGRATIONS", MIGRATIONS[:-1])
    with pytest.raises(RuntimeError, match="newer than this kb-api"):
        database.migrate()


def _version(database: Database) -> int:
    with database.engine.connect() as con:
        return int(con.execute(text("SELECT version FROM schema_version")).scalar_one())


def test_a_change_and_its_line_in_the_log_go_together(database: Database) -> None:
    database.migrate()

    def _fails(s: object) -> None:
        s.add(_space("Sales"))  # type: ignore[attr-defined]
        record(s, "usr_1", "workspace.added", "Sales")  # type: ignore[arg-type]
        raise ValueError("no")

    with pytest.raises(ValueError, match="no"):
        asyncio.run(database.run(_fails))
    with database.session() as s:
        assert s.query(Space).count() == s.query(Audit).count() == 0


@pytest.mark.parametrize(
    ("one", "other"),
    [
        ({"kind": "organisation"}, {"kind": "organisation"}),
        ({"kind": "private", "owner": "usr_1"}, {"kind": "private", "owner": "usr_1"}),
        ({"name": "Sales"}, {"name": "SALES"}),
        ({"project": "kbl_1"}, {"project": "kbl_1"}),
    ],
)
def test_what_there_is_one_of(
    database: Database, one: dict[str, object], other: dict[str, object]
) -> None:
    database.migrate()
    with database.session() as s:
        s.add(_space("a", **one))
    with pytest.raises(IntegrityError), database.session() as s:
        s.add(_space("b", **other))


def test_two_at_once_want_the_same(database: Database) -> None:
    """The later one is done over, and finds what the other made."""
    database.migrate()
    attempts = 0

    def _make(s: object) -> str:
        nonlocal attempts
        attempts += 1
        found = s.get(Space, "Sales") if attempts > 1 else None  # type: ignore[attr-defined]
        if found is None:
            s.add(_space("Sales"))  # type: ignore[attr-defined]
        return "made" if found is None else "found"

    with database.session() as s:
        s.add(_space("Sales"))
    assert asyncio.run(database.run(_make)) == "found"
    assert attempts == 2


def test_documents_go_with_their_space(database: Database) -> None:
    database.migrate()
    with database.session() as s:
        s.add(_space("Sales"))
        s.flush()
        s.add(
            db_module.Document(
                id="doc_1", space_id="Sales", doc_id="", name="a", title="", web=False,
                status="ok", error="", job_id="", added_at=now(), added_by="usr_1",
            )
        )
    with database.session() as s:
        s.delete(s.get_one(Space, "Sales"))
    with database.session() as s:
        assert s.query(db_module.Document).count() == 0
