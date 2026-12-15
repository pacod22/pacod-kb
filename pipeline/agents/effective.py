"""What a reading runs with: the values its version sets, over AI Management's (``app_settings``)
and the environment's, over the code's own defaults.

A version that leaves a setting blank inherits it, so the adopted version (every setting blank)
reads exactly as advanced reading did before it was an agent. The rounds and the tries of a
round are kb-api's to apply when the version leaves them blank (``KB_EXTRACT_ROUNDS``): they stay
None here.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from pipeline.agents.compile import CompiledReading


@dataclass(frozen=True)
class Reading:
    version_id: int | None
    number: int | None  # the version's number, as admins see it (v3)
    max_chars: int
    pdf_text_threshold: int
    use_file_name: bool
    use_path: bool
    known_max_sent: int
    known_min_word_len: int
    model: str
    max_tokens: int
    prompt: str
    type_instructions: dict[str, str]  # by type key
    route: bool  # the types are picked first
    route_model: str
    route_max_tokens: int
    route_prompt: str
    route_head_chars: int
    review: bool
    review_model: str
    review_max_tokens: int
    review_prompt: str
    quotes: bool
    max_rounds: int | None  # None: kb-api's KB_EXTRACT_ROUNDS
    attempts: int | None  # None: kb-api's
    stop_when_unchanged: bool
    own: frozenset[str]  # the targets the version sets itself

    def agent(self) -> dict[str, Any]:
        """What kb-api keeps of the version for the reading's later rounds."""
        return {
            "version_id": self.version_id,
            "number": self.number,
            "max_rounds": self.max_rounds,
            "attempts": self.attempts,
            "stop_when_unchanged": self.stop_when_unchanged,
        }


def base_sources(
    session_factory: Any, runtime: dict[str, Any] | None
) -> dict[str, Callable[[], Any]]:
    """Each target's inherited value, read only when asked for."""
    from pipeline import extraction
    from pipeline.prompt_config import get_prompt_text
    from pipeline.runtime_config import extract_settings

    def setting(name: str) -> Callable[[], Any]:
        return lambda: getattr(extract_settings(runtime), name)

    def prompt(prompt_id: str) -> Callable[[], str]:
        return lambda: get_prompt_text(session_factory, prompt_id)

    return {
        "reading.max_chars": lambda: extraction.MAX_DOC_CHARS,
        "reading.pdf_text_threshold": lambda: extraction._SCANT_CHARS,
        "reading.use_file_name": lambda: True,
        "reading.use_path": lambda: True,
        "reading.known_max_sent": lambda: extraction.KNOWN_MAX,
        "reading.known_min_word_len": lambda: extraction.MIN_WORD_LEN,
        "reading.route_model": lambda: None,  # the draft's
        "reading.route_max_tokens": lambda: extraction.ROUTE_MAX_TOKENS,
        "prompt.extract_route_system": prompt("extract_route_system"),
        "reading.route_head_chars": lambda: extraction.ROUTE_HEAD_CHARS,
        "reading.type_instructions": dict,
        "runtime.extract_model": setting("model"),
        "runtime.extract_max_tokens": setting("max_tokens"),
        "prompt.extract_system": prompt("extract_system"),
        "prompt.extract_review_system": prompt("extract_review_system"),
        "reading.review_model": lambda: None,  # the draft's
        "reading.review_max_tokens": lambda: None,  # the draft's
        "kb_api.max_rounds": lambda: None,
        "kb_api.attempts": lambda: None,
        "reading.stop_when_unchanged": lambda: True,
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
    rounds, attempts = value("kb_api.max_rounds"), value("kb_api.attempts")
    return Reading(
        version_id=compiled.version_id,
        number=compiled.number,
        max_chars=int(value("reading.max_chars")),
        pdf_text_threshold=int(value("reading.pdf_text_threshold")),
        use_file_name=bool(value("reading.use_file_name")),
        use_path=bool(value("reading.use_path")),
        known_max_sent=int(value("reading.known_max_sent")),
        known_min_word_len=int(value("reading.known_min_word_len")),
        model=model,
        max_tokens=max_tokens,
        prompt=str(value("prompt.extract_system")),
        type_instructions={
            str(k): str(v).strip()
            for k, v in dict(value("reading.type_instructions") or {}).items()
            if str(v).strip()
        },
        route="route.types" in compiled.on,
        route_model=str(value("reading.route_model") or model),
        route_max_tokens=int(value("reading.route_max_tokens")),
        route_prompt=str(value("prompt.extract_route_system")),
        route_head_chars=int(value("reading.route_head_chars")),
        review="check.review" in compiled.on,
        review_model=str(value("reading.review_model") or model),
        review_max_tokens=int(value("reading.review_max_tokens") or max_tokens),
        review_prompt=str(value("prompt.extract_review_system")),
        quotes="check.quotes" in compiled.on,
        max_rounds=int(rounds) if rounds is not None else None,
        attempts=int(attempts) if attempts is not None else None,
        stop_when_unchanged=bool(value("reading.stop_when_unchanged")),
        own=frozenset(compiled.values),
    )


def effective_values(
    compiled: CompiledReading | None, *, session_factory: Any, runtime: dict[str, Any] | None
) -> dict[str, Any]:
    """Every setting by its target, as a reading by *compiled* (None: a version that sets
    nothing) runs with it: the version's own, else the inherited one. None where the draft's
    model or limit is taken, or kb-api decides."""
    compiled = compiled or CompiledReading()
    base = base_sources(session_factory, runtime)
    return {t: compiled.values[t] if t in compiled.values else f() for t, f in base.items()}
