"""The log of every AI, search and tool request: runs and their steps.

A *run* is a piece of work: a job (an ingest, a round of reading a document for entries), a
search, an AI agent's call of a tool. Its *steps* are what it asked, in order: a model
(``llm``; the texts stay in ``ai_interactions``, the step points to its row), a search
(``rag``), a tool (``tool``), a check or a decision. kb's admins read them in kb-ui
(Activity): what kb-ui's own key reaches, and through kb-api what the levels hold.

Recording is best effort, like the ledger's other writes: it never stops the work it logs.

* :func:`run_scope` opens a run for the code inside it (a context variable). A job runs in a
  context of its own (pipeline/api.py ``_enqueue``), so the scope is opened inside the runner.
  A run's row is written with its first step: work that asks nothing leaves nothing.
* :func:`record_step` / :func:`step` add a step to the run in scope.
* A step (or, without one, its whole run) *refers* to what its texts hold: a document by its
  id, a project. Erasing either blanks those texts (:func:`erase`), wherever they are.
* :func:`sweep` deletes what is older than the retention (``trace.retention_days``).
"""

from __future__ import annotations

import json
import logging
import sys
import time
from collections.abc import Iterable, Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any

from pipeline.doc_ids import external_doc_id
from pipeline.projects import is_level

logger = logging.getLogger(__name__)

MAX_TEXT_CHARS = 40_000  # as an AI interaction's texts
PREVIEW_CHARS = 300
RETENTION_KEY = "trace.retention_days"
RETENTION_MAX_DAYS = 3650
KINDS = (
    "entry_reading",
    "reading_test",
    "ingest",
    "search",
    "agent_tool",
    "editor_assist",
    "gateway_test",
    "job",
)
STEP_KINDS = ("llm", "rag", "tool", "check", "decision")
REF_KINDS = ("document", "project")

Ref = tuple[str, str]  # (kind, id): ("document", doc_id) or ("project", slug)


def _ledger() -> Any:
    """Where runs are kept: the API's ledger (pipeline/ledger.py), once it has one. Outside the
    API (the CLI) nothing is logged."""
    api = sys.modules.get("pipeline.api")
    return getattr(api, "_ledger_factory", None) if api is not None else None


@dataclass
class Run:
    id: str
    kind: str
    level: bool = False
    project: str | None = None
    doc_id: str | None = None
    actor: str | None = None
    agent: str | None = None
    title: str | None = None
    agent_version: int | None = None  # a reading's: the reading agent's version it ran
    refs: list[Ref] = field(default_factory=list)  # every step's
    factory: Any = None
    written: bool = False
    failed: bool = False

    def session_factory(self) -> Any:
        return self.factory if self.factory is not None else _ledger()


_current: ContextVar[Run | None] = ContextVar("kb_trace_run", default=None)


def current() -> Run | None:
    return _current.get()


def _now() -> str:
    return datetime.now(UTC).isoformat()


def text_of(value: Any, limit: int = MAX_TEXT_CHARS) -> str | None:
    """*value* as text for the log (JSON unless it is text), cut at *limit*."""
    if value is None:
        return None
    if isinstance(value, str):
        out = value
    else:
        try:
            out = json.dumps(value, ensure_ascii=False, default=str, indent=1)
        except (TypeError, ValueError):
            out = str(value)
    if len(out) > limit:
        return out[:limit] + "\n…[truncated]"
    return out


def refs_of(
    *, doc_ids: Iterable[str | None] = (), projects: Iterable[str | None] = ()
) -> list[Ref]:
    out: list[Ref] = [("document", d) for d in doc_ids if d]
    out += [("project", p) for p in projects if p]
    return list(dict.fromkeys(out))


def external_ref(project: str, external_id: str) -> Ref:
    """The document a caller (kb-api) names *external_id* in *project*: an entry or a file."""
    return ("document", external_doc_id(project, external_id))


@contextmanager
def run_scope(
    run_id: str,
    kind: str,
    *,
    level: bool = False,
    project: str | None = None,
    doc_id: str | None = None,
    actor: str | None = None,
    agent: str | None = None,
    title: str | None = None,
    agent_version: int | None = None,
    refs: Iterable[Ref] = (),
    session_factory: Any = None,
) -> Iterator[Run]:
    """Steps recorded inside belong to run *run_id*, which they make, or join when it exists
    already (a reading's rounds are several jobs). Its end is written when it has a row."""
    run = Run(
        id=run_id[:64],
        kind=kind,
        level=level or is_level(project),
        project=project,
        doc_id=doc_id,
        actor=actor,
        agent=agent,
        title=(title or "")[:300] or None,
        agent_version=agent_version,
        refs=list(dict.fromkeys([*refs, *refs_of(doc_ids=[doc_id])])),
        factory=session_factory,
    )
    token = _current.set(run)
    started = time.monotonic()
    error: BaseException | None = None
    try:
        yield run
    except BaseException as exc:
        error = exc
        raise
    finally:
        _current.reset(token)
        if run.written:
            _finish(run, error, round((time.monotonic() - started) * 1000))


def note_document(doc_id: str | None) -> None:
    """The current run turned out to be about *doc_id* (an ingest learns it at its end): its
    erasure blanks the run too."""
    run = _current.get()
    if run is None or not doc_id:
        return
    ref: Ref = ("document", doc_id)
    if ref not in run.refs:
        run.refs.append(ref)
    run.doc_id = run.doc_id or doc_id
    if not run.written:
        return  # its row, refs included, is written with its first step
    from pipeline.db_models import TraceRef, TraceRun
    from pipeline.document_store import _session_scope

    try:
        with _session_scope(run.session_factory()) as s:
            row = s.get(TraceRun, run.id)
            if row is None:
                return
            row.doc_id = row.doc_id or doc_id
            for kind, value in _new_refs(s, run.id, None, [ref]):
                s.add(TraceRef(run_id=run.id, step_id=None, kind=kind, ref=value[:128]))
    except Exception:
        logger.warning("Run %s was not tied to its document", run.id, exc_info=True)


def _ensure_run(s: Any, run: Run, at: str) -> Any:
    from pipeline.db_models import TraceRef, TraceRun

    row = s.get(TraceRun, run.id)
    if row is None:
        row = TraceRun(
            id=run.id,
            kind=run.kind,
            status="running",
            level=run.level,
            started_at=at,
            title=run.title,
            project=run.project,
            doc_id=run.doc_id,
            actor=run.actor,
            agent=run.agent,
            agent_version=run.agent_version,
            steps=0,
            input_tokens=0,
            output_tokens=0,
            cost_usd=0.0,
            duration_ms=0,
        )
        s.add(row)
        s.flush()
    else:
        row.status = "running"
        row.level = bool(row.level) or run.level
        for name in ("title", "project", "doc_id", "actor", "agent", "agent_version"):
            if getattr(row, name) is None and getattr(run, name) is not None:
                setattr(row, name, getattr(run, name))
    if not run.written:
        for kind, ref in _new_refs(s, run.id, None, run.refs):
            s.add(TraceRef(run_id=run.id, step_id=None, kind=kind, ref=ref[:128]))
    return row


def _new_refs(s: Any, run_id: str, step_id: int | None, refs: Iterable[Ref]) -> list[Ref]:
    from sqlalchemy import select

    from pipeline.db_models import TraceRef

    wanted = [r for r in dict.fromkeys(refs) if r[0] in REF_KINDS and r[1]]
    if not wanted or step_id is not None:
        return wanted
    have = {
        (k, v)
        for k, v in s.execute(
            select(TraceRef.kind, TraceRef.ref).where(
                TraceRef.run_id == run_id, TraceRef.step_id.is_(None)
            )
        ).all()
    }
    return [r for r in wanted if r not in have]


# A step's statuses that fail its run. Others say how it went, not that something broke: a
# check's "problems" (what the next round fixes), a tool's "refused" (the agent asked unclearly
# or for what it may not have).
FAILING = frozenset({"error", "failed"})


def record_step(
    kind: str,
    name: str,
    *,
    request: Any = None,
    response: Any = None,
    status: str = "ok",
    error: str | None = None,
    duration_ms: int = 0,
    model: str | None = None,
    input_tokens: int = 0,
    output_tokens: int = 0,
    cost: float | None = None,
    currency: str | None = None,
    interaction_id: int | None = None,
    refs: Iterable[Ref] = (),
    started_at: str | None = None,
    run: Run | None = None,
) -> int | None:
    """Add a step to *run* (default: the run in scope); its id, None when nothing was kept."""
    run = run or _current.get()
    if run is None:
        return None
    factory = run.session_factory()
    if factory is None:
        return None
    try:
        from sqlalchemy import func, select

        from pipeline.db_models import TraceRef, TraceStep
        from pipeline.document_store import _session_scope

        at = started_at or _now()
        with _session_scope(factory) as s:
            row = _ensure_run(s, run, at)
            seq = int(
                s.execute(
                    select(func.coalesce(func.max(TraceStep.seq), 0)).where(
                        TraceStep.run_id == run.id
                    )
                ).scalar_one()
            )
            step = TraceStep(
                run_id=run.id,
                seq=seq + 1,
                kind=kind,
                name=name[:128],
                status=status[:16],
                started_at=at,
                duration_ms=max(int(duration_ms), 0),
                model=model,
                input_tokens=max(int(input_tokens), 0),
                output_tokens=max(int(output_tokens), 0),
                cost_usd=float(cost or 0.0),
                currency=currency if cost is not None else None,
                interaction_id=interaction_id,
                request=text_of(request),
                response=text_of(response),
                error=text_of(error, 4000),
                erased=False,
            )
            s.add(step)
            s.flush()
            for ref_kind, ref in _new_refs(s, run.id, step.id, refs):
                s.add(TraceRef(run_id=run.id, step_id=step.id, kind=ref_kind, ref=ref[:128]))
            row.steps = int(row.steps or 0) + 1
            row.input_tokens = int(row.input_tokens or 0) + step.input_tokens
            row.output_tokens = int(row.output_tokens or 0) + step.output_tokens
            row.cost_usd = float(row.cost_usd or 0.0) + step.cost_usd
            if step.currency and not row.currency:
                row.currency = step.currency
            if status in FAILING:
                run.failed = True
            step_id = int(step.id)
        run.written = True
        return step_id
    except Exception as exc:
        # The log never stops the work it logs.
        logger.debug("step not recorded: %s", exc)
        return None


@dataclass
class StepNote:
    """What a step answered, filled in by the code it times."""

    response: Any = None
    refs: list[Ref] = field(default_factory=list)
    status: str = "ok"


@contextmanager
def step(kind: str, name: str, *, request: Any = None) -> Iterator[StepNote]:
    """Time the code inside as a step of the run in scope; an exception is its error."""
    note = StepNote()
    at, started = _now(), time.monotonic()
    error: str | None = None
    try:
        yield note
    except Exception as exc:
        error = f"{type(exc).__name__}: {exc}"
        note.status = "error"
        raise
    finally:
        record_step(
            kind,
            name,
            request=request,
            response=note.response,
            status=note.status,
            error=error,
            duration_ms=round((time.monotonic() - started) * 1000),
            refs=note.refs,
            started_at=at,
        )


def _finish(run: Run, error: BaseException | None, duration_ms: int) -> None:
    factory = run.session_factory()
    if factory is None:
        return
    try:
        from pipeline.db_models import TraceRun
        from pipeline.document_store import _session_scope

        with _session_scope(factory) as s:
            row = s.get(TraceRun, run.id)
            if row is None:
                return
            row.status = "error" if error is not None or run.failed else "ok"
            row.finished_at = _now()
            row.duration_ms = int(row.duration_ms or 0) + max(duration_ms, 0)
            if error is not None:
                row.error = text_of(f"{type(error).__name__}: {error}", 4000)
    except Exception as exc:
        logger.debug("run end not recorded: %s", exc)


# ---- kb-api's steps ---------------------------------------------------------------------------


def take_from_kb_api(payload: dict[str, Any], session_factory: Any = None) -> int:
    """Record steps kb-api made (a tool's call, a check of a reading): the number kept.

    *payload*: ``{"run": {id, kind, title, project, doc_id, actor, agent, refs},
    "steps": [{kind, name, request, response, status, error, duration_ms, refs}],
    "finish": bool}``; a ref is ``{"doc_id"}``, ``{"project"}`` or ``{"project",
    "external_id"}`` (an entry or file of kb-api's, by its own id)."""
    given = payload.get("run") or {}
    run = Run(
        id=str(given["id"])[:64],
        kind=str(given.get("kind") or "job")[:32],
        level=True,
        project=given.get("project") or None,
        doc_id=given.get("doc_id") or None,
        actor=given.get("actor") or None,
        agent=given.get("agent") or None,
        title=(str(given.get("title") or "")[:300]) or None,
        refs=_refs(given.get("refs") or []),
        factory=session_factory,
    )
    kept = 0
    for item in payload.get("steps") or []:
        step_id = record_step(
            str(item.get("kind") or "tool"),
            str(item.get("name") or "step"),
            request=item.get("request"),
            response=item.get("response"),
            status=str(item.get("status") or "ok"),
            error=item.get("error") or None,
            duration_ms=int(item.get("duration_ms") or 0),
            refs=_refs(item.get("refs") or []),
            run=run,
        )
        kept += step_id is not None
    if payload.get("finish") and run.written:
        status_error = RuntimeError(str(given.get("error"))) if given.get("error") else None
        _finish(run, status_error, int(given.get("duration_ms") or 0))
    return kept


def _refs(given: list[dict[str, Any]]) -> list[Ref]:
    out: list[Ref] = []
    for ref in given:
        project, doc_id, external_id = ref.get("project"), ref.get("doc_id"), ref.get("external_id")
        if doc_id:
            out.append(("document", str(doc_id)))
        elif project and external_id:
            out.append(external_ref(str(project), str(external_id)))
        elif project:
            out.append(("project", str(project)))
    return list(dict.fromkeys(out))


# ---- reading the log ------------------------------------------------------------------------


def _preview(value: str | None) -> str | None:
    if value is None:
        return None
    return value[:PREVIEW_CHARS] + ("…" if len(value) > PREVIEW_CHARS else "")


def run_summary(row: Any, *, names: bool = True) -> dict[str, Any]:
    """A run as listed. *names*: its project, document and title, which a level's are not
    told to the ordinary key."""
    return {
        "id": row.id,
        "kind": row.kind,
        "status": row.status,
        "level": bool(row.level),
        "started_at": row.started_at,
        "finished_at": row.finished_at,
        "title": row.title if names else None,
        "project": row.project if names else None,
        "doc_id": row.doc_id if names else None,
        "actor": row.actor,
        "agent": row.agent,
        "agent_version": row.agent_version,
        "steps": int(row.steps or 0),
        "input_tokens": int(row.input_tokens or 0),
        "output_tokens": int(row.output_tokens or 0),
        "cost_usd": float(row.cost_usd or 0.0),
        "currency": row.currency,
        "duration_ms": int(row.duration_ms or 0),
        "error": row.error,
    }


def step_summary(row: Any) -> dict[str, Any]:
    return {
        "id": int(row.id),
        "run_id": row.run_id,
        "seq": int(row.seq or 0),
        "kind": row.kind,
        "name": row.name,
        "status": row.status,
        "started_at": row.started_at,
        "duration_ms": int(row.duration_ms or 0),
        "model": row.model,
        "input_tokens": int(row.input_tokens or 0),
        "output_tokens": int(row.output_tokens or 0),
        "cost_usd": float(row.cost_usd or 0.0),
        "currency": row.currency,
        "interaction_id": row.interaction_id,
        "erased": bool(row.erased),
        "request_preview": _preview(row.request),
        "response_preview": _preview(row.response),
        "error": row.error,
    }


def list_runs(
    session_factory: Any,
    *,
    levels: bool,
    kind: str = "",
    status: str = "",
    project: str = "",
    doc_id: str = "",
    actor: str = "",
    agent: str = "",
    words: str = "",
    interaction_id: int | None = None,
    limit: int = 50,
    offset: int = 0,
) -> dict[str, Any]:
    """Runs, newest first. *levels*: the caller is kb-api, which is shown every run; the
    ordinary key sees none a level made."""
    from sqlalchemy import func, select

    from pipeline.db_models import TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    limit, offset = max(1, min(int(limit), 500)), max(0, int(offset))
    conds: list[Any] = []
    if not levels:
        conds.append(TraceRun.level.is_(False))
    for column, value in (
        (TraceRun.kind, kind),
        (TraceRun.status, status),
        (TraceRun.project, project),
        (TraceRun.doc_id, doc_id),
        (TraceRun.actor, actor),
        (TraceRun.agent, agent),
    ):
        if value.strip():
            conds.append(column == value.strip())
    if words.strip():
        conds.append(TraceRun.title.contains(words.strip(), autoescape=True))
    if interaction_id is not None:
        conds.append(
            TraceRun.id.in_(
                select(TraceStep.run_id).where(TraceStep.interaction_id == interaction_id)
            )
        )
    with _session_scope(session_factory) as s:
        total = int(s.execute(select(func.count(TraceRun.id)).where(*conds)).scalar_one())
        rows = (
            s.execute(
                select(TraceRun)
                .where(*conds)
                .order_by(TraceRun.started_at.desc(), TraceRun.id)
                .limit(limit)
                .offset(offset)
            )
            .scalars()
            .all()
        )
        runs = [run_summary(r) for r in rows]
        kinds_q = select(TraceRun.kind).distinct().order_by(TraceRun.kind)
        if not levels:
            kinds_q = kinds_q.where(TraceRun.level.is_(False))
        kinds = [str(k) for (k,) in s.execute(kinds_q).all()]
    return {"runs": runs, "total": total, "limit": limit, "offset": offset, "kinds": kinds}


def get_run(session_factory: Any, run_id: str, *, levels: bool) -> dict[str, Any] | None:
    """A run with its steps (texts in previews only); None when the caller may not see it."""
    from sqlalchemy import select

    from pipeline.db_models import TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    with _session_scope(session_factory) as s:
        row = s.get(TraceRun, run_id)
        if row is None or (row.level and not levels):
            return None
        steps = (
            s.execute(
                select(TraceStep)
                .where(TraceStep.run_id == run_id)
                .order_by(TraceStep.seq, TraceStep.id)
            )
            .scalars()
            .all()
        )
        return {**run_summary(row), "steps_list": [step_summary(x) for x in steps]}


def get_step(
    session_factory: Any, run_id: str, step_id: int, *, levels: bool
) -> dict[str, Any] | None:
    """A step with its whole texts; a model's call with its prompts and answer."""
    from pipeline.db_models import AiInteraction, TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    with _session_scope(session_factory) as s:
        run = s.get(TraceRun, run_id)
        row = s.get(TraceStep, step_id)
        if run is None or row is None or row.run_id != run_id or (run.level and not levels):
            return None
        out = {**step_summary(row), "request": row.request, "response": row.response}
        if row.interaction_id is not None:
            ai = s.get(AiInteraction, row.interaction_id)
            if ai is not None:
                out["interaction"] = {
                    "id": int(ai.id),
                    "purpose": ai.purpose,
                    "model": ai.model,
                    "model_served": ai.model_served,
                    "finish_reason": ai.finish_reason,
                    "request_id": ai.request_id,
                    "max_tokens": ai.max_tokens,
                    "temperature": ai.temperature,
                    "request_system": ai.request_system,
                    "request_user": ai.request_user,
                    "response_text": ai.response_text,
                    "error": ai.error,
                }
        return out


# ---- erasing and keeping ----------------------------------------------------------------------


def erase(
    session_factory: Any,
    *,
    documents: Iterable[str] = (),
    projects: Iterable[str] = (),
) -> int:
    """Blank the texts of every step that holds something of these documents or projects,
    and of the model calls behind them, and the title and error of a run about one of them;
    the figures stay. The number of steps blanked."""
    from sqlalchemy import or_, select, update

    from pipeline.db_models import AiInteraction, TraceRef, TraceStep
    from pipeline.document_store import _session_scope

    docs, slugs = sorted(set(documents)), sorted(set(projects))
    if session_factory is None or not (docs or slugs):
        return 0
    from pipeline.db_models import TraceRun

    conds = []
    for start in range(0, len(docs), 500):
        conds.append((TraceRef.kind == "document") & TraceRef.ref.in_(docs[start : start + 500]))
    if slugs:
        conds.append((TraceRef.kind == "project") & TraceRef.ref.in_(slugs))
    with _session_scope(session_factory) as s:
        hits = s.execute(select(TraceRef.run_id, TraceRef.step_id).where(or_(*conds))).all()
        own = [TraceRun.project.in_(slugs)] if slugs else []
        for start in range(0, len(docs), 500):
            own.append(TraceRun.doc_id.in_(docs[start : start + 500]))
        about = {str(r) for (r,) in s.execute(select(TraceRun.id).where(or_(*own))).all()}
        whole = sorted({run_id for run_id, step_id in hits if step_id is None} | about)
        single = sorted({int(step_id) for _, step_id in hits if step_id is not None})
        # A run about the thing names it: a file's name, a URL, an error that quotes it.
        for start in range(0, len(whole), 500):
            s.execute(
                update(TraceRun)
                .where(TraceRun.id.in_(whole[start : start + 500]))
                .values(title=None, error=None)
            )
        step_conds = []
        if whole:
            step_conds.append(TraceStep.run_id.in_(whole))
        if single:
            step_conds.append(TraceStep.id.in_(single))
        if not step_conds:
            return 0
        steps = s.execute(
            select(TraceStep.id, TraceStep.interaction_id).where(or_(*step_conds))
        ).all()
        ids = [int(i) for i, _ in steps]
        interactions = sorted({int(x) for _, x in steps if x is not None})
        for start in range(0, len(ids), 500):
            s.execute(
                update(TraceStep)
                .where(TraceStep.id.in_(ids[start : start + 500]))
                .values(request=None, response=None, error=None, erased=True)
            )
        for start in range(0, len(interactions), 500):
            s.execute(
                update(AiInteraction)
                .where(AiInteraction.id.in_(interactions[start : start + 500]))
                .values(
                    request_system=None,
                    request_user=None,
                    response_text=None,
                    error=None,
                    meta_json=None,
                )
            )
        return len(ids)


def erase_person(session_factory: Any, sub: str, replacement: str) -> None:
    """A deleted account: its runs name nobody, and what it asked is blanked."""
    from sqlalchemy import select, update

    from pipeline.db_models import TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    if session_factory is None:
        return
    with _session_scope(session_factory) as s:
        runs = [
            r
            for (r,) in s.execute(
                select(TraceRun.id).where((TraceRun.actor == sub) | (TraceRun.agent == sub))
            ).all()
        ]
        for start in range(0, len(runs), 500):
            part = runs[start : start + 500]
            s.execute(
                update(TraceStep)
                .where(TraceStep.run_id.in_(part))
                .values(request=None, response=None, error=None, erased=True)
            )
            s.execute(update(TraceRun).where(TraceRun.id.in_(part)).values(title=None, error=None))
        s.execute(update(TraceRun).where(TraceRun.actor == sub).values(actor=replacement))
        s.execute(update(TraceRun).where(TraceRun.agent == sub).values(agent=replacement))


def retention_days(session_factory: Any, default: int) -> int:
    """How long runs are kept: an admin's setting, else the deployment's
    (KB_TRACE_RETENTION_DAYS)."""
    from pipeline.settings_store import load_rows

    raw = load_rows(session_factory, [RETENTION_KEY]).get(RETENTION_KEY)
    try:
        days = int(raw) if raw not in (None, "") else int(default)
    except (TypeError, ValueError):
        days = int(default)
    return max(1, min(days, RETENTION_MAX_DAYS))


def sweep(session_factory: Any, days: int, *, now: datetime | None = None) -> dict[str, int]:
    """Delete the runs (with their steps and refs) begun more than *days* ago, and blank the
    texts of a level's model calls as old: those the log started keeping. Shared projects'
    calls keep theirs, as before."""
    from sqlalchemy import delete, func, or_, select, update

    from pipeline.db_models import AiInteraction, TraceRef, TraceRun, TraceStep
    from pipeline.document_store import _session_scope

    if session_factory is None:
        return {"runs": 0, "interactions": 0}
    cutoff = ((now or datetime.now(UTC)) - timedelta(days=days)).isoformat()
    with _session_scope(session_factory) as s:
        old = [r for (r,) in s.execute(select(TraceRun.id).where(TraceRun.started_at < cutoff))]
        for start in range(0, len(old), 500):
            part = old[start : start + 500]
            s.execute(delete(TraceRef).where(TraceRef.run_id.in_(part)))
            s.execute(delete(TraceStep).where(TraceStep.run_id.in_(part)))
            s.execute(delete(TraceRun).where(TraceRun.id.in_(part)))
        blanked = s.execute(
            update(AiInteraction)
            .where(
                AiInteraction.created_at < cutoff,
                func.lower(AiInteraction.project).like("kbl\\_%", escape="\\"),
                or_(
                    AiInteraction.request_system.is_not(None),
                    AiInteraction.request_user.is_not(None),
                    AiInteraction.response_text.is_not(None),
                ),
            )
            .values(request_system=None, request_user=None, response_text=None, meta_json=None)
        )
        return {"runs": len(old), "interactions": int(getattr(blanked, "rowcount", 0) or 0)}


def save_retention_days(session_factory: Any, days: int | None, updated_by: str) -> None:
    """An admin's setting; None: the deployment's again."""
    from pipeline.settings_store import write_rows

    if days is None:
        write_rows(session_factory, {}, {RETENTION_KEY}, updated_by)
    else:
        write_rows(session_factory, {RETENTION_KEY: str(int(days))}, set(), updated_by)
