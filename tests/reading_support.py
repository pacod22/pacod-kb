"""A fake model for the reader's tests: its turns scripted, each a few tool calls or words."""

from __future__ import annotations

import itertools
import json
from typing import Any

from pipeline.gateway import Completion, ToolCall, Usage

MODEL = "anthropic/claude-sonnet-5-5"
_IDS = itertools.count(1)


def answer(given: Any, *, cost: float | None = 0.01) -> Completion:
    """An answer of a call with a format: the second opinion's, say."""
    return Completion(
        text=given if isinstance(given, str) else json.dumps(given),
        finish_reason="stop",
        model_served=MODEL,
        request_id="req_1",
        usage=Usage(100, 50, 0, cost=cost, currency="USD"),
    )


def call(name: str, **args: Any) -> tuple[str, dict[str, Any]]:
    """A tool the model calls; ``from_`` stands for ``from``."""
    return name, {k.rstrip("_"): v for k, v in args.items()}


def turn(
    *calls: tuple[str, dict[str, Any]], text: str = "", cost: float | None = 0.01, cached: int = 0
) -> Completion:
    """A turn of the reader: what it says, and the tools it calls."""
    asked = tuple(
        ToolCall(id=f"call_{name}_{next(_IDS)}", name=name, arguments=json.dumps(args))
        for name, args in calls
    )
    message: dict[str, Any] = {"role": "assistant", "content": text or None}
    if asked:
        message["tool_calls"] = [
            {"id": c.id, "type": "function", "function": {"name": c.name, "arguments": c.arguments}}
            for c in asked
        ]
    return Completion(
        text=text,
        finish_reason="tool_calls" if asked else "stop",
        model_served=MODEL,
        request_id="req_1",
        usage=Usage(1000, 100, cached, cost=cost, currency="USD"),
        tool_calls=asked,
        message=message,
    )


class FakeGateway:
    """Answers in turn, whether asked with a format (complete) or for a turn (converse)."""

    def __init__(self, *answers: Completion | Exception) -> None:
        self.answers = list(answers)
        self.calls: list[dict[str, Any]] = []

    def configured(self) -> bool:
        return True

    def _next(self, kwargs: dict[str, Any]) -> Completion:
        self.calls.append(kwargs)
        if not self.answers:
            raise AssertionError("the model was asked once more than the test expects")
        given = self.answers.pop(0)
        if isinstance(given, Exception):
            raise given
        return given

    def complete(self, **kwargs: Any) -> Completion:
        return self._next(kwargs)

    def converse(self, **kwargs: Any) -> Completion:
        return self._next({**kwargs, "turn": True})

    def turns(self) -> list[dict[str, Any]]:
        return [c for c in self.calls if c.get("turn")]

    def told(self, n: int) -> list[dict[str, Any]]:
        """What turn *n* (from 0) was told after the instructions and the opening."""
        messages: list[dict[str, Any]] = self.turns()[n]["messages"]
        return messages[2:]

    def answers_of(self, n: int) -> dict[str, Any]:
        """The answers of the tools the turn before *n* called, by tool call id."""
        told = self.told(n)
        last = max((i for i, m in enumerate(told) if m.get("role") == "assistant"), default=-1)
        return {
            m["tool_call_id"]: json.loads(m["content"])
            for m in told[last + 1 :]
            if m.get("role") == "tool"
        }


class FakeStore:
    def __init__(self, body: str, source: bytes = b"%PDF-1.7 ...", title: str = "") -> None:
        self.body, self.source, self.title = body, source, title

    def load_manifest(self, doc_id: str) -> dict[str, Any]:
        return {"title": self.title}

    def load_body(self, doc_id: str) -> str:
        return self.body

    def load_source_blob(self, doc_id: str) -> tuple[bytes, str]:
        return self.source, "scan.pdf"


class Config:
    llm_converter_timeout_secs = 60.0
