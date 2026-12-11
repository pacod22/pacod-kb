"""kb-api's database: its tables, their migrations, and how the service talks to it.

Migrations are plain SQL in :data:`MIGRATIONS`, applied in order at start and never edited once
released; what a table holds is described on its class. Times are ISO 8601 in UTC, as text, so
they sort and read the same in SQLite and PostgreSQL.
"""

from __future__ import annotations

import threading
from collections.abc import Callable, Iterator
from contextlib import contextmanager, nullcontext
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import URL, create_engine, event, inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker
from starlette.concurrency import run_in_threadpool


class Base(DeclarativeBase):
    pass


class Space(Base):
    """An organisation's, a workspace's or one person's part of the knowledge base."""

    __tablename__ = "spaces"

    id: Mapped[str] = mapped_column(primary_key=True)
    kind: Mapped[str]  # organisation | workspace | private
    organisation_id: Mapped[str]  # pacod-id's id of the organisation it is, or is in
    owner: Mapped[str | None]  # private: the person
    name: Mapped[str]  # private: blank
    slug: Mapped[str]  # organisation: pacod-id's; otherwise blank
    project: Mapped[str]  # the pipeline's project that holds its documents
    project_made: Mapped[bool] = mapped_column(default=False)  # the pipeline has it
    in_step: Mapped[bool] = mapped_column(default=False)  # pacod-id knows it, by this name
    # active; locked: its owner left, erase_after says until when it can be recovered;
    # erasing: being removed for good, nothing may be added.
    status: Mapped[str] = mapped_column(default="active")
    locked_at: Mapped[str | None]
    erase_after: Mapped[str | None]
    created_at: Mapped[str]
    created_by: Mapped[str]


class Document(Base):
    """A file or web page someone put in a space. Its text is in the pipeline."""

    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(primary_key=True)  # the pipeline's external_id for it
    space_id: Mapped[str]
    doc_id: Mapped[str]  # the pipeline's id; blank until the pipeline has taken it
    name: Mapped[str]  # a file's name; a web page's address
    title: Mapped[str] = mapped_column(default="")  # what the pipeline read as its title
    web: Mapped[bool] = mapped_column(default=False)  # a web page
    # sending: on its way to the pipeline; reading: the pipeline's job runs; ok;
    # held: kept back by the security scan; failed; erasing.
    status: Mapped[str]
    error: Mapped[str] = mapped_column(default="")
    job_id: Mapped[str] = mapped_column(default="")
    added_at: Mapped[str]
    added_by: Mapped[str]
    entry_id: Mapped[str | None]  # the entry it belongs to
    field: Mapped[str] = mapped_column(default="")  # and that entry's field


class EntryType(Base):
    """A kind of entry: its fields and views (kb_api/fields.py), as JSON."""

    __tablename__ = "entry_types"

    id: Mapped[str] = mapped_column(primary_key=True)
    space_id: Mapped[str | None]  # where it was made; None: from the folder of types
    key: Mapped[str]  # what links and the folder's files call it
    definition: Mapped[str]
    position: Mapped[int] = mapped_column(default=0)  # its place among the folder's types
    retired: Mapped[bool] = mapped_column(default=False)  # its entries stay; no new ones
    version: Mapped[int] = mapped_column(default=1)
    changed_at: Mapped[str]
    changed_by: Mapped[str]


class Entry(Base):
    """Something of an entry type: a title and a value for some of the type's fields."""

    __tablename__ = "entries"

    id: Mapped[str] = mapped_column(primary_key=True)  # the pipeline's external_id for it
    space_id: Mapped[str]
    type_id: Mapped[str]
    title: Mapped[str]
    data: Mapped[str]  # JSON: field -> value; links and files have tables of their own
    version: Mapped[int] = mapped_column(default=1)
    status: Mapped[str] = mapped_column(default="active")  # active | erasing
    # Everything in it, casefolded, for finding it by its words. Only for who may read it all.
    search_text: Mapped[str]
    # The text the pipeline should have of it, and the one it has: SHA-256, the latter blank
    # when none. kb_api/worker.py sends it again when they differ.
    wanted: Mapped[str]
    indexed: Mapped[str] = mapped_column(default="")
    sent: Mapped[str] = mapped_column(default="")  # the one on its way, by the job
    job_id: Mapped[str] = mapped_column(default="")
    doc_id: Mapped[str] = mapped_column(default="")  # the pipeline's id of it
    held: Mapped[bool] = mapped_column(default=False)  # the security scan keeps it from searches
    created_at: Mapped[str]
    created_by: Mapped[str]
    changed_at: Mapped[str]
    changed_by: Mapped[str]


class EntryVersion(Base):
    """An entry as it was saved once, the newest included."""

    __tablename__ = "entry_versions"

    entry_id: Mapped[str] = mapped_column(primary_key=True)
    version: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str]
    data: Mapped[str]  # as Entry.data, and with the links: field -> ids
    at: Mapped[str]
    by: Mapped[str]


class EntryLink(Base):
    """A field of an entry names another entry, which may be in another space."""

    __tablename__ = "entry_links"

    entry_id: Mapped[str] = mapped_column(primary_key=True)
    field: Mapped[str] = mapped_column(primary_key=True)
    target_id: Mapped[str] = mapped_column(primary_key=True)
    position: Mapped[int]


class Person(Base):
    """Someone who has used kb-api: what their colleagues see them as."""

    __tablename__ = "people"

    sub: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
    email: Mapped[str]


class Deletion(Base):
    """A deleted account whose traces are still here; gone once pacod-id has been told."""

    __tablename__ = "deletions"

    sub: Mapped[str] = mapped_column(primary_key=True)
    since: Mapped[str]


class Audit(Base):
    """Who changed what, without the content: never a title or a file's name."""

    __tablename__ = "audit"

    id: Mapped[int] = mapped_column(primary_key=True)
    at: Mapped[str]
    actor: Mapped[str]
    action: Mapped[str]
    space_id: Mapped[str]
    subject: Mapped[str]


MIGRATIONS: list[list[str]] = [
    [
        """
        CREATE TABLE spaces (
            id text NOT NULL PRIMARY KEY,
            kind text NOT NULL,
            organisation_id text NOT NULL,
            owner text,
            name text NOT NULL,
            slug text NOT NULL,
            project text NOT NULL UNIQUE,
            project_made boolean NOT NULL,
            in_step boolean NOT NULL,
            status text NOT NULL,
            locked_at text,
            erase_after text,
            created_at text NOT NULL,
            created_by text NOT NULL
        )
        """,
        "CREATE UNIQUE INDEX spaces_organisation ON spaces (organisation_id)"
        " WHERE kind = 'organisation'",
        "CREATE UNIQUE INDEX spaces_private ON spaces (organisation_id, owner)"
        " WHERE kind = 'private'",
        "CREATE UNIQUE INDEX spaces_workspace ON spaces (organisation_id, lower(name))"
        " WHERE kind = 'workspace'",
        """
        CREATE TABLE documents (
            id text NOT NULL PRIMARY KEY,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            doc_id text NOT NULL,
            name text NOT NULL,
            title text NOT NULL,
            web boolean NOT NULL,
            status text NOT NULL,
            error text NOT NULL,
            job_id text NOT NULL,
            added_at text NOT NULL,
            added_by text NOT NULL
        )
        """,
        "CREATE UNIQUE INDEX documents_name ON documents (space_id, name)",
        "CREATE INDEX documents_status ON documents (status)",
        "CREATE TABLE people"
        " (sub text NOT NULL PRIMARY KEY, name text NOT NULL, email text NOT NULL)",
        "CREATE TABLE deletions (sub text NOT NULL PRIMARY KEY, since text NOT NULL)",
        # An integer primary key counts up by itself in SQLite; PostgreSQL needs telling.
        """
        CREATE TABLE audit (
            id {serial} PRIMARY KEY,
            at text NOT NULL,
            actor text NOT NULL,
            action text NOT NULL,
            space_id text NOT NULL,
            subject text NOT NULL
        )
        """,
    ],
    [
        """
        CREATE TABLE entry_types (
            id text NOT NULL PRIMARY KEY,
            space_id text REFERENCES spaces (id) ON DELETE CASCADE,
            key text NOT NULL,
            definition text NOT NULL,
            position integer NOT NULL,
            retired boolean NOT NULL,
            version integer NOT NULL,
            changed_at text NOT NULL,
            changed_by text NOT NULL
        )
        """,
        "CREATE UNIQUE INDEX entry_types_key ON entry_types (coalesce(space_id, ''), key)",
        """
        CREATE TABLE entries (
            id text NOT NULL PRIMARY KEY,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            type_id text NOT NULL REFERENCES entry_types (id),
            title text NOT NULL,
            data text NOT NULL,
            version integer NOT NULL,
            status text NOT NULL,
            search_text text NOT NULL,
            wanted text NOT NULL,
            indexed text NOT NULL,
            sent text NOT NULL,
            job_id text NOT NULL,
            doc_id text NOT NULL,
            held boolean NOT NULL,
            created_at text NOT NULL,
            created_by text NOT NULL,
            changed_at text NOT NULL,
            changed_by text NOT NULL
        )
        """,
        "CREATE INDEX entries_space ON entries (space_id, type_id)",
        "CREATE INDEX entries_type ON entries (type_id)",
        "CREATE INDEX entries_doc ON entries (doc_id)",
        """
        CREATE TABLE entry_versions (
            entry_id text NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
            version integer NOT NULL,
            title text NOT NULL,
            data text NOT NULL,
            at text NOT NULL,
            by text NOT NULL,
            PRIMARY KEY (entry_id, version)
        )
        """,
        """
        CREATE TABLE entry_links (
            entry_id text NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
            field text NOT NULL,
            target_id text NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
            position integer NOT NULL,
            PRIMARY KEY (entry_id, field, target_id)
        )
        """,
        "CREATE INDEX entry_links_target ON entry_links (target_id)",
        # Without ON DELETE: an entry goes only once its files are gone from the pipeline.
        "ALTER TABLE documents ADD COLUMN entry_id text REFERENCES entries (id)",
        "ALTER TABLE documents ADD COLUMN field text NOT NULL DEFAULT ''",
        "DROP INDEX documents_name",
        "CREATE UNIQUE INDEX documents_name"
        " ON documents (space_id, coalesce(entry_id, ''), name)",
        "CREATE INDEX documents_entry ON documents (entry_id)",
    ],
]


def now() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


class Database:
    """One engine. Work runs in a worker thread, one transaction per call of :meth:`run`."""

    def __init__(self, url: URL) -> None:
        self.sqlite = url.get_backend_name() == "sqlite"
        if self.sqlite and url.database and url.database != ":memory:":
            Path(url.database).parent.mkdir(parents=True, exist_ok=True)
        self.engine = create_engine(url)
        if self.sqlite:
            event.listen(self.engine, "connect", _sqlite_connect)
            event.listen(self.engine, "begin", _sqlite_begin)
        self._session = sessionmaker(self.engine, expire_on_commit=False)
        # SQLite takes one writer; waiting here is kinder than its "database is locked".
        self._turn: Any = threading.Lock() if self.sqlite else nullcontext()

    def migrate(self) -> None:
        serial = "integer NOT NULL" if self.sqlite else "integer GENERATED ALWAYS AS IDENTITY"
        with self.engine.begin() as con:
            if not inspect(con).has_table("schema_version"):
                con.execute(text("CREATE TABLE schema_version (version integer NOT NULL)"))
                con.execute(text("INSERT INTO schema_version VALUES (0)"))
            done = int(con.execute(text("SELECT version FROM schema_version")).scalar_one())
            if done > len(MIGRATIONS):
                raise RuntimeError(
                    f"kb-api's database is at version {done}, newer than this kb-api"
                    f" ({len(MIGRATIONS)}): run the newer one"
                )
            for statements in MIGRATIONS[done:]:
                for statement in statements:
                    con.execute(text(statement.replace("{serial}", serial)))
            con.execute(text("UPDATE schema_version SET version = :v"), {"v": len(MIGRATIONS)})

    @contextmanager
    def session(self) -> Iterator[Session]:
        with self._turn, self._session.begin() as s:
            yield s

    async def run[T](self, work: Callable[[Session], T]) -> T:
        """*work* in a transaction: committed when it returns, undone when it raises.

        Two at once may want the same thing (a person's space, made when they first look): the
        later one is done over, and then finds what the other made."""

        def _do() -> T:
            try:
                with self.session() as s:
                    return work(s)
            except IntegrityError:
                with self.session() as s:
                    return work(s)

        return await run_in_threadpool(_do)

    def close(self) -> None:
        self.engine.dispose()


def _sqlite_connect(connection: Any, _record: Any) -> None:
    # Python's driver would run DDL outside the transaction: SQLAlchemy begins it instead.
    connection.isolation_level = None
    cursor = connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.execute("PRAGMA busy_timeout = 5000")
    cursor.close()


def _sqlite_begin(connection: Any) -> None:
    connection.exec_driver_sql("BEGIN IMMEDIATE")


def record(s: Session, actor: str, action: str, space_id: str, subject: str = "") -> None:
    """Write a line of the audit log (in the caller's transaction: no change without one)."""
    s.add(Audit(at=now(), actor=actor, action=action, space_id=space_id, subject=subject))
