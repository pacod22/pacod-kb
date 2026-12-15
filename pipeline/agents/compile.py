"""A graph turned into what a reading needs of it: the values its version sets, and the
capabilities it has on. Pure: nothing is read from the ledger here."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Any

from pydantic import ValidationError

from pipeline.agents.graph import AgentGraph
from pipeline.agents.registry import NODE_TYPES, SLOTS, TEMPLATE


class CompileError(ValueError):
    pass


@dataclass(frozen=True)
class CompiledReading:
    """A version of the reader: *values* holds what it sets itself, by target (a target it
    leaves blank is not there, and inherits); *on* the capabilities it has."""

    version_id: int | None = None
    number: int | None = None
    values: Mapping[str, Any] = field(default_factory=dict)
    on: frozenset[str] = frozenset(s.type for s in SLOTS if s.default_on)


def compile_graph(
    graph: AgentGraph, *, version_id: int | None = None, number: int | None = None
) -> CompiledReading:
    """*graph* as a reading runs it. A capability that is off sets nothing."""
    if graph.template != TEMPLATE:
        raise CompileError(f"unknown template {graph.template!r}")
    values: dict[str, Any] = {}
    on: set[str] = set()
    for node in graph.nodes:
        nt = NODE_TYPES.get(node.type)
        if nt is None:
            raise CompileError(f"unknown step {node.type!r}")
        if nt.toggleable and not node.enabled:
            continue
        on.add(nt.type)
        try:
            config = nt.config_model.model_validate(node.config)
        except ValidationError as exc:
            raise CompileError(f"the settings of {node.id!r} are not valid: {exc}") from exc
        targets = nt.field_targets()
        for name, value in config.model_dump().items():
            if value is not None and name in targets:
                values[targets[name]] = value
    return CompiledReading(version_id=version_id, number=number, values=values, on=frozenset(on))
