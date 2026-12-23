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
    """An organisation's, a workspace's or one person's part of the knowledge base; or one of
    kb's shared projects, as kb-api knows it (kind ``shared``, kb_api/shared.py)."""

    __tablename__ = "spaces"

    id: Mapped[str] = mapped_column(primary_key=True)
    kind: Mapped[str]  # organisation | workspace | private | shared
    # pacod-id's id of the organisation it is, or is in; shared: blank, it is in none
    organisation_id: Mapped[str]
    owner: Mapped[str | None]  # private: the person
    name: Mapped[str]  # private: blank
    slug: Mapped[str]  # organisation: pacod-id's; shared: the project's; otherwise blank
    project: Mapped[str]  # the pipeline's project that holds its documents
    project_made: Mapped[bool] = mapped_column(default=False)  # the pipeline has it
    # Its project's Qdrant collection, named after the space when it was made
    # (spaces.collection_name); shared: blank, the project's own. Set by the worker for the
    # spaces made before it was.
    collection: Mapped[str] = mapped_column(default="")
    in_step: Mapped[bool] = mapped_column(default=False)  # pacod-id knows it, by this name
    # active; locked: its owner left, erase_after says until when it can be recovered;
    # erasing: being removed for good, nothing may be added.
    status: Mapped[str] = mapped_column(default="active")
    locked_at: Mapped[str | None]
    erase_after: Mapped[str | None]
    # private: the AI agents that work for its owner read it (kb_api/own_agents.py).
    for_agents: Mapped[bool] = mapped_column(default=False)
    # Its policy, which its curators set (kb_api/spaces.py set_policy); each kind starts with
    # its own (spaces.POLICIES). A replaced document's earlier versions kept; Advanced mode
    # (documents read for entries).
    keep_history: Mapped[bool] = mapped_column(default=False)
    advanced: Mapped[bool] = mapped_column(default=True)
    # Whether the shared projects' reading options were offered: kept, no longer used (every
    # space offers them).
    reading_options: Mapped[bool] = mapped_column(default=False)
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
    # While it is being copied from another space: that document, and its added_at when somebody
    # decided on the copy. One that was replaced since is not copied: nobody looked at it.
    copy_of: Mapped[str | None]
    copy_stamp: Mapped[str] = mapped_column(default="")
    # basic: read and kept for searches; advanced: then read for entries too (kb_api/extracting.py).
    mode: Mapped[str] = mapped_column(default="basic")
    path: Mapped[str] = mapped_column(default="")  # the folders it came from, as "a/b"
    # False: indexed for keyword search alone, with nothing of it in the vector store.
    vectors: Mapped[bool] = mapped_column(default=True)


class Extraction(Base):
    """A document read for entries by the reader, an agent, turn by turn; then what was saved
    (kb_api/extracting.py). Its conversation is in :class:`ReadingTurn`."""

    __tablename__ = "extractions"

    id: Mapped[str] = mapped_column(primary_key=True)
    document_id: Mapped[str]
    space_id: Mapped[str]
    # waiting: its next turn is to be asked for; asking: the pipeline's job runs; done; failed.
    status: Mapped[str]
    # Of the fixed reader, which read in rounds: kept, no longer used.
    round: Mapped[int] = mapped_column(default=1)
    attempts: Mapped[int] = mapped_column(default=0)  # of this turn, that came to nothing
    job_id: Mapped[str] = mapped_column(default="")
    proposal: Mapped[str] = mapped_column(default="")  # the fixed reader's; no longer used
    problems: Mapped[str] = mapped_column(default="[]")  # the fixed reader's; no longer used
    report: Mapped[str] = mapped_column(default="")  # JSON, once done: what became of them
    model: Mapped[str] = mapped_column(default="")
    input_tokens: Mapped[int] = mapped_column(default=0)
    output_tokens: Mapped[int] = mapped_column(default=0)
    cost: Mapped[str] = mapped_column(default="")  # as the gateway priced it; blank: not priced
    currency: Mapped[str] = mapped_column(default="")
    error: Mapped[str] = mapped_column(default="")
    started_at: Mapped[str]
    started_by: Mapped[str]  # who had it read: the entries are theirs
    finished_at: Mapped[str | None]
    # The reader's version its turns run (the pipeline's, given with the first turn) and, JSON,
    # what of it kb-api applies: the tools, the thresholds of decisions, the budget.
    agent_version_id: Mapped[int | None] = mapped_column(default=None)
    settings: Mapped[str] = mapped_column(default="{}")
    routed: Mapped[str] = mapped_column(default="")  # the fixed reader's; no longer used
    # A test of the reading agent's dev version by a kb admin (the Agent editor): its last save
    # is a trial too, so nothing is written, and it is a row of its own beside the document's
    # reading, which it neither replaces nor shows as.
    test: Mapped[bool] = mapped_column(default=False)
    # JSON: what the reader has staged so far, and where its reading stands
    # (kb_api/reading_tools.py).
    working: Mapped[str] = mapped_column(default="{}")
    turns: Mapped[int] = mapped_column(default=0)  # of the model, done
    cached_tokens: Mapped[int] = mapped_column(default=0)  # of the input, read from a cache


class ReadingTurn(Base):
    """A message of a reading's conversation after what the model is told first, as it was:
    the model's own (sent back unchanged), the tools' answers, kb-api's notes."""

    __tablename__ = "reading_turns"

    extraction_id: Mapped[str] = mapped_column(primary_key=True)
    n: Mapped[int] = mapped_column(primary_key=True)
    message: Mapped[str]  # JSON


class Suggestion(Base):
    """What a reading found but did not decide: a person does, on the document's page
    (kb_api/suggestions.py)."""

    __tablename__ = "reading_suggestions"

    id: Mapped[str] = mapped_column(primary_key=True)
    extraction_id: Mapped[str]
    document_id: Mapped[str]
    space_id: Mapped[str]  # the document's
    # same_as: whether an entry is one already there; entry: whether to make it; relation:
    # whether to link two; value: whether an entry's value is to be another.
    kind: Mapped[str]
    entry_id: Mapped[str | None]  # the entry it is about, if one is there
    payload: Mapped[str]  # JSON
    confidence: Mapped[float]
    why: Mapped[str]
    quote: Mapped[str]
    status: Mapped[str]  # open | accepted | declined
    made_at: Mapped[str]
    decided_by: Mapped[str | None] = mapped_column(default=None)
    decided_at: Mapped[str | None] = mapped_column(default=None)


class EntrySource(Base):
    """An entry was made or completed from what a document says."""

    __tablename__ = "entry_sources"

    entry_id: Mapped[str] = mapped_column(primary_key=True)
    document_id: Mapped[str] = mapped_column(primary_key=True)
    extraction_id: Mapped[str]
    what: Mapped[str]  # added | filled | same
    at: Mapped[str]


class EntryType(Base):
    """A kind of entry: its fields and views (kb_api/fields.py), as JSON."""

    __tablename__ = "entry_types"

    id: Mapped[str] = mapped_column(primary_key=True)
    space_id: Mapped[str | None]  # where it was made; None: from the folder of types
    key: Mapped[str]  # what links and the folder's files call it
    definition: Mapped[str]
    position: Mapped[int] = mapped_column(default=0)  # its place among the folder's types;
    # those made on screen for the installation come after them
    retired: Mapped[bool] = mapped_column(default=False)  # its entries stay; no new ones
    version: Mapped[int] = mapped_column(default=1)
    changed_at: Mapped[str]
    changed_by: Mapped[str]
    copied_from: Mapped[str | None]  # the type it was made after, when an entry came with it
    # The installation's (no space): the screen decides it, no file of the folder does. One
    # from the folder (``std_…``) changed or removed on screen; one made there (``typ_…``).
    on_screen: Mapped[bool] = mapped_column(default=False)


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
    # The same for an entry and its copies in other spaces: the id of the first of them.
    family: Mapped[str]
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


class Proposal(Base):
    """Someone asks that a copy of an entry or a document goes into a wider space.

    Those who decide there see what was proposed (``data``, kb_api/sharing.py), not the original:
    that may be private, and change meanwhile."""

    __tablename__ = "proposals"

    id: Mapped[str] = mapped_column(primary_key=True)
    space_id: Mapped[str]  # where it is to go
    source_space_id: Mapped[str]
    entry_id: Mapped[str | None]  # the original: an entry
    document_id: Mapped[str | None]  # or a document
    status: Mapped[str] = mapped_column(default="open")  # open | approved | declined
    revision: Mapped[int] = mapped_column(default=1)  # counts up when it is proposed anew
    data: Mapped[str]  # JSON; blank once decided
    note: Mapped[str] = mapped_column(default="")  # from who proposed it
    reason: Mapped[str] = mapped_column(default="")  # from who declined it
    made_at: Mapped[str]
    made_by: Mapped[str]
    decided_at: Mapped[str | None]
    decided_by: Mapped[str | None]


class Copy(Base):
    """An entry or a document came, with all or part of it, from one in another space."""

    __tablename__ = "copies"

    id: Mapped[str] = mapped_column(primary_key=True)
    source_id: Mapped[str]  # the original; it may be gone
    entry_id: Mapped[str | None]  # the copy: an entry
    document_id: Mapped[str | None]  # or a document
    source_version: Mapped[str]  # of the original, when it was copied; a document's added_at
    data: Mapped[str]  # JSON: the original's links and files then (kb_api/sharing.py)
    at: Mapped[str]
    approved_by: Mapped[str]


class Publication(Base):
    """A part of what a space holds that AI agents may read (kb_api/publications.py)."""

    __tablename__ = "publications"

    id: Mapped[str] = mapped_column(primary_key=True)
    space_id: Mapped[str]
    title: Mapped[str]
    summary: Mapped[str]
    rule: Mapped[str]  # JSON: which part
    version: Mapped[int] = mapped_column(default=1)
    made_at: Mapped[str]
    made_by: Mapped[str]
    changed_at: Mapped[str]
    changed_by: Mapped[str]


class WatchedPage(Base):
    """A web page an entry leads to that is looked at every day (kb_api/watching.py)."""

    __tablename__ = "watched_pages"

    entry_id: Mapped[str] = mapped_column(primary_key=True)
    field: Mapped[str] = mapped_column(primary_key=True)
    url: Mapped[str]
    looked_at: Mapped[str]  # blank: not yet
    error: Mapped[str]  # why the last look found nothing
    known: Mapped[str]  # JSON: marks of the paragraphs it ever had; blank: not read yet
    news: Mapped[str]  # JSON: paragraphs that are new
    news_at: Mapped[str]  # since when there are some


class Notice(Base):
    """Something a person is to know, which kb-ui tells them until they have read it."""

    __tablename__ = "notices"

    id: Mapped[int] = mapped_column(primary_key=True)
    sub: Mapped[str]
    at: Mapped[str]
    code: Mapped[str]  # what: entry_erased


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
    [
        "ALTER TABLE documents ADD COLUMN copy_of text",
        "ALTER TABLE documents ADD COLUMN copy_stamp text NOT NULL DEFAULT ''",
        "ALTER TABLE entry_types ADD COLUMN copied_from text",
        "ALTER TABLE entries ADD COLUMN family text NOT NULL DEFAULT ''",
        "UPDATE entries SET family = id",
        "CREATE INDEX entries_family ON entries (family)",
        """
        CREATE TABLE proposals (
            id text NOT NULL PRIMARY KEY,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            source_space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            entry_id text REFERENCES entries (id) ON DELETE CASCADE,
            document_id text REFERENCES documents (id) ON DELETE CASCADE,
            status text NOT NULL,
            revision integer NOT NULL,
            data text NOT NULL,
            note text NOT NULL,
            reason text NOT NULL,
            made_at text NOT NULL,
            made_by text NOT NULL,
            decided_at text,
            decided_by text
        )
        """,
        "CREATE UNIQUE INDEX proposals_open"
        " ON proposals (space_id, coalesce(entry_id, ''), coalesce(document_id, ''))"
        " WHERE status = 'open'",
        "CREATE INDEX proposals_made_by ON proposals (made_by)",
        "CREATE INDEX proposals_source ON proposals (source_space_id)",
        "CREATE INDEX proposals_entry ON proposals (entry_id)",
        "CREATE INDEX proposals_document ON proposals (document_id)",
        """
        CREATE TABLE copies (
            id text NOT NULL PRIMARY KEY,
            source_id text NOT NULL,
            entry_id text REFERENCES entries (id) ON DELETE CASCADE,
            document_id text REFERENCES documents (id) ON DELETE CASCADE,
            source_version text NOT NULL,
            data text NOT NULL,
            at text NOT NULL,
            approved_by text NOT NULL
        )
        """,
        "CREATE UNIQUE INDEX copies_pair"
        " ON copies (source_id, coalesce(entry_id, ''), coalesce(document_id, ''))",
        "CREATE INDEX copies_entry ON copies (entry_id)",
        "CREATE INDEX copies_document ON copies (document_id)",
        """
        CREATE TABLE notices (
            id {serial} PRIMARY KEY,
            sub text NOT NULL,
            at text NOT NULL,
            code text NOT NULL
        )
        """,
        "CREATE INDEX notices_sub ON notices (sub)",
    ],
    [
        """
        CREATE TABLE publications (
            id text NOT NULL PRIMARY KEY,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            title text NOT NULL,
            summary text NOT NULL,
            rule text NOT NULL,
            version integer NOT NULL,
            made_at text NOT NULL,
            made_by text NOT NULL,
            changed_at text NOT NULL,
            changed_by text NOT NULL
        )
        """,
        "CREATE UNIQUE INDEX publications_title ON publications (space_id, lower(title))",
        """
        CREATE TABLE watched_pages (
            entry_id text NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
            field text NOT NULL,
            url text NOT NULL,
            looked_at text NOT NULL,
            error text NOT NULL,
            known text NOT NULL,
            news text NOT NULL,
            news_at text NOT NULL,
            PRIMARY KEY (entry_id, field)
        )
        """,
        "CREATE INDEX watched_pages_url ON watched_pages (url)",
    ],
    [
        "ALTER TABLE spaces ADD COLUMN for_agents boolean NOT NULL DEFAULT false",
    ],
    [
        "ALTER TABLE entry_types ADD COLUMN on_screen boolean NOT NULL DEFAULT false",
    ],
    [
        "ALTER TABLE documents ADD COLUMN mode text NOT NULL DEFAULT 'basic'",
        "ALTER TABLE documents ADD COLUMN path text NOT NULL DEFAULT ''",
        # The same name in two folders: two documents.
        "DROP INDEX documents_name",
        "CREATE UNIQUE INDEX documents_name"
        " ON documents (space_id, coalesce(entry_id, ''), path, name)",
        """
        CREATE TABLE extractions (
            id text NOT NULL PRIMARY KEY,
            document_id text NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            status text NOT NULL,
            round integer NOT NULL,
            attempts integer NOT NULL,
            job_id text NOT NULL,
            proposal text NOT NULL,
            problems text NOT NULL,
            report text NOT NULL,
            model text NOT NULL,
            input_tokens integer NOT NULL,
            output_tokens integer NOT NULL,
            cost text NOT NULL,
            currency text NOT NULL,
            error text NOT NULL,
            started_at text NOT NULL,
            started_by text NOT NULL,
            finished_at text
        )
        """,
        "CREATE INDEX extractions_document ON extractions (document_id)",
        "CREATE INDEX extractions_status ON extractions (status)",
        """
        CREATE TABLE entry_sources (
            entry_id text NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
            document_id text NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
            extraction_id text NOT NULL,
            what text NOT NULL,
            at text NOT NULL,
            PRIMARY KEY (entry_id, document_id)
        )
        """,
        "CREATE INDEX entry_sources_document ON entry_sources (document_id)",
    ],
    # The version of the reading agent a reading runs (pipeline/agents), given with its first
    # round, and what of it kb-api applies itself: the rounds, the tries of a round.
    [
        "ALTER TABLE extractions ADD COLUMN agent_version_id integer",
        "ALTER TABLE extractions ADD COLUMN settings text NOT NULL DEFAULT '{}'",
    ],
    # The types the reading's first round picked (the reading agent's route.types).
    ["ALTER TABLE extractions ADD COLUMN routed text NOT NULL DEFAULT ''"],
    # Test readings of the reading agent's dev version (the Agent editor).
    ["ALTER TABLE extractions ADD COLUMN test boolean NOT NULL DEFAULT false"],
    # The reader as an agent: its conversation, what it staged, and what a person decides.
    [
        "ALTER TABLE extractions ADD COLUMN working text NOT NULL DEFAULT '{}'",
        "ALTER TABLE extractions ADD COLUMN turns integer NOT NULL DEFAULT 0",
        "ALTER TABLE extractions ADD COLUMN cached_tokens integer NOT NULL DEFAULT 0",
        """
        CREATE TABLE reading_turns (
            extraction_id text NOT NULL REFERENCES extractions (id) ON DELETE CASCADE,
            n integer NOT NULL,
            message text NOT NULL,
            PRIMARY KEY (extraction_id, n)
        )
        """,
        """
        CREATE TABLE reading_suggestions (
            id text NOT NULL PRIMARY KEY,
            extraction_id text NOT NULL REFERENCES extractions (id) ON DELETE CASCADE,
            document_id text NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
            space_id text NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
            kind text NOT NULL,
            entry_id text,
            payload text NOT NULL,
            confidence real NOT NULL,
            why text NOT NULL,
            quote text NOT NULL,
            status text NOT NULL,
            made_at text NOT NULL,
            decided_by text,
            decided_at text
        )
        """,
        "CREATE INDEX reading_suggestions_document ON reading_suggestions (document_id, status)",
        "CREATE INDEX reading_suggestions_entry ON reading_suggestions (entry_id, status)",
        # Readings under way began with the fixed reader: they begin again, as the agent.
        "UPDATE extractions SET status = 'waiting', job_id = '', attempts = 0,"
        " agent_version_id = NULL, settings = '{}' WHERE status IN ('waiting', 'asking')",
    ],
    [
        # Each space's policy (pacod-main proposals/pacod-kb.md, phase 5), as it was by kind.
        "ALTER TABLE spaces ADD COLUMN keep_history boolean NOT NULL DEFAULT false",
        "ALTER TABLE spaces ADD COLUMN advanced boolean NOT NULL DEFAULT true",
        "ALTER TABLE spaces ADD COLUMN reading_options boolean NOT NULL DEFAULT false",
        "UPDATE spaces SET keep_history = true, advanced = false, reading_options = true"
        " WHERE kind = 'shared'",
    ],
    [
        # A document indexed for keyword search alone, with no vectors (its sender's choice).
        "ALTER TABLE documents ADD COLUMN vectors boolean NOT NULL DEFAULT true",
    ],
    [
        # A space's collection named after it (kb_api/spaces.py collection_name): the worker
        # names those of the spaces made before, and has the pipeline move them.
        "ALTER TABLE spaces ADD COLUMN collection text NOT NULL DEFAULT ''",
    ],
    # A failed document's job is kept only when a restart cut its reading short (kb_api/worker.py);
    # before, every job was forgotten, and the ids left behind would offer Read again for nothing.
    [
        "UPDATE documents SET job_id = '' WHERE status = 'failed'",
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
