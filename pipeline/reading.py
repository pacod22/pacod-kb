"""Advanced reading: one turn of the reader, the agent that reads a document for entries.

kb-api runs the reading (kb_api/extracting.py): it keeps the conversation, runs the tools on
entries and on the document, and decides what is saved. A turn here is one call of the model
through the gateway with the conversation so far and the tools the reader's version offers;
before it, when the agent asked for a second opinion in its last turn, that one call too.

What the model is told first is put together here, the same way every turn so that the
gateway's provider can keep it cached: the instructions, then the file's name and folders, the
space's types with what links to each, and the beginning of the document (a PDF with almost no
text goes as it is). The rest of the conversation is kb-api's.

What a turn does is set by a version of the reader (pipeline/agents): its model and
instructions, the tools it offers, the second opinion's. A version that sets nothing reads as
AI Management's settings and prompts say.
"""

from __future__ import annotations

import dataclasses
import html
import json
import logging
import re
import unicodedata
from collections.abc import Mapping
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Literal, get_args

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from pipeline.gateway import (
    MAX_PDF_BYTES,
    Attribution,
    Completion,
    GatewayError,
    GatewayOutputError,
    pdf_part,
    text_part,
)

if TYPE_CHECKING:
    from pipeline.agents.effective import Reading
    from pipeline.config import Config
    from pipeline.document_store import DocumentStore
    from pipeline.gateway import Gateway

logger = logging.getLogger(__name__)

PURPOSE = "entry_extraction"  # the gateway's task and the interaction log's purpose
REVIEW_DOC_CHARS = 200_000  # of the document, that the second opinion reads
_TOOL_RESULT_MAX = 20_000  # characters of a second opinion's answer, as the agent is told it
_KEY = r"^[a-z][a-z0-9_]{0,39}$"
IssueKind = Literal[
    "wrong", "missing", "unsupported", "missing_entry", "extra_entry", "wrong_type", "missing_link"
]
SECOND_OPINION = "second_opinion"


# ---- what kb-api sends ----------------------------------------------------------------------


class FieldSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")

    key: str = Field(pattern=_KEY)
    label: str = Field(min_length=1, max_length=60)
    kind: str = Field(min_length=1, max_length=20)
    hint: str = Field(default="", max_length=300)
    choices: list[str] = Field(default_factory=list, max_length=200)
    to: list[str] = Field(default_factory=list, max_length=50)
    required: bool = False
    long: bool = False


class TypeSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")

    key: str = Field(pattern=_KEY)
    name: str = Field(min_length=1, max_length=60)
    plural: str = Field(default="", max_length=60)
    about: str = Field(default="", max_length=300)
    title_label: str = Field(default="Title", max_length=60)
    fields: list[FieldSpec] = Field(default_factory=list, max_length=60)


class ReviewAsk(BaseModel):
    """The agent asked for a second opinion: its call, what it wants looked at, and what it
    has staged (kb-api's working set, as the agent would see it)."""

    model_config = ConfigDict(extra="forbid")

    call_id: str = Field(min_length=1, max_length=200)
    focus: str = Field(default="", max_length=2000)
    staged: dict[str, Any] = Field(default_factory=dict)


class TurnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project: str = Field(min_length=1, max_length=64)
    doc_id: str = Field(pattern=r"^[0-9a-f]{64}$")
    file_name: str = Field(min_length=1, max_length=200)
    path: str = Field(default="", max_length=500)
    turn: int = Field(default=1, ge=1, le=1000)
    types: list[TypeSpec] = Field(min_length=1, max_length=100)
    # The tools kb-api runs, in the chat-completions shape: the turn offers those the version
    # has on.
    tools: list[dict[str, Any]] = Field(default_factory=list, max_length=40)
    # The conversation after what the model is told first: the assistant's messages as they
    # came, the tools' answers, kb-api's nudges.
    messages: list[dict[str, Any]] = Field(default_factory=list, max_length=4000)
    review: ReviewAsk | None = None
    # The reading's id (kb-api's extraction): its turns are one run of the log, and the
    # gateway's trace (pipeline/tracing.py). None: the job's.
    run_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_.:-]{1,64}$")
    # The version of the reader its turns run (pipeline/agents): kb-api sends the one its first
    # turn was given. None: the published version.
    agent_version: int | None = Field(default=None, ge=1)
    # A kb admin's test of the reader (the Agent editor): with no agent_version given, the dev
    # version runs, not the published one; its run in the log is a reading_test.
    test: bool = False


# ---- what the second opinion answers --------------------------------------------------------


class Issue(BaseModel):
    entry: str = ""
    field: str = ""
    kind: IssueKind = "wrong"
    detail: str = ""


class Review(BaseModel):
    verdict: Literal["complete", "needs_changes", "unknown"] = "unknown"
    issues: list[Issue] = Field(default_factory=list)


def _strict(name: str, schema: dict[str, Any]) -> dict[str, Any]:
    return {"type": "json_schema", "json_schema": {"name": name, "strict": True, "schema": schema}}


def _object(properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def review_format() -> dict[str, Any]:
    issue = _object(
        {
            "entry": {"type": "string"},
            "field": {"type": "string"},
            "kind": {"type": "string", "enum": list(get_args(IssueKind))},
            "detail": {"type": "string"},
        }
    )
    return _strict(
        "review",
        _object(
            {
                "verdict": {"type": "string", "enum": ["complete", "needs_changes"]},
                "issues": {"type": "array", "items": issue},
            }
        ),
    )


def second_opinion_tool() -> dict[str, Any]:
    """The tool the pipeline runs itself: another call checks what was staged."""
    return {
        "type": "function",
        "function": {
            "name": SECOND_OPINION,
            "description": (
                "Have another model check what you staged against the document: wrong or "
                "missing values, entries left out or of the wrong type, relations no link "
                "records. Ask when you are unsure or much is at stake."
            ),
            "parameters": _object(
                {"focus": {"type": "string", "description": "What to look at most; may be blank."}}
            ),
            "strict": True,
        },
    }


# ---- what is said to the model --------------------------------------------------------------


def _field_line(f: FieldSpec) -> str:
    kind = f.kind
    if f.kind == "choice":
        kind = "one of: " + " | ".join(f.choices)
    elif f.kind == "link":
        kind = "link to " + (", ".join(f.to) if f.to else "any type")
    elif f.kind == "text" and f.long:
        kind = "long text"
    line = f"  - {f.key} ({f.label}): {kind}"
    if f.required:
        line += "; needed"
    if f.hint:
        line += f". {f.hint}"
    return line


def linked_from(types: list[TypeSpec]) -> dict[str, list[str]]:
    """type key -> the link fields of the types that lead to it, as ``tenders.contacts``. A
    field that may lead to any type is not listed: its own line says so."""
    out: dict[str, list[str]] = {t.key: [] for t in types}
    for t in types:
        for f in t.fields:
            if f.kind != "link":
                continue
            for target in f.to:
                if target in out:
                    out[target].append(f"{t.key}.{f.key} ({t.name} › {f.label})")
    return out


def types_text(types: list[TypeSpec], instructions: Mapping[str, str] | None = None) -> str:
    """The types with their fields and what links to them; with each the reader's
    *instructions* for it."""
    leads = linked_from(types)
    out = []
    for t in types:
        head = f"- {t.key}: {t.name}" + (f" ({t.plural})" if t.plural else "")
        head += f"; the title is the {t.title_label}"
        if t.about:
            head += f". {t.about}"
        out.append(head)
        if instructions and instructions.get(t.key):
            out.append(f"  How to read it: {instructions[t.key]}")
        out.extend(_field_line(f) for f in t.fields)
        if leads.get(t.key):
            out.append("  Linked from: " + "; ".join(leads[t.key]))
    return "\n".join(out)


def norm(text: str) -> str:
    """For comparing texts: entities and markup gone, one space, no case."""
    text = unicodedata.normalize("NFKC", html.unescape(text))
    text = re.sub(r"[*_`#>|\\]+", " ", text)
    return " ".join(text.casefold().split())


def _head(req: TurnRequest, *, file_name: bool, path: bool) -> str:
    head = f"File name: {req.file_name}\n" if file_name else ""
    head += f"Folder path: {req.path or '(none)'}\n" if path else ""
    return head + "\n" if head else ""


def opening(req: TurnRequest, reading: Reading, body: str) -> str:
    """What the model is told first, as text: the same every turn of a reading."""
    from pipeline.content_security import wrap_untrusted

    given = body[: reading.head_chars]
    if len(body) > len(given):
        part = (
            f"The document, its first {len(given):,} of {len(body):,} characters "
            "(read_document reads on from any position):"
        )
    else:
        part = f"The document, all {len(body):,} characters of it:"
    return (
        f"{_head(req, file_name=reading.use_file_name, path=reading.use_path)}"
        f"Types of entries:\n{types_text(req.types, reading.type_instructions)}\n\n"
        f"{part}\n{wrap_untrusted(given, preamble='')}\n\n"
        "Read it for entries, as your instructions say."
    )


# ---- calls ----------------------------------------------------------------------------------


@dataclass
class _Calls:
    gateway: Gateway
    model: str
    max_tokens: int
    timeout: float
    attribution: Attribution
    session_factory: Any | None
    completions: list[Completion]
    doc_id: str | None = None
    purpose: str = PURPOSE  # as the interaction log and the usage ledger name the calls

    def ask(
        self,
        system: str,
        user: str | list[dict[str, Any]],
        answer: dict[str, Any],
        log: str,
        *,
        model: str | None = None,
        max_tokens: int | None = None,
    ) -> Completion:
        """Ask *model* (the agent's when None) for an answer in the shape *answer*; *log* is
        what the interaction log keeps of *user* (the text, with a file part named rather than
        copied)."""
        model, max_tokens = model or self.model, max_tokens or self.max_tokens
        return self._logged(
            model, max_tokens, system, log,
            lambda: self.gateway.complete(
                model=model, system=system, user=user, max_tokens=max_tokens,
                attribution=self.attribution, stream=True, total_timeout=self.timeout,
                response_format=answer,
            ),
        )  # fmt: skip

    def converse(
        self,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        log: str,
        *,
        logged_system: str | None = None,
        reasoning_effort: str | None = None,
    ) -> Completion:
        """One turn of the agent: *messages* after the system prompt. *logged_system*: what
        the interaction log keeps of the system prompt (a later turn's names the first's)."""
        return self._logged(
            self.model, self.max_tokens, logged_system or system, log,
            lambda: self.gateway.converse(
                model=self.model, messages=[{"role": "system", "content": system}, *messages],
                tools=tools, max_tokens=self.max_tokens, attribution=self.attribution,
                reasoning_effort=reasoning_effort, stream=True, total_timeout=self.timeout,
            ),
        )  # fmt: skip

    def _logged(self, model: str, max_tokens: int, system: str, log: str, call: Any) -> Completion:
        from pipeline.parsers.llm import _log_interaction

        try:
            done: Completion = call()
        except Exception as exc:
            # An answer that came but cannot be used (cut off, declined) was paid for.
            spent = exc.completion if isinstance(exc, GatewayOutputError) else None
            _log_interaction(
                self.session_factory, model, self.attribution, status="error",
                system_prompt=system, request_user=log, temperature=None,
                max_tokens=max_tokens, error=exc, completion=spent, purpose=self.purpose,
                doc_id=self.doc_id,
            )  # fmt: skip
            if spent is not None:
                self.completions.append(spent)
                self._count(spent, model)
            raise
        _log_interaction(
            self.session_factory, model, self.attribution, status="ok",
            system_prompt=system, request_user=log, temperature=None,
            max_tokens=max_tokens, completion=_as_logged(done), purpose=self.purpose,
            doc_id=self.doc_id,
        )  # fmt: skip
        self.completions.append(done)
        self._count(done, model)
        return done

    def _count(self, done: Completion, model: str) -> None:
        """The call in the usage ledger, which AI Management's figures and chart read."""
        from pipeline.llm_management import record_usage_event

        record_usage_event(
            session_factory=self.session_factory,
            user_id=self.attribution.user_id,
            session_id=None,
            turn_id=self.attribution.trace,
            model=done.model_served or model,
            purpose=self.purpose,
            input_tokens=done.usage.input_tokens,
            output_tokens=done.usage.output_tokens,
            cached_tokens=done.usage.cached_tokens,
            cost_usd=done.usage.cost,
            currency=done.usage.currency,
            request_id=done.request_id,
        )

    def served(self, asked: str) -> str:
        """The model that answered, as the gateway names it."""
        return next((c.model_served for c in self.completions if c.model_served), None) or asked

    def usage(self) -> dict[str, Any]:
        costs = [c.usage.cost for c in self.completions]
        return {
            "input_tokens": sum(c.usage.input_tokens for c in self.completions),
            "output_tokens": sum(c.usage.output_tokens for c in self.completions),
            "cached_tokens": sum(c.usage.cached_tokens for c in self.completions),
            "cost": sum(x for x in costs if x is not None) if any(costs) else None,
            "currency": next(
                (c.usage.currency for c in self.completions if c.usage.currency), None
            ),
        }


def _as_logged(done: Completion) -> Completion:
    """A turn as the interaction log shows it: its text, then the tools it asked for."""
    if not done.tool_calls:
        return done
    calls = [{"tool": c.name, "arguments": _arguments(c.arguments)} for c in done.tool_calls]
    shown = (done.text + "\n\n" if done.text else "") + json.dumps(calls, ensure_ascii=False)
    return dataclasses.replace(done, text=shown)


def _arguments(text: str) -> Any:
    try:
        return json.loads(text)
    except ValueError:
        return text


def parse_answer(text: str) -> Any:
    """The JSON object a model answered, with any code fence around it taken off."""
    body = text.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", body, re.DOTALL)
    return json.loads(fenced.group(1) if fenced else body)


class TurnFailedError(Exception):
    """A turn that went wrong after the model had answered: what its calls used, which was
    spent all the same. *final*: asking again would only go wrong the same way."""

    def __init__(
        self, message: str, *, usage: dict[str, Any], model: str, final: bool = False
    ) -> None:
        super().__init__(message)
        self.usage, self.model, self.final = usage, model, final


def with_title(store: DocumentStore, doc_id: str, file_name: str, body: str) -> str:
    """The text, headed by the document's title when the text itself lacks it: a Word file's
    title (its Title style) is kept apart from its text, yet it often names what it is about."""
    try:
        title = str(store.load_manifest(doc_id).get("title") or "").strip()
    except (KeyError, NotImplementedError):
        return body
    stem = file_name.rsplit(".", 1)[0]
    if not title or norm(title) in (norm(stem), "") or norm(title) in norm(body):
        return body
    return f"# {title}\n\n{body}"


def _with_pdf(store: DocumentStore, doc_id: str, text: str) -> str | list[dict[str, Any]]:
    """The PDF as it is, with the text: when its Markdown holds too little to go by."""
    try:
        data, name = store.load_source_blob(doc_id)
    except Exception:
        return text
    if len(data) > MAX_PDF_BYTES:
        return text
    return [pdf_part(data, name or "document.pdf"), text_part(text)]


# ---- a turn ---------------------------------------------------------------------------------


def _second_opinion(
    calls: _Calls, reading: Reading, req: TurnRequest, body: str, ask: ReviewAsk
) -> tuple[dict[str, Any], dict[str, Any]]:
    """The tool's answer to the agent, and what it found (for the log's step)."""
    from pipeline import tracing
    from pipeline.content_security import wrap_untrusted

    check = (
        f"{_head(req, file_name=reading.use_file_name, path=reading.use_path)}"
        f"Types of entries:\n{types_text(req.types, reading.type_instructions)}\n\n"
        f"The document:\n{wrap_untrusted(body[:REVIEW_DOC_CHARS], preamble='')}\n\n"
        f"What was staged from it:\n{json.dumps(ask.staged, ensure_ascii=False)}"
    )
    if ask.focus.strip():
        check += f"\n\nLook most at: {ask.focus.strip()}"
    with tracing.step("check", "second opinion", request={"focus": ask.focus}) as note:
        try:
            judged = calls.ask(
                reading.review_prompt,
                check,
                review_format(),
                check,
                model=reading.review_model,
                max_tokens=reading.review_max_tokens,
            )
            review = Review.model_validate(parse_answer(judged.text))
            told: dict[str, Any] = review.model_dump()
            note.status = "ok" if not review.issues else "problems"
        except (GatewayError, ValueError, ValidationError) as exc:
            # A second opinion that fails is no reason to stop: the agent is told so.
            logger.warning("The second opinion on %s failed: %s", req.doc_id[:8], exc)
            told = {"error": f"The second opinion could not be had: {str(exc)[:300]}"}
            note.status = "error"
        note.response = told
    content = json.dumps(told, ensure_ascii=False)[:_TOOL_RESULT_MAX]
    return {"role": "tool", "tool_call_id": ask.call_id, "content": content}, told


def _offered(req: TurnRequest, reading: Reading) -> list[dict[str, Any]]:
    """The tools of the turn: kb-api's that the version has on, and the second opinion."""
    out = []
    for tool in req.tools:
        name = (tool.get("function") or {}).get("name") if isinstance(tool, dict) else None
        if name in reading.tools and name != SECOND_OPINION:
            out.append(tool)
    if reading.review:
        out.append(second_opinion_tool())
    return out


def _since_last_answer(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The messages after the assistant's last one: what this turn tells the model anew."""
    for i in range(len(messages) - 1, -1, -1):
        if messages[i].get("role") == "assistant":
            return messages[i + 1 :]
    return messages


def _with_ids(message: dict[str, Any], turn: int) -> dict[str, Any]:
    """Every tool call with an id, which its answer names (a provider may give none)."""
    calls = message.get("tool_calls")
    if not isinstance(calls, list):
        return message
    out = []
    for i, call in enumerate(calls):
        if isinstance(call, dict) and not call.get("id"):
            call = {**call, "id": f"call_{turn}_{i}"}
        out.append(call)
    return {**message, "tool_calls": out}


def run_turn(
    req: TurnRequest,
    *,
    store: DocumentStore,
    config: Config,
    gateway: Gateway,
    session_factory: Any | None,
    runtime: dict[str, Any] | None,
    trace: str,
    actor: str | None,
    reading: Reading | None = None,
) -> dict[str, Any]:
    """One turn: the second opinion when it was asked for, then the agent's call. *reading*:
    the version of the reader's settings (None: one that sets nothing of its own)."""
    from pipeline import tracing
    from pipeline.agents.effective import resolve

    if reading is None:
        reading = resolve(None, session_factory=session_factory, runtime=runtime)
    body = with_title(store, req.doc_id, req.file_name, store.load_body(req.doc_id))
    run = tracing.current()
    if run is not None:
        # Its texts hold the document: erasing it blanks them.
        run.refs += [("document", req.doc_id)]
    calls = _Calls(
        gateway=gateway,
        model=reading.model,
        max_tokens=reading.max_tokens,
        timeout=config.llm_converter_timeout_secs,
        attribution=Attribution(task=PURPOSE, user_id=actor, trace=trace, end_user=req.project),
        session_factory=session_factory,
        completions=[],
        doc_id=req.doc_id,
    )
    added: list[dict[str, Any]] = []
    review: dict[str, Any] | None = None
    if req.review is not None:
        answer, review = _second_opinion(calls, reading, req, body, req.review)
        added.append(answer)

    first = opening(req, reading, body)
    told: str | list[dict[str, Any]] = first
    scant = len(body.strip()) < reading.pdf_text_threshold
    if scant and req.file_name.lower().endswith(".pdf"):
        told = _with_pdf(store, req.doc_id, first)
    conversation = [*req.messages, *added]
    if req.turn == 1 and not req.messages:
        logged_system = None
        log = (
            first if told is first else f"[the PDF file {req.file_name}, sent as it is]\n\n{first}"
        )
    else:
        logged_system = (
            f"(the reader's instructions, as in its first turn; this is turn {req.turn})"
        )
        log = json.dumps(_since_last_answer(conversation), ensure_ascii=False)
    tools = _offered(req, reading)

    def _turn(user: str | list[dict[str, Any]]) -> Completion:
        return calls.converse(
            reading.prompt,
            [{"role": "user", "content": user}, *conversation],
            tools,
            log,
            logged_system=logged_system,
            reasoning_effort=reading.reasoning_effort,
        )

    try:
        try:
            done = _turn(told)
        except GatewayError as exc:
            if told is first or exc.code != "unsupported_feature":
                raise
            told = first
            done = _turn(first)
    except Exception as exc:
        if not calls.completions:
            raise
        message, final = str(exc), False
        if isinstance(exc, GatewayOutputError) and exc.code == "length":
            # The same conversation gets the same answer, cut off at the same place.
            final = True
            where = (
                "in the agent's settings (Agent editor)"
                if "runtime.extract_max_tokens" in reading.own
                else "for advanced reading in AI Management"
            )
            message = (
                f"The model's turn was cut off at its limit of {reading.max_tokens} tokens. "
                f"An admin can raise the limit {where}."
            )
        raise TurnFailedError(
            message, usage=calls.usage(), model=calls.served(reading.model), final=final
        ) from exc
    assistant = _with_ids(done.message or {"role": "assistant", "content": done.text}, req.turn)
    asked = [
        {"id": str(call.get("id") or ""), "name": str((call.get("function") or {}).get("name")),
         "arguments": str((call.get("function") or {}).get("arguments") or "")}
        for call in assistant.get("tool_calls") or []
        if isinstance(call, dict) and isinstance(call.get("function"), dict)
    ]  # fmt: skip
    return {
        "added": [*added, assistant],
        "tool_calls": asked,
        "text": done.text,
        "finish_reason": done.finish_reason,
        "review": review,
        "model": calls.served(reading.model),
        "usage": calls.usage(),
        "agent": reading.agent(),
        # The text the reader's positions and quotes are in, by its length: kb-api reads the
        # same. With the PDF sent as it is, the model may quote what the text lacks.
        "doc_chars": len(body),
        "as_pdf": told is not first,
    }
