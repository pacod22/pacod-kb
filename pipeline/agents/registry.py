"""The reading agent's steps (node types) and its template.

One :class:`NodeType` per step of advanced reading, each with a config model whose fields are
all optional: None (blank) inherits. Every field carries in its JSON schema ``x-target``, the
setting it stands for, and may carry ``x-widget``, the editor's way of showing it. A target is
``<group>.<name>``:

* ``runtime.<field>`` — AI Management's model settings (pipeline/runtime_config.py);
* ``prompt.<id>`` — AI Management's prompts (pipeline/prompt_config.py);
* ``reading.<name>`` — the agent's own, with a default in code (pipeline/agents/effective.py);
* ``kb_api.<name>`` — kb-api's, which it applies when the version leaves it blank
  (``KB_EXTRACT_ROUNDS``, and three attempts of a round).

The template fixes the steps' order. A step that is not toggleable is always on; the trial save
and the saving itself run in kb-api, and are shown, not set.
"""

from __future__ import annotations

import builtins
from dataclasses import dataclass
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

TARGET_GROUPS = ("runtime", "prompt", "reading", "kb_api")
TEMPLATE = "entry_reading_v1"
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
    max_chars: int | None = _f(
        "reading.max_chars", title="Characters of the document read", ge=1000, le=1_000_000
    )
    pdf_text_threshold: int | None = _f(
        "reading.pdf_text_threshold",
        title="A PDF with less text than this goes to the model as it is",
        ge=0,
        le=100_000,
    )
    use_file_name: bool | None = _f("reading.use_file_name", title="Read the file name")
    use_path: bool | None = _f("reading.use_path", title="Read the folder path")


class RouteConfig(_Config):
    model: str | None = _f(
        "reading.route_model", "model", title="Model (blank: the draft's)", max_length=255
    )
    max_tokens: int | None = _f(
        "reading.route_max_tokens", title="Max output tokens", ge=200, le=32_000
    )
    prompt: str | None = _f(
        "prompt.extract_route_system", title="Instructions", min_length=1, max_length=20_000
    )
    head_chars: int | None = _f(
        "reading.route_head_chars",
        title="Characters of the document's beginning it reads",
        ge=500,
        le=200_000,
    )

    @field_validator("model")
    @classmethod
    def _model(cls, value: str | None) -> str | None:
        return _model_name(value)


TypeKey = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,39}$")]
Instruction = Annotated[str, StringConstraints(max_length=2000)]


class KnownConfig(_Config):
    max_sent: int | None = _f(
        "reading.known_max_sent", title="Entries the model is told of, at most", ge=0, le=5000
    )
    min_word_len: int | None = _f(
        "reading.known_min_word_len",
        title="Shortest word of a title that names its entry",
        ge=2,
        le=20,
    )


class DraftConfig(_Config):
    model: str | None = _f(
        "runtime.extract_model", "model", title="Model", min_length=1, max_length=255
    )
    max_tokens: int | None = _f(
        "runtime.extract_max_tokens", title="Max output tokens", ge=1000, le=200_000
    )
    prompt: str | None = _f(
        "prompt.extract_system", title="Instructions", min_length=1, max_length=20_000
    )
    # By a type's key, whatever space has it: told with the type, whether types are picked.
    type_instructions: dict[TypeKey, Instruction] | None = _f(
        "reading.type_instructions", "type_map", title="Instructions by type", max_length=100
    )

    @field_validator("model")
    @classmethod
    def _model(cls, value: str | None) -> str | None:
        return _model_name(value)


class ReviewConfig(_Config):
    model: str | None = _f(
        "reading.review_model", "model", title="Model (blank: the draft's)", max_length=255
    )
    max_tokens: int | None = _f(
        "reading.review_max_tokens",
        title="Max output tokens (blank: the draft's)",
        ge=1000,
        le=200_000,
    )
    prompt: str | None = _f(
        "prompt.extract_review_system", title="Instructions", min_length=1, max_length=20_000
    )

    @field_validator("model")
    @classmethod
    def _model(cls, value: str | None) -> str | None:
        return _model_name(value)


class RepairConfig(_Config):
    max_rounds: int | None = _f("kb_api.max_rounds", title="Rounds, at most", ge=1, le=10)
    attempts: int | None = _f("kb_api.attempts", title="Tries of a round that fails", ge=1, le=5)
    stop_when_unchanged: bool | None = _f(
        "reading.stop_when_unchanged", title="Stop when a round leaves the same problems"
    )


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
        """What kind of step it is, as its type begins: input, route, context, generate, check,
        loop or output (the editor colours a step by it)."""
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
            "The document as the pipeline converted it, with its file name and folder path.",
            DocumentConfig,
        ),
        NodeType(
            "route.types",
            "Picking the types",
            "A first call picks the types the document holds, from its beginning, its file "
            "name and its path: the entries are then looked for of those alone. If it fails or "
            "picks none, every type is read for. Once per reading; a round whose second opinion "
            "finds things of a type left out reads them all.",
            RouteConfig,
            toggleable=True,
        ),
        NodeType(
            "context.known_entries",
            "Known entries",
            "The entries the knowledge base has that the document names, by title, email "
            "address or the longest word of the title. kb-api sends those its reader may see.",
            KnownConfig,
        ),
        NodeType(
            "generate.draft",
            "Finding entries",
            "The model records the entries the document holds, each value with its quote; "
            "from the second round on it mends its last answer.",
            DraftConfig,
        ),
        NodeType(
            "check.review",
            "Second opinion",
            "A second call checks the entries against the document.",
            ReviewConfig,
            toggleable=True,
        ),
        NodeType(
            "check.quotes",
            "Quotes",
            "Every value's quote is looked for in the source it names.",
            toggleable=True,
        ),
        NodeType(
            "check.trial_save",
            "Trial save",
            "kb-api tries the entries as it would save them, and undoes that.",
            where="kb-api",
        ),
        NodeType(
            "loop.repair",
            "Rounds",
            "While something is wrong, another round is told what to fix.",
            RepairConfig,
            where="kb-api",
        ),
        NodeType(
            "output.save",
            "Saving",
            "kb-api saves what can be saved, in the name of whoever had the document read.",
            where="kb-api",
        ),
    )
}


@dataclass(frozen=True)
class Slot:
    id: str  # the node's id in a graph
    type: str
    required: bool  # it must be in the graph (a toggleable one may be off)
    default_on: bool = True  # in the adopted graph, and in a version that does not have it


# The steps in order.
SLOTS: tuple[Slot, ...] = (
    Slot("input", "input.document", True),
    Slot("route", "route.types", False, default_on=False),
    Slot("known", "context.known_entries", True),
    Slot("draft", "generate.draft", True),
    Slot("review", "check.review", False),
    Slot("quotes", "check.quotes", False),
    Slot("trial", "check.trial_save", True),
    Slot("loop", "loop.repair", True),
    Slot("output", "output.save", True),
)


def adopted_graph() -> dict[str, Any]:
    """The reader as it read before it was an agent: every step there, and on but for picking
    the types; every setting blank, so that AI Management's and the environment's apply."""
    return {
        "schema_version": 1,
        "template": TEMPLATE,
        "meta": {
            "name": "Reader",
            "description": "Reads a document added in Advanced mode for the entries it holds.",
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
