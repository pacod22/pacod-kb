"""The reader's capabilities (node types) and its template.

The reader is an agent: a model that reads a document with tools, and decides itself what to
look up, what to stage, when to check and when it is done (pipeline/reading.py,
kb_api/extracting.py).
A version of it is not a sequence of steps but what it may use and the rules it works under:
one :class:`NodeType` per capability (its tools, the second opinion) or policy (what is
decided by whom, the budget), each with a config model whose fields are all optional: None
(blank) inherits. Every field carries in its JSON schema ``x-target``, the setting it stands
for, and may carry ``x-widget``, the editor's way of showing it. A target is
``<group>.<name>``:

* ``runtime.<field>`` — AI Management's model settings (pipeline/runtime_config.py);
* ``prompt.<id>`` — AI Management's prompts (pipeline/prompt_config.py);
* ``reading.<name>`` — the pipeline's, with a default in code (pipeline/agents/effective.py);
* ``kb_api.<name>`` — what kb-api applies (the tools it runs, the decisions, the budget), with
  a default in code too.

The template's order is the editor's alone: the agent chooses its own. A capability that is not
toggleable is always there.
"""

from __future__ import annotations

import builtins
from dataclasses import dataclass
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

TARGET_GROUPS = ("runtime", "prompt", "reading", "kb_api")
TEMPLATE = "entry_agent_v1"
# The templates of earlier readers: their versions stay listed, retired, and no longer run.
RETIRED_TEMPLATES = ("entry_reading_v1",)
READER = "reader"  # kb's one agent: the reader


def _f(target: str, widget: str | None = None, **kwargs: Any) -> Any:
    """A config field: optional, None inherits, tagged with its target."""
    extra: dict[str, Any] = {"x-target": target}
    if widget:
        extra["x-widget"] = widget
    if target.startswith("prompt."):
        extra["x-widget"] = "prompt"
        extra["x-prompt-id"] = target.split(".", 1)[1]
    return Field(default=None, json_schema_extra=extra, **kwargs)


def _model_name(value: str | None) -> str | None:
    if value is None:
        return None
    from pipeline.runtime_config import valid_model_name

    return valid_model_name(value.strip())


class _Config(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EmptyConfig(_Config):
    pass


class DocumentConfig(_Config):
    head_chars: int | None = _f(
        "reading.head_chars",
        title="Characters of the document given at the start",
        ge=1000,
        le=200_000,
    )
    pdf_text_threshold: int | None = _f(
        "reading.pdf_text_threshold",
        title="A PDF with less text than this goes to the model as it is",
        ge=0,
        le=100_000,
    )
    use_file_name: bool | None = _f("reading.use_file_name", title="Read the file name")
    use_path: bool | None = _f("reading.use_path", title="Read the folder path")


TypeKey = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,39}$")]
Instruction = Annotated[str, StringConstraints(max_length=2000)]


class AgentConfig(_Config):
    model: str | None = _f(
        "runtime.extract_model", "model", title="Model", min_length=1, max_length=255
    )
    max_tokens: int | None = _f(
        "runtime.extract_max_tokens", title="Max output tokens of a turn", ge=1000, le=200_000
    )
    reasoning_effort: Literal["none", "low", "medium", "high", "xhigh"] | None = _f(
        "reading.reasoning_effort", "choice", title="Reasoning effort (blank: the model's own)"
    )
    prompt: str | None = _f(
        "prompt.reader_agent_system", title="Instructions", min_length=1, max_length=20_000
    )
    # By a type's key, whatever space has it: told with the type.
    type_instructions: dict[TypeKey, Instruction] | None = _f(
        "reading.type_instructions", "type_map", title="Instructions by type", max_length=100
    )

    @field_validator("model")
    @classmethod
    def _model(cls, value: str | None) -> str | None:
        return _model_name(value)


class ReadConfig(_Config):
    max_chars: int | None = _f(
        "kb_api.read_max_chars", title="Characters one call reads, at most", ge=1000, le=100_000
    )


class FindConfig(_Config):
    limit: int | None = _f(
        "kb_api.find_limit", title="Entries one search finds, at most", ge=1, le=50
    )
    by_meaning: bool | None = _f(
        "kb_api.find_by_meaning", title="Search by meaning too, not only by words"
    )


class ReviewConfig(_Config):
    model: str | None = _f(
        "reading.review_model", "model", title="Model (blank: the agent's)", max_length=255
    )
    max_tokens: int | None = _f(
        "reading.review_max_tokens",
        title="Max output tokens (blank: the agent's)",
        ge=1000,
        le=200_000,
    )
    prompt: str | None = _f(
        "prompt.reader_second_opinion_system",
        title="Instructions",
        min_length=1,
        max_length=20_000,
    )
    required: Literal["never", "unsure", "many", "always"] | None = _f(
        "kb_api.review_required",
        "choice",
        title="Required before finishing: never, when a decision is unsure, when much was "
        "staged, or always",
    )
    many: int | None = _f(
        "kb_api.review_many", title="What counts as much: entries and links staged", ge=1, le=500
    )

    @field_validator("model")
    @classmethod
    def _model(cls, value: str | None) -> str | None:
        return _model_name(value)


class DecisionConfig(_Config):
    auto: float | None = _f(
        "kb_api.auto_confidence",
        title="Saved without asking from this confidence on (0 to 1)",
        ge=0.0,
        le=1.0,
    )
    suggest: float | None = _f(
        "kb_api.suggest_confidence",
        title="Below the first, a person is asked from this confidence on; below it, only "
        "reported (0 to 1)",
        ge=0.0,
        le=1.0,
    )


class BudgetConfig(_Config):
    max_turns: int | None = _f(
        "kb_api.max_turns", title="Turns of the model, at most", ge=3, le=200
    )
    max_cost: float | None = _f(
        "kb_api.max_cost", title="Cost of a reading in USD, at most", ge=0.01, le=100.0
    )
    attempts: int | None = _f("kb_api.attempts", title="Tries of a turn that fails", ge=1, le=5)


Where = Literal["pipeline", "kb-api"]


@dataclass(frozen=True)
class NodeType:
    type: str
    label: str
    description: str
    config_model: builtins.type[BaseModel] = EmptyConfig  # (its field ``type`` hides the builtin)
    toggleable: bool = False  # False: always on
    where: Where = "pipeline"  # the service that runs it

    @property
    def category(self) -> str:
        """What kind of capability it is, as its type begins: input, generate, tool, policy or
        output (the editor groups and colours them by it)."""
        return self.type.split(".", 1)[0]

    def field_targets(self) -> dict[str, str]:
        """{config field: its target}."""
        out: dict[str, str] = {}
        for name, info in self.config_model.model_fields.items():
            extra = info.json_schema_extra
            target = extra.get("x-target") if isinstance(extra, dict) else None
            if isinstance(target, str):
                out[name] = target
        return out


NODE_TYPES: dict[str, NodeType] = {
    n.type: n
    for n in (
        NodeType(
            "input.document",
            "Document",
            "What the agent is given at the start: the document's beginning as the pipeline "
            "converted it (a PDF with almost no text, as it is), its file name and folder path, "
            "and the space's types with what links to each.",
            DocumentConfig,
        ),
        NodeType(
            "generate.agent",
            "The agent",
            "A model that reads the document with the tools below, turn after turn: it plans, "
            "looks up, stages entries and relations with its confidence, checks, and decides "
            "when it is done.",
            AgentConfig,
        ),
        NodeType(
            "tool.read_document",
            "Reading on",
            "read_document: a part of the document past what it was given at the start.",
            ReadConfig,
            toggleable=True,
            where="kb-api",
        ),
        NodeType(
            "tool.find_in_document",
            "Finding in the document",
            "find_in_document: the passages of the document that hold some words.",
            toggleable=True,
            where="kb-api",
        ),
        NodeType(
            "tool.find_entries",
            "Searching the knowledge base",
            "find_entries: entries by their words, and by meaning, in the document's space and "
            "the spaces above it (from a private space its organisation and workspaces; from a "
            "workspace its organisation) that whoever had it read may read.",
            FindConfig,
            toggleable=True,
            where="kb-api",
        ),
        NodeType(
            "tool.get_entry",
            "Looking at an entry",
            "get_entry: an entry's values, its links, and what links to it, in the same spaces.",
            toggleable=True,
            where="kb-api",
        ),
        NodeType(
            "tool.search_passages",
            "Searching documents by meaning",
            "search_passages: the passages nearest in meaning to a text, from the vector store, "
            "of the other documents and the entries in the same spaces as find_entries (an "
            "entry's file only in a field shown to agents), with their similarity. It reads "
            "more than entries: what those documents say. Off unless switched on.",
            toggleable=True,
            where="kb-api",
        ),
        NodeType(
            "tool.working_set",
            "Staging",
            "put_entry, link, drop, check and finish: what the agent stages is kept apart until "
            "it finishes; check answers what saving would refuse and which quotes are not in "
            "the document.",
            where="kb-api",
        ),
        NodeType(
            "tool.second_opinion",
            "Second opinion",
            "second_opinion: another call checks what was staged against the document. The "
            "agent asks for it when it sees fit; it can also be required before finishing.",
            ReviewConfig,
            toggleable=True,
        ),
        NodeType(
            "policy.decisions",
            "Decisions",
            "Each entry, match with a known entry and relation carries the agent's confidence. "
            "From the first threshold on it is saved; from the second, a person is asked on the "
            "document's page; below, it is only reported. A value an entry already has "
            "otherwise, and anything about an entry of a wider space, is always asked.",
            DecisionConfig,
            where="kb-api",
        ),
        NodeType(
            "policy.budget",
            "Budget",
            "At most so many turns and so much cost a reading: at the limit, what passed the "
            "checks is saved, and the report says it stopped.",
            BudgetConfig,
            where="kb-api",
        ),
        NodeType(
            "output.save",
            "Saving",
            "Once the agent finishes, kb-api saves what passed, in the name of whoever had the "
            "document read: nothing before, so a reading that fails leaves nothing half done.",
            where="kb-api",
        ),
    )
}

# The tools of each capability, as the model is offered them.
TOOLS_OF: dict[str, tuple[str, ...]] = {
    "tool.read_document": ("read_document",),
    "tool.find_in_document": ("find_in_document",),
    "tool.find_entries": ("find_entries",),
    "tool.get_entry": ("get_entry",),
    "tool.search_passages": ("search_passages",),
    "tool.working_set": ("put_entry", "link", "drop", "check", "finish"),
    "tool.second_opinion": ("second_opinion",),
}


@dataclass(frozen=True)
class Slot:
    id: str  # the node's id in a graph
    type: str
    required: bool  # it must be in the graph (a toggleable one may be off)
    default_on: bool = True  # in the adopted graph, and in a version that does not have it


# The capabilities, in the editor's order.
SLOTS: tuple[Slot, ...] = (
    Slot("input", "input.document", True),
    Slot("agent", "generate.agent", True),
    Slot("read", "tool.read_document", False),
    Slot("find_text", "tool.find_in_document", False),
    Slot("find", "tool.find_entries", False),
    Slot("get", "tool.get_entry", False),
    # Off unless switched on: versions published before it do not gain it, nor its searches.
    Slot("passages", "tool.search_passages", False, default_on=False),
    Slot("working", "tool.working_set", True),
    Slot("review", "tool.second_opinion", False),
    Slot("decisions", "policy.decisions", True),
    Slot("budget", "policy.budget", True),
    Slot("output", "output.save", True),
)


def adopted_graph() -> dict[str, Any]:
    """The reader as it is adopted: every capability there and on, every setting blank, so that
    AI Management's and the code's defaults apply."""
    return {
        "schema_version": 1,
        "template": TEMPLATE,
        "meta": {
            "name": "Reader",
            "description": "Reads a document added in Advanced mode for the entries it holds, "
            "completing what the knowledge base has and recording the relations it states.",
        },
        "nodes": [
            {"id": s.id, "type": s.type, "enabled": s.default_on, "config": {}} for s in SLOTS
        ],
    }


def registry_payload() -> dict[str, Any]:
    """The steps and the template, for the editor."""
    return {
        "template": TEMPLATE,
        "node_types": [
            {
                "type": nt.type,
                "label": nt.label,
                "description": nt.description,
                "category": nt.category,
                "toggleable": nt.toggleable,
                "where": nt.where,
                "config_schema": nt.config_model.model_json_schema(),
            }
            for nt in NODE_TYPES.values()
        ],
        "slots": [
            {"id": s.id, "type": s.type, "required": s.required, "default_on": s.default_on}
            for s in SLOTS
        ],
    }
