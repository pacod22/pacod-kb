"""The stored graph of an agent: ``agent_definitions.draft`` and ``agent_versions.graph``.

Schema version 1. A graph follows its template (pipeline/agents/registry.py), which fixes the
steps' order, so it holds nodes and no edges.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field

SCHEMA_VERSION = 1


class GraphNode(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=r"^[a-z][a-z0-9_]{0,31}$")
    type: str = Field(min_length=1, max_length=64)
    enabled: bool = True
    # Checked against its type's config model (registry.NodeType.config_model).
    config: dict[str, Any] = Field(default_factory=dict)


class GraphMeta(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(default="", max_length=100)
    description: str = Field(default="", max_length=1000)


class AgentGraph(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: int = SCHEMA_VERSION
    template: str = Field(min_length=1, max_length=32)
    meta: GraphMeta = Field(default_factory=GraphMeta)
    nodes: list[GraphNode] = Field(default_factory=list, max_length=32)

    def node(self, type_: str) -> GraphNode | None:
        return next((n for n in self.nodes if n.type == type_), None)


def migrate_graph(raw: dict[str, Any]) -> dict[str, Any]:
    """A stored graph brought up to :data:`SCHEMA_VERSION`: converters are keyed by the version
    they upgrade from, and there are none yet."""
    version = int(raw.get("schema_version") or 1)
    if version > SCHEMA_VERSION:
        raise ValueError(f"graph schema_version {version} is newer than {SCHEMA_VERSION}")
    return {**raw, "schema_version": SCHEMA_VERSION}


def parse_graph(raw: Any) -> AgentGraph:
    """A graph from its JSON; pydantic's ValidationError (a ValueError) when it is not one."""
    if not isinstance(raw, dict):
        raise ValueError("a graph is a JSON object")
    return AgentGraph.model_validate(migrate_graph(raw))
