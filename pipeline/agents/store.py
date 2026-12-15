"""The reader's draft, its versions and the log of their deployments, in the ledger.

* The draft is saved whatever its issues, and only over the revision it was based on: a save
  from an older draft is refused (409 ``stale_revision``) rather than undoing someone's work.
* Deploying to dev and publishing freeze the draft, once it has no errors, as a new version
  (``dev_snapshot`` or ``release``); versions are never changed or removed.
* Readings run the published version; a rollback points it at an earlier release.
* At the first start the reader is adopted (:func:`ensure_reader`): its draft and version 1
  set nothing of their own, so it reads with AI Management's model and prompts.
* A reader of a retired template (the fixed reader, ``entry_reading_v1``) is adopted anew as
  the agent at start: a new published version, the draft replaced. Its versions stay listed,
  marked retired; they can no longer be published, rolled back to or copied into the draft, and
  a reading that names one runs the published version instead.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Collection
from datetime import UTC, datetime
from typing import Any, Literal

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError

from pipeline.agents.compile import CompiledReading, compile_graph
from pipeline.agents.graph import AgentGraph, GraphNode, parse_graph
from pipeline.agents.registry import (
    NODE_TYPES,
    READER,
    RETIRED_TEMPLATES,
    SLOTS,
    TEMPLATE,
    adopted_graph,
)
from pipeline.agents.validate import GraphIssue, has_errors, validate_graph

logger = logging.getLogger(__name__)

Variant = Literal["prod", "dev"]
_ORDER = {s.type: i for i, s in enumerate(SLOTS)}


class AgentEditorError(Exception):
    def __init__(
        self, code: str, message: str, status: int, issues: list[GraphIssue] | None = None
    ) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status
        self.issues = issues or []

    def detail(self) -> dict[str, Any]:
        out: dict[str, Any] = {"code": self.code, "message": self.message}
        if self.issues:
            out["issues"] = [i.to_dict() for i in self.issues]
        return out


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _scope(factory: Any) -> Any:
    from pipeline.document_store import _session_scope

    if factory is None:
        raise AgentEditorError("no_ledger", "The pipeline has no ledger to keep agents in.", 503)
    return _session_scope(factory)


def _dumps(graph: dict[str, Any]) -> str:
    return json.dumps(graph, ensure_ascii=False, sort_keys=True)


def _lines(value: Any) -> Any:
    """Text with one kind of line end, as a browser's form may send another."""
    if isinstance(value, str):
        return value.replace("\r\n", "\n")
    if isinstance(value, dict):
        return {k: _lines(v) for k, v in value.items()}
    return value


def _typed(node: GraphNode) -> GraphNode:
    """A step's settings as their types say (a form sends ``"9000"`` for 9000), the blank ones
    left out; settings that are not valid stay as they came, for their issues to name."""
    nt = NODE_TYPES.get(node.type)
    config = {k: _lines(v) for k, v in node.config.items()}
    if nt is not None:
        try:
            config = nt.config_model.model_validate(config).model_dump(
                mode="json", exclude_none=True
            )
        except ValueError:
            pass
    return node.model_copy(update={"config": config})


def _normalized(graph: AgentGraph) -> dict[str, Any]:
    """The graph as it is stored: every step the template has, one it lacked there and off
    (which is what lacking it means), in the template's order (unknown ones last), each step's
    settings typed."""
    nodes = [_typed(n) for n in graph.nodes]
    have = {n.type for n in nodes}
    nodes += [
        GraphNode(id=s.id, type=s.type, enabled=False)
        for s in SLOTS
        if not s.required and s.type not in have and s.id not in {n.id for n in nodes}
    ]
    nodes.sort(key=lambda n: _ORDER.get(n.type, len(_ORDER)))
    return graph.model_copy(update={"nodes": nodes}).model_dump(mode="json")


def _shown(raw: str) -> dict[str, Any]:
    """A stored graph as the editor shows it: with the capabilities added since it was saved
    (one of a retired template as it was stored)."""
    graph = json.loads(raw)
    if retired(raw):
        return graph  # type: ignore[no-any-return]
    try:
        return _normalized(parse_graph(graph))
    except ValueError:
        return graph  # type: ignore[no-any-return]


# ---- adopting ------------------------------------------------------------------------------


def ensure_reader(factory: Any) -> bool:
    """Adopt the reader when the ledger has none, or has one of a retired template: True when
    it was adopted now. Two processes starting at once adopt it once (the second's insert
    fails, and it finds the first's)."""
    from pipeline.db_models import AgentDefinition, AgentDeployment, AgentVersion

    if factory is None:
        return False
    graph = _dumps(adopted_graph())
    at = _now()
    try:
        with _scope(factory) as s:
            definition = s.get(AgentDefinition, READER)
            if definition is not None and definition.template == TEMPLATE:
                return False
            anew = definition is not None
            if definition is None:
                definition = AgentDefinition(
                    id=READER, template=TEMPLATE, draft=graph, revision=1, updated_at=at
                )
                s.add(definition)
                s.flush()
            else:  # the fixed reader: its draft goes, its versions stay
                definition.template, definition.draft = TEMPLATE, graph
                definition.revision = int(definition.revision) + 1
                definition.updated_at, definition.updated_by = at, None
                definition.dev_version = None
            last = s.scalar(
                select(func.max(AgentVersion.number)).where(AgentVersion.agent_id == READER)
            )
            version = AgentVersion(
                agent_id=READER,
                number=int(last or 0) + 1,
                kind="release",
                graph=graph,
                revision=int(definition.revision),
                note="Adopted: the reader as an agent"
                + (", in place of the fixed reader" if anew else ""),
                created_at=at,
            )
            s.add(version)
            s.flush()
            definition.published_version = version.id
            s.add(
                AgentDeployment(
                    agent_id=READER, action="adopt", variant="prod", version_id=version.id, at=at
                )
            )
    except IntegrityError:
        return False
    logger.info("The reading agent was adopted as an agent")
    return True


def _template_of(raw: str) -> str:
    try:
        return str(json.loads(raw).get("template") or "")
    except (ValueError, AttributeError):
        return ""


def retired(raw: str) -> bool:
    """Whether a stored graph is of a retired template."""
    return _template_of(raw) in RETIRED_TEMPLATES


class RetiredVersionError(LookupError):
    """A version of a retired template: it no longer runs."""


# ---- reading -------------------------------------------------------------------------------


def _summary(v: Any) -> dict[str, Any] | None:
    if v is None:
        return None
    return {
        "id": int(v.id),
        "number": int(v.number),
        "kind": v.kind,
        "revision": v.revision,
        "note": v.note,
        "created_at": v.created_at,
        "created_by": v.created_by,
        "retired": retired(v.graph),
    }


def _definition(s: Any) -> Any:
    from pipeline.db_models import AgentDefinition

    definition = s.get(AgentDefinition, READER)
    if definition is None:
        raise AgentEditorError("not_adopted", "The reading agent has not been set up yet.", 404)
    return definition


def reader(factory: Any, *, known_models: Collection[str] | None = None) -> dict[str, Any]:
    """The draft with its issues, and the versions the pointers name."""
    from pipeline.db_models import AgentVersion

    with _scope(factory) as s:
        d = _definition(s)
        draft = _shown(d.draft)
        out = {
            "id": d.id,
            "template": d.template,
            "draft": draft,
            "revision": int(d.revision),
            "published": _summary(s.get(AgentVersion, d.published_version))
            if d.published_version
            else None,
            "dev": _summary(s.get(AgentVersion, d.dev_version)) if d.dev_version else None,
            "updated_at": d.updated_at,
            "updated_by": d.updated_by,
        }
    out["issues"] = [i.to_dict() for i in validate_graph(draft, known_models=known_models)]
    return out


def versions(factory: Any) -> list[dict[str, Any]]:
    from pipeline.db_models import AgentVersion

    with _scope(factory) as s:
        query = select(AgentVersion).where(AgentVersion.agent_id == READER)
        rows = s.scalars(query.order_by(AgentVersion.number.desc())).all()
        return [x for x in (_summary(v) for v in rows) if x is not None]


def version(factory: Any, version_id: int) -> dict[str, Any]:
    from pipeline.db_models import AgentVersion

    with _scope(factory) as s:
        v = s.get(AgentVersion, version_id)
        if v is None or v.agent_id != READER:
            raise AgentEditorError("version_not_found", "There is no such version.", 404)
        out = _summary(v) or {}
        out["graph"] = _shown(v.graph)
        return out


def deployments(factory: Any, limit: int = 100) -> list[dict[str, Any]]:
    from pipeline.db_models import AgentDeployment, AgentVersion

    with _scope(factory) as s:
        query = (
            select(AgentDeployment, AgentVersion.number)
            .outerjoin(AgentVersion, AgentVersion.id == AgentDeployment.version_id)
            .where(AgentDeployment.agent_id == READER)
            .order_by(AgentDeployment.id.desc())
            .limit(max(1, min(limit, 500)))
        )
        return [
            {
                "id": int(row.id),
                "action": row.action,
                "variant": row.variant,
                "version_id": row.version_id,
                "number": number,
                "at": row.at,
                "by": row.by,
                "note": row.note,
            }
            for row, number in s.execute(query).all()
        ]


def load_compiled(
    factory: Any, version_id: int | None = None, *, variant: Variant = "prod"
) -> CompiledReading | None:
    """Version *version_id* (None: the one *variant* points at) as a reading runs it. None
    when the reader has no such pointer yet; LookupError when the version named is not one."""
    from pipeline.db_models import AgentDefinition, AgentVersion

    if factory is None:
        return None
    with _scope(factory) as s:
        if version_id is None:
            d = s.get(AgentDefinition, READER)
            version_id = (
                None if d is None else d.published_version if variant == "prod" else d.dev_version
            )
            if version_id is None:
                return None
        v = s.get(AgentVersion, version_id)
        if v is None or v.agent_id != READER:
            raise LookupError(f"no version {version_id} of the reading agent")
        if retired(v.graph):
            raise RetiredVersionError(f"version {v.number} of the reader is retired")
        return compile_graph(parse_graph(json.loads(v.graph)), version_id=v.id, number=v.number)


# ---- changing ------------------------------------------------------------------------------


def save_draft(
    factory: Any,
    graph: dict[str, Any],
    revision: int,
    *,
    actor: str | None,
    known_models: Collection[str] | None = None,
) -> dict[str, Any]:
    """Save the draft over *revision*: even with errors, never over a newer one."""
    try:
        parsed = parse_graph(graph)
    except ValueError as exc:
        raise AgentEditorError("invalid_graph", f"Not a graph of an agent: {exc}", 422) from exc
    if parsed.template != TEMPLATE:
        raise AgentEditorError("template_mismatch", "The template of an agent cannot change.", 422)
    stored = _normalized(parsed)
    _replace_draft(factory, stored, actor=actor, revision=revision)
    issues = validate_graph(stored, known_models=known_models)
    return {"revision": revision + 1, "graph": stored, "issues": [i.to_dict() for i in issues]}


def _replace_draft(
    factory: Any, graph: dict[str, Any], *, actor: str | None, revision: int | None
) -> None:
    """The draft becomes *graph*: only over *revision* when one is given."""
    from pipeline.db_models import AgentDefinition

    with _scope(factory) as s:
        query = update(AgentDefinition).where(AgentDefinition.id == READER)
        if revision is not None:
            query = query.where(AgentDefinition.revision == revision)
        done = s.execute(
            query.values(
                draft=_dumps(graph),
                revision=AgentDefinition.revision + 1,
                updated_at=_now(),
                updated_by=actor,
            )
        )
        if getattr(done, "rowcount", 0) == 1:
            return
        _definition(s)  # not adopted: 404
        raise AgentEditorError(
            "stale_revision", "The draft was changed meanwhile: load it again first.", 409
        )


def _frozen(
    factory: Any,
    kind: Literal["release", "dev_snapshot"],
    *,
    actor: str | None,
    note: str | None,
    known_models: Collection[str] | None,
    revision: int | None,
) -> int:
    """The draft frozen as a new version, pointed at: its id. *revision*: the draft's that the
    admin saw; a draft changed since is not frozen unseen."""
    from pipeline.db_models import AgentDeployment, AgentVersion

    try:
        with _scope(factory) as s:
            d = _definition(s)
            if revision is not None and int(d.revision) != revision:
                raise AgentEditorError(
                    "stale_revision", "The draft was changed meanwhile: load it again first.", 409
                )
            graph = json.loads(d.draft)
            issues = validate_graph(graph, known_models=known_models)
            if has_errors(issues):
                raise AgentEditorError(
                    "invalid_graph", "Mend the draft's errors first.", 422, issues
                )
            last = s.scalar(
                select(func.max(AgentVersion.number)).where(AgentVersion.agent_id == READER)
            )
            at = _now()
            v = AgentVersion(
                agent_id=READER,
                number=int(last or 0) + 1,
                kind=kind,
                graph=d.draft,
                revision=int(d.revision),
                note=(note or "").strip()[:2000] or None,
                created_at=at,
                created_by=actor,
            )
            s.add(v)
            s.flush()
            variant: Variant = "prod" if kind == "release" else "dev"
            if variant == "prod":
                d.published_version = v.id
            else:
                d.dev_version = v.id
            action = "publish" if kind == "release" else "deploy_dev"
            s.add(
                AgentDeployment(
                    agent_id=READER,
                    action=action,
                    variant=variant,
                    version_id=v.id,
                    at=at,
                    by=actor,
                    note=v.note,
                )
            )
            return int(v.id)
    except IntegrityError as exc:  # another version took the number meanwhile
        raise AgentEditorError("busy", "Another version was just made: try again.", 409) from exc


def deploy_dev(
    factory: Any,
    *,
    actor: str | None,
    known_models: Collection[str] | None = None,
    revision: int | None = None,
) -> dict[str, Any]:
    """Freeze the draft as a dev snapshot, which test readings run."""
    _frozen(
        factory,
        "dev_snapshot",
        actor=actor,
        note=None,
        known_models=known_models,
        revision=revision,
    )
    return reader(factory, known_models=known_models)


def publish(
    factory: Any,
    *,
    note: str | None,
    actor: str | None,
    known_models: Collection[str] | None = None,
    revision: int | None = None,
) -> dict[str, Any]:
    """Freeze the draft as a release, which every reading from now on runs."""
    _frozen(
        factory, "release", actor=actor, note=note, known_models=known_models, revision=revision
    )
    return reader(factory, known_models=known_models)


def rollback(factory: Any, version_id: int, *, actor: str | None) -> dict[str, Any]:
    """Point the published version back at an earlier release."""
    from pipeline.db_models import AgentDeployment, AgentVersion

    with _scope(factory) as s:
        d = _definition(s)
        v = s.get(AgentVersion, version_id)
        if v is None or v.agent_id != READER or v.kind != "release":
            raise AgentEditorError(
                "not_a_release", "Only a published version can be rolled back to.", 422
            )
        if retired(v.graph):
            raise AgentEditorError(
                "retired", "That version is of the fixed reader, which no longer runs.", 422
            )
        d.published_version = v.id
        s.add(
            AgentDeployment(
                agent_id=READER,
                action="rollback",
                variant="prod",
                version_id=v.id,
                at=_now(),
                by=actor,
            )
        )
    return reader(factory)


def reset_draft(
    factory: Any, version_id: int, *, actor: str | None, revision: int | None = None
) -> dict[str, Any]:
    """The draft becomes a copy of a version (over *revision* alone, when one is given)."""
    graph = version(factory, version_id)["graph"]
    if graph.get("template") in RETIRED_TEMPLATES:
        raise AgentEditorError(
            "retired", "That version is of the fixed reader, which no longer runs.", 422
        )
    _replace_draft(factory, graph, actor=actor, revision=revision)
    return reader(factory)


def readopt(factory: Any, *, actor: str | None, revision: int | None = None) -> dict[str, Any]:
    """The draft becomes the adopted one again: every setting inherited, every capability on."""
    _replace_draft(factory, adopted_graph(), actor=actor, revision=revision)
    return reader(factory)
