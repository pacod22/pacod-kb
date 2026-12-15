"""What is wrong with a graph, capability by capability. A draft is saved whatever its issues
(it is work in progress); only a graph without errors is deployed or published."""

from __future__ import annotations

from collections.abc import Collection
from dataclasses import asdict, dataclass
from typing import Any, Literal

from pydantic import ValidationError

from pipeline.agents.graph import AgentGraph, GraphNode, parse_graph
from pipeline.agents.registry import NODE_TYPES, RETIRED_TEMPLATES, SLOTS, TEMPLATE, NodeType


@dataclass(frozen=True)
class GraphIssue:
    code: str
    message: str
    node_id: str | None = None
    field: str | None = None
    severity: Literal["error", "warning"] = "error"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def has_errors(issues: list[GraphIssue]) -> bool:
    return any(i.severity == "error" for i in issues)


def validate_graph(raw: Any, *, known_models: Collection[str] | None = None) -> list[GraphIssue]:
    """The issues of *raw*. *known_models*: the names the gateway offers kb's key; a model a
    step names that is not among them is an error. None or empty (the gateway cannot be
    asked): models are not checked."""
    try:
        graph = parse_graph(raw)
    except (ValueError, ValidationError) as exc:
        return [GraphIssue("invalid_graph", f"Not a graph of an agent: {exc}")]
    return check_graph(graph, known_models=known_models)


def check_graph(
    graph: AgentGraph, *, known_models: Collection[str] | None = None
) -> list[GraphIssue]:
    if graph.template in RETIRED_TEMPLATES:
        return [
            GraphIssue(
                "retired_template",
                "This is a version of the fixed reader, which the agent replaced: it no longer "
                "runs.",
            )
        ]
    if graph.template != TEMPLATE:
        return [GraphIssue("unknown_template", f"There is no template {graph.template!r}.")]
    issues: list[GraphIssue] = []
    ids: set[str] = set()
    types: set[str] = set()
    for node in graph.nodes:
        nt = NODE_TYPES.get(node.type)
        if nt is None:
            issues.append(
                GraphIssue("unknown_node_type", f"There is no capability {node.type!r}.", node.id)
            )
            continue
        if node.id in ids or node.type in types:
            issues.append(
                GraphIssue("duplicate_node", f"{nt.label} is there twice.", node.id)
            )
        ids.add(node.id)
        types.add(node.type)
        if not nt.toggleable and not node.enabled:
            issues.append(
                GraphIssue("not_toggleable", f"{nt.label} cannot be off.", node.id)
            )
        issues += _check_fields(node, nt, known_models)
    for slot in SLOTS:
        if slot.required and slot.type not in types:
            label = NODE_TYPES[slot.type].label
            issues.append(
                GraphIssue("missing_required_node", f"{label} is missing.", slot.id)
            )
    on = {n.type for n in graph.nodes if n.enabled}
    decisions = graph.node("policy.decisions")
    given = decisions.config if decisions is not None else {}
    auto, suggest = given.get("auto"), given.get("suggest")
    if isinstance(auto, int | float) and isinstance(suggest, int | float) and suggest > auto:
        issues.append(
            GraphIssue(
                "thresholds_crossed",
                "Decisions: a person is to be asked from a higher confidence than what is "
                "saved without asking.",
                "decisions",
                "suggest",
            )
        )
    if "tool.find_entries" not in on:
        issues.append(
            GraphIssue(
                "no_lookup",
                "Without searching the knowledge base the agent cannot find who and what is "
                "there already: it completes only what it happens to name exactly.",
                "find",
                severity="warning",
            )
        )
    return issues


def _check_fields(
    node: GraphNode, nt: NodeType, known_models: Collection[str] | None
) -> list[GraphIssue]:
    targets = nt.field_targets()
    out: list[GraphIssue] = []
    try:
        config = nt.config_model.model_validate(node.config)
    except ValidationError as exc:
        for err in exc.errors():
            name = str(err["loc"][0]) if err["loc"] else None
            prompt = bool(name and targets.get(name, "").startswith("prompt."))
            known = nt.config_model.model_fields.get(name or "")
            title = (known.title if known else None) or name or "settings"
            out.append(
                GraphIssue(
                    "invalid_prompt" if prompt else "invalid_config",
                    f"{nt.label}: {title}: {err['msg']}",
                    node.id,
                    name,
                )
            )
        return out
    for name, value in config.model_dump().items():
        target = targets.get(name, "")
        if value is None:
            continue
        if target.startswith("prompt.") and not str(value).strip():
            out.append(
                GraphIssue(
                    "invalid_prompt", f"{nt.label}: the instructions are blank.", node.id, name
                )
            )
        extra = nt.config_model.model_fields[name].json_schema_extra
        widget = extra.get("x-widget") if isinstance(extra, dict) else None
        if widget == "model" and known_models and value not in known_models:
            out.append(
                GraphIssue(
                    "unknown_model",
                    f"{nt.label}: the AI gateway does not offer {value} to kb's key.",
                    node.id,
                    name,
                )
            )
    return out
