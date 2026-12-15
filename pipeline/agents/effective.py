"""What a reading runs with: the values its version sets, over AI Management's (``app_settings``)
and the environment's, over the code's own defaults.

A version that leaves a setting blank inherits it, so the adopted version (every setting blank)
reads with AI Management's model and prompts and the defaults below. What kb-api applies itself
(the tools it runs, the decisions, the budget) is given to it with each turn
(:meth:`Reading.agent`).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from pipeline.agents.compile import CompiledReading
from pipeline.agents.registry import TOOLS_OF

HEAD_CHARS = 30_000  # of the document, given at the start
SCANT_CHARS = 200  # with less text than this, a PDF goes to the model as it is too
READ_MAX_CHARS = 20_000  # one read_document call, at most
FIND_LIMIT = 10
AUTO_CONFIDENCE, SUGGEST_CONFIDENCE = 0.8, 0.4
MAX_TURNS, MAX_COST, ATTEMPTS = 60, 1.0, 3
REVIEW_MANY = 15


@dataclass(frozen=True)
class Reading:
    version_id: int | None
    number: int | None  # the version's number, as admins see it (v3)
    head_chars: int
    pdf_text_threshold: int
    use_file_name: bool
    use_path: bool
    model: str
    max_tokens: int
    reasoning_effort: str | None  # None: the model's own
    prompt: str
    type_instructions: dict[str, str]  # by type key
    tools: frozenset[str]  # the tools the model is offered
    review: bool  # the second opinion is there
    review_model: str
    review_max_tokens: int
    review_prompt: str
    review_required: str  # never | unsure | many | always
    review_many: int
    read_max_chars: int
    find_limit: int
    find_by_meaning: bool
    auto_confidence: float
    suggest_confidence: float
    max_turns: int
    max_cost: float
    attempts: int
    own: frozenset[str]  # the targets the version sets itself

    def agent(self) -> dict[str, Any]:
        """What kb-api applies of the version: the tools it runs, how it decides, the budget."""
        return {
            "version_id": self.version_id,
            "number": self.number,
            "tools": sorted(self.tools),
            "read_max_chars": self.read_max_chars,
            "find_limit": self.find_limit,
            "find_by_meaning": self.find_by_meaning,
            "review_required": self.review_required if self.review else "never",
            "review_many": self.review_many,
            "auto_confidence": self.auto_confidence,
            "suggest_confidence": self.suggest_confidence,
            "max_turns": self.max_turns,
            "max_cost": self.max_cost,
            "attempts": self.attempts,
        }


def base_sources(
    session_factory: Any, runtime: dict[str, Any] | None
) -> dict[str, Callable[[], Any]]:
    """Each target's inherited value, read only when asked for."""
    from pipeline.prompt_config import get_prompt_text
    from pipeline.runtime_config import extract_settings

    def setting(name: str) -> Callable[[], Any]:
        return lambda: getattr(extract_settings(runtime), name)

    def prompt(prompt_id: str) -> Callable[[], str]:
        return lambda: get_prompt_text(session_factory, prompt_id)

    def fixed(value: Any) -> Callable[[], Any]:
        return lambda: value

    return {
        "reading.head_chars": fixed(HEAD_CHARS),
        "reading.pdf_text_threshold": fixed(SCANT_CHARS),
        "reading.use_file_name": fixed(True),
        "reading.use_path": fixed(True),
        "runtime.extract_model": setting("model"),
        "runtime.extract_max_tokens": setting("max_tokens"),
        "reading.reasoning_effort": fixed(None),  # the model's own
        "prompt.reader_agent_system": prompt("reader_agent_system"),
        "reading.type_instructions": dict,
        "kb_api.read_max_chars": fixed(READ_MAX_CHARS),
        "kb_api.find_limit": fixed(FIND_LIMIT),
        "kb_api.find_by_meaning": fixed(True),
        "reading.review_model": fixed(None),  # the agent's
        "reading.review_max_tokens": fixed(None),  # the agent's
        "prompt.reader_second_opinion_system": prompt("reader_second_opinion_system"),
        "kb_api.review_required": fixed("unsure"),
        "kb_api.review_many": fixed(REVIEW_MANY),
        "kb_api.auto_confidence": fixed(AUTO_CONFIDENCE),
        "kb_api.suggest_confidence": fixed(SUGGEST_CONFIDENCE),
        "kb_api.max_turns": fixed(MAX_TURNS),
        "kb_api.max_cost": fixed(MAX_COST),
        "kb_api.attempts": fixed(ATTEMPTS),
    }


def resolve(
    compiled: CompiledReading | None, *, session_factory: Any, runtime: dict[str, Any] | None
) -> Reading:
    """The settings of a reading by *compiled* (None: a version that sets nothing)."""
    compiled = compiled or CompiledReading()
    base = base_sources(session_factory, runtime)

    def value(target: str) -> Any:
        if target in compiled.values:
            return compiled.values[target]
        return base[target]()

    model, max_tokens = (
        str(value("runtime.extract_model")),
        int(value("runtime.extract_max_tokens")),
    )
    effort = value("reading.reasoning_effort")
    return Reading(
        version_id=compiled.version_id,
        number=compiled.number,
        head_chars=int(value("reading.head_chars")),
        pdf_text_threshold=int(value("reading.pdf_text_threshold")),
        use_file_name=bool(value("reading.use_file_name")),
        use_path=bool(value("reading.use_path")),
        model=model,
        max_tokens=max_tokens,
        reasoning_effort=str(effort) if effort else None,
        prompt=str(value("prompt.reader_agent_system")),
        type_instructions={
            str(k): str(v).strip()
            for k, v in dict(value("reading.type_instructions") or {}).items()
            if str(v).strip()
        },
        tools=frozenset(name for t in compiled.on for name in TOOLS_OF.get(t, ())),
        review="tool.second_opinion" in compiled.on,
        review_model=str(value("reading.review_model") or model),
        review_max_tokens=int(value("reading.review_max_tokens") or max_tokens),
        review_prompt=str(value("prompt.reader_second_opinion_system")),
        review_required=str(value("kb_api.review_required")),
        review_many=int(value("kb_api.review_many")),
        read_max_chars=int(value("kb_api.read_max_chars")),
        find_limit=int(value("kb_api.find_limit")),
        find_by_meaning=bool(value("kb_api.find_by_meaning")),
        auto_confidence=float(value("kb_api.auto_confidence")),
        suggest_confidence=float(value("kb_api.suggest_confidence")),
        max_turns=int(value("kb_api.max_turns")),
        max_cost=float(value("kb_api.max_cost")),
        attempts=int(value("kb_api.attempts")),
        own=frozenset(compiled.values),
    )


def effective_values(
    compiled: CompiledReading | None, *, session_factory: Any, runtime: dict[str, Any] | None
) -> dict[str, Any]:
    """Every setting by its target, as a reading by *compiled* (None: a version that sets
    nothing) runs with it: the version's own, else the inherited one. None where the agent's
    model or limit is taken, or the model's own effort."""
    compiled = compiled or CompiledReading()
    base = base_sources(session_factory, runtime)
    return {t: compiled.values[t] if t in compiled.values else f() for t, f in base.items()}
