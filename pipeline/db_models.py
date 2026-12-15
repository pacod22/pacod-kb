"""SQLAlchemy ORM models for the optional database storage backend.

Tables:
  kb_documents       — one row per ingested document (mirrors manifest.json + body)
  kb_document_events — append-only lifecycle events (mirrors the events[] array)
"""

from __future__ import annotations

from sqlalchemy import Boolean, Float, ForeignKey, Index, Integer, LargeBinary, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class KbDocument(Base):
    __tablename__ = "kb_documents"

    doc_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(512))
    source_file: Mapped[str] = mapped_column(String(512))
    source_uri: Mapped[str] = mapped_column(Text)
    source_version: Mapped[str | None] = mapped_column(String(255), nullable=True)
    source_sha256: Mapped[str] = mapped_column(String(64), index=True)
    retrieved_at: Mapped[str] = mapped_column(String(40))
    converted_at: Mapped[str] = mapped_column(String(40))
    converter: Mapped[str] = mapped_column(String(255))
    extraction_method: Mapped[str] = mapped_column(String(32))
    language: Mapped[str] = mapped_column(String(8))
    doc_type: Mapped[str] = mapped_column(String(64))
    supersedes: Mapped[str | None] = mapped_column(String(64), nullable=True)
    valid_until: Mapped[str | None] = mapped_column(String(20), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="ok")
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    chunk_count: Mapped[int] = mapped_column(Integer, default=0)
    # Project (Qdrant collection) that owns this document. Enforces per-project
    # isolation: list/search/delete/export are all scoped by this slug.
    project: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    # JSON object of optional manifest fields without a dedicated column
    # (e.g. article meta_author / meta_published_date / meta_publication_venue).
    extra: Mapped[str | None] = mapped_column(Text, nullable=True)
    body: Mapped[str] = mapped_column(Text)
    source_bytes: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    source_ext: Mapped[str | None] = mapped_column(String(16), nullable=True)


class KbProject(Base):
    """A project — an isolated document collection backed by a Qdrant collection.

    In database mode this table is the single source of truth for projects,
    replacing the legacy ``KB_ROOT/projects.json`` registry.
    """

    __tablename__ = "kb_projects"

    slug: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    # Unique for new databases; create()/update_collection_name() also check in code.
    collection_name: Mapped[str] = mapped_column(String(64), index=True, unique=True)
    created_at: Mapped[str] = mapped_column(String(40))
    description: Mapped[str] = mapped_column(Text, default="")


class KbDocumentEvent(Base):
    __tablename__ = "kb_document_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    doc_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("kb_documents.doc_id", ondelete="CASCADE"),
        index=True,
    )
    event: Mapped[str] = mapped_column(String(64))
    at: Mapped[str] = mapped_column(String(40))
    detail: Mapped[str] = mapped_column(Text, default="")


class KbJob(Base):
    __tablename__ = "kb_jobs"

    job_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    type: Mapped[str] = mapped_column(String(64), index=True)
    status: Mapped[str] = mapped_column(String(16), index=True)
    created_at: Mapped[str] = mapped_column(String(40), index=True)
    finished_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    params_json: Mapped[str] = mapped_column(Text)
    result_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    progress_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


# The Jobs page lists the newest jobs first. platform/postgres/kb/02-migrate-kb-jobs-index.sql
# adds the same index to databases whose kb_jobs predates it (create_all skips existing tables).
Index("ix_kb_jobs_created_at_status", KbJob.created_at.desc(), KbJob.status)


class AppSetting(Base):
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(128), primary_key=True)
    value: Mapped[str] = mapped_column(Text)
    updated_by: Mapped[str | None] = mapped_column(String(128), nullable=True)
    updated_at: Mapped[str] = mapped_column(String(40), index=True)


class UsageEvent(Base):
    __tablename__ = "usage_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    session_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    turn_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    occurred_at: Mapped[str] = mapped_column(String(40), index=True)
    model: Mapped[str] = mapped_column(String(255), index=True)
    purpose: Mapped[str] = mapped_column(String(64), index=True)
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cached_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    # Added Oct 2026 (back-filled by pipeline.ledger.ensure_ledger_columns): the gateway's
    # currency and request id; cost_source 'gateway' | 'unpriced' (NULL: older kb estimate).
    currency: Mapped[str | None] = mapped_column(String(8), nullable=True)
    cost_source: Mapped[str | None] = mapped_column(String(16), nullable=True)
    request_id: Mapped[str | None] = mapped_column(String(64), nullable=True)



class AiInteraction(Base):
    """Full per-call record of a single LLM interaction.

    Complements the aggregated ``usage_events`` ledger by storing the request
    prompts, response text, timing, finish reason, and error details for each
    individual model call. Writes are best-effort (never block user flows).
    """

    __tablename__ = "ai_interactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_at: Mapped[str] = mapped_column(String(40), index=True)
    provider: Mapped[str] = mapped_column(String(64), index=True)
    model: Mapped[str] = mapped_column(String(255), index=True)
    purpose: Mapped[str] = mapped_column(String(64), index=True)
    model_role: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="ok", index=True)
    # Correlation
    user_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    session_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    turn_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    doc_id: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    # Request / response payloads (may be truncated before storage)
    request_system: Mapped[str | None] = mapped_column(Text, nullable=True)
    request_user: Mapped[str | None] = mapped_column(Text, nullable=True)
    response_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Request parameters
    temperature: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    finish_reason: Mapped[str | None] = mapped_column(String(64), nullable=True)
    # Accounting
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cached_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    # Diagnostics
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    meta_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Added Oct 2026 (see UsageEvent): what the gateway reported for the call.
    currency: Mapped[str | None] = mapped_column(String(8), nullable=True)
    cost_source: Mapped[str | None] = mapped_column(String(16), nullable=True)
    request_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    model_served: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Added Dec 2026: the project the call was about (a level's texts are shown to kb-api only).
    project: Mapped[str | None] = mapped_column(String(64), nullable=True)


class TraceRun(Base):
    """A piece of work whose AI, search and tool requests are logged as its steps
    (pipeline/tracing.py): a job, a search, an AI agent's tool call, a reading for entries."""

    __tablename__ = "trace_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    kind: Mapped[str] = mapped_column(String(32), index=True)
    status: Mapped[str] = mapped_column(String(16), default="running", index=True)
    # Begun by kb-api's key: shown to kb-api alone, never to the ordinary key.
    level: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    started_at: Mapped[str] = mapped_column(String(40), index=True)
    finished_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    title: Mapped[str | None] = mapped_column(String(300), nullable=True)
    project: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    doc_id: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    actor: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    agent: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    steps: Mapped[int] = mapped_column(Integer, default=0)
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    currency: Mapped[str | None] = mapped_column(String(8), nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    # A reading's: the version of the reading agent it ran (pipeline/agents).
    agent_version: Mapped[int | None] = mapped_column(Integer, nullable=True)


class TraceStep(Base):
    """One request of a run: a model's (``llm``, its texts in ``ai_interactions``), a search
    (``rag``), a tool's (``tool``), a check or a decision."""

    __tablename__ = "trace_steps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_id: Mapped[str] = mapped_column(String(64), index=True)
    seq: Mapped[int] = mapped_column(Integer, default=0)
    kind: Mapped[str] = mapped_column(String(16), index=True)
    name: Mapped[str] = mapped_column(String(128))
    status: Mapped[str] = mapped_column(String(16), default="ok")
    started_at: Mapped[str] = mapped_column(String(40), index=True)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    model: Mapped[str | None] = mapped_column(String(255), nullable=True)
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    currency: Mapped[str | None] = mapped_column(String(8), nullable=True)
    interaction_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    request: Mapped[str | None] = mapped_column(Text, nullable=True)
    response: Mapped[str | None] = mapped_column(Text, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    erased: Mapped[bool] = mapped_column(Boolean, default=False)


class TraceRef(Base):
    """What a step (or, without one, every step of its run) holds the text of: a document,
    by its id, or a project. Erasing either blanks those steps (pipeline/erasure.py)."""

    __tablename__ = "trace_refs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_id: Mapped[str] = mapped_column(String(64), index=True)
    step_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    kind: Mapped[str] = mapped_column(String(16))
    ref: Mapped[str] = mapped_column(String(128))


Index("ix_trace_refs_kind_ref", TraceRef.kind, TraceRef.ref)
Index("ix_trace_steps_run_seq", TraceStep.run_id, TraceStep.seq)


class AgentDefinition(Base):
    """An agent's draft, edited in the agent editor (pipeline/agents): one row per agent, of
    which kb has one, the reader (advanced reading). ``revision`` grows with every save, so
    that a save based on an older draft is refused rather than silently lost."""

    __tablename__ = "agent_definitions"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    template: Mapped[str] = mapped_column(String(32))
    draft: Mapped[str] = mapped_column(Text)  # the graph's JSON
    revision: Mapped[int] = mapped_column(Integer, default=1)
    published_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    dev_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    updated_at: Mapped[str] = mapped_column(String(40))
    updated_by: Mapped[str | None] = mapped_column(String(128), nullable=True)


class AgentVersion(Base):
    """A frozen graph: ``release`` (published, one to roll back to) or ``dev_snapshot``.
    Only ever added, never changed: what a reading ran stays what it was."""

    __tablename__ = "agent_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    agent_id: Mapped[str] = mapped_column(String(32), index=True)
    number: Mapped[int] = mapped_column(Integer)
    kind: Mapped[str] = mapped_column(String(16))
    graph: Mapped[str] = mapped_column(Text)
    revision: Mapped[int | None] = mapped_column(Integer, nullable=True)  # of the draft
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(40))
    created_by: Mapped[str | None] = mapped_column(String(128), nullable=True)


class AgentDeployment(Base):
    """The log of the pointers' moves: adopt, deploy_dev, publish, rollback."""

    __tablename__ = "agent_deployments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    agent_id: Mapped[str] = mapped_column(String(32), index=True)
    action: Mapped[str] = mapped_column(String(16))
    variant: Mapped[str] = mapped_column(String(8))  # prod | dev
    version_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    at: Mapped[str] = mapped_column(String(40))
    by: Mapped[str | None] = mapped_column(String(128), nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)


Index("ix_agent_versions_agent_number", AgentVersion.agent_id, AgentVersion.number, unique=True)
