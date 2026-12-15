"""Advanced reading: one round of finding the entries a stored document holds.

kb-api runs the rounds (kb_api/extracting.py). It sends the types its space has, the entries
already there, and from the second round on its last proposal with the problems found in it.
A round is two calls through the gateway: the proposal (drafted, or mended), then a second
opinion that checks it against the document. Then every value's quote is looked for in its
source. What is right in the end kb-api decides, by trying the proposal as its real write
would take it.

Values are text, as a person types them into a spreadsheet, so that kb-api reads them as it
reads an imported CSV file (kb_api/importing.py), links as the titles of the entries they lead
to included.

Only entries the document names go to the model: one the knowledge base has is sent when its
title, its email address or the longest word of its title is in the document, its file name or
its path. Whoever chose to have a file read sent that file, not the rest of the space.

What a round does is set by a version of the reading agent (pipeline/agents): its models,
prompts and limits, and whether the second opinion and the quotes are checked. A version that
sets nothing reads as this module's defaults, AI Management's settings and prompts say.
"""

from __future__ import annotations

import html
import json
import logging
import re
import unicodedata
from collections.abc import Mapping
from dataclasses import dataclass
from typing import TYPE_CHECKING, Annotated, Any, Literal, get_args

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
MAX_DOC_CHARS = 200_000  # of the document's Markdown, as the converter takes it
_SCANT_CHARS = 200  # with less text than this, a PDF goes to the model as it is too
KNOWN_MAX = 5000  # entries kb-api tells of, the latest changed first
MIN_WORD_LEN = 4  # the shortest longest word of a title that names its entry
ROUTE_MAX_TOKENS = 2000  # of the answer that picks the types
ROUTE_HEAD_CHARS = 6000  # of the document's beginning, that the types are picked from
_KEY = r"^[a-z][a-z0-9_]{0,39}$"
Source = Literal["document", "file_name", "path"]
IssueKind = Literal["wrong", "missing", "unsupported", "missing_entry", "extra_entry", "wrong_type"]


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


class KnownEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1, max_length=64)
    type: str = Field(pattern=_KEY)
    title: str = Field(min_length=1, max_length=200)
    email: str = Field(default="", max_length=254)


class ExtractRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project: str = Field(min_length=1, max_length=64)
    doc_id: str = Field(pattern=r"^[0-9a-f]{64}$")
    file_name: str = Field(min_length=1, max_length=200)
    path: str = Field(default="", max_length=500)
    round: int = Field(default=1, ge=1, le=10)
    types: list[TypeSpec] = Field(min_length=1, max_length=100)
    known: list[KnownEntry] = Field(default_factory=list, max_length=KNOWN_MAX)
    previous: dict[str, Any] | None = None
    problems: list[str] = Field(default_factory=list, max_length=500)
    # The reading's id (kb-api's extraction): its rounds are one run of the log, and the
    # gateway's trace (pipeline/tracing.py). None: the job's.
    run_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_.:-]{1,64}$")
    # The version of the reading agent its rounds run (pipeline/agents): kb-api sends the one
    # its first round was given. None: the published version.
    agent_version: int | None = Field(default=None, ge=1)
    # The keys of the types read for, as the reading's first round picked them (or all of
    # them, once the second opinion found something of a type left out). None: this round
    # picks them, if the version has that step on; else every type is read for.
    routed: list[Annotated[str, Field(pattern=_KEY)]] | None = Field(default=None, max_length=100)
    # A kb admin's test of the reading agent (the Agent editor): with no agent_version given,
    # the dev version runs, not the published one; its run in the log is a reading_test.
    test: bool = False


# ---- what the model answers ---------------------------------------------------------------


class Cell(BaseModel):
    field: str
    text: str
    source: Source = "document"
    quote: str = ""


class ProposedEntry(BaseModel):
    type: str
    title: str
    cells: list[Cell] = Field(default_factory=list)


class Proposal(BaseModel):
    summary: str = ""
    entries: list[ProposedEntry] = Field(default_factory=list)


class Issue(BaseModel):
    entry: str = ""
    field: str = ""
    kind: IssueKind = "wrong"
    detail: str = ""


class Review(BaseModel):
    verdict: Literal["complete", "needs_changes", "unknown"] = "unknown"
    issues: list[Issue] = Field(default_factory=list)


class Picked(BaseModel):
    key: str
    why: str = ""


class Picking(BaseModel):
    types: list[Picked] = Field(default_factory=list)


def _strict(name: str, schema: dict[str, Any]) -> dict[str, Any]:
    return {"type": "json_schema", "json_schema": {"name": name, "strict": True, "schema": schema}}


def _object(properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def proposal_format(
    req: ExtractRequest, sources: tuple[str, ...] = get_args(Source)
) -> dict[str, Any]:
    keys = sorted({f.key for t in req.types for f in t.fields})
    cell = _object(
        {
            "field": {"type": "string", "enum": keys} if keys else {"type": "string"},
            "text": {"type": "string"},
            "source": {"type": "string", "enum": list(sources)},
            "quote": {"type": "string"},
        }
    )
    entry = _object(
        {
            "type": {"type": "string", "enum": [t.key for t in req.types]},
            "title": {"type": "string"},
            "cells": {"type": "array", "items": cell},
        }
    )
    return _strict(
        "entries",
        _object({"summary": {"type": "string"}, "entries": {"type": "array", "items": entry}}),
    )


def route_format(keys: list[str]) -> dict[str, Any]:
    picked = _object({"key": {"type": "string", "enum": keys}, "why": {"type": "string"}})
    return _strict("types", _object({"types": {"type": "array", "items": picked}}))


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


def types_text(types: list[TypeSpec], instructions: Mapping[str, str] | None = None) -> str:
    """The types with their fields; with each the reading agent's *instructions* for it."""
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
    return "\n".join(out)


def catalogue(types: list[TypeSpec]) -> str:
    """The types in a line each, their fields named: for picking them."""
    out = []
    for t in types:
        line = f"- {t.key}: {t.name}" + (f" ({t.plural})" if t.plural else "")
        if t.about:
            line += f". {t.about}"
        if t.fields:
            line += ". Fields: " + ", ".join(f.label for f in t.fields)
        out.append(line)
    return "\n".join(out)


def _norm(text: str) -> str:
    """For finding a quote: entities and markup gone, one space, no case."""
    text = unicodedata.normalize("NFKC", html.unescape(text))
    text = re.sub(r"[*_`#>|\\]+", " ", text)
    return " ".join(text.casefold().split())


def relevant(
    known: list[KnownEntry], *texts: str, min_word_len: int = MIN_WORD_LEN
) -> list[KnownEntry]:
    """The known entries the texts name: by title, email address or the longest word of the
    title (a surname, mostly), if it has *min_word_len* letters or more."""
    hay = _norm(" ".join(texts))
    words = set(re.findall(r"\w+", hay))
    out = []
    for entry in known:
        title = _norm(entry.title)
        longest = max(re.findall(r"\w+", title), key=len, default="")
        if (
            (title and title in hay)
            or (entry.email and _norm(entry.email) in hay)
            or (len(longest) >= min_word_len and longest in words)
        ):
            out.append(entry)
    return out


def _known_text(known: list[KnownEntry]) -> str:
    if not known:
        return "(none that the document names)"
    return "\n".join(
        f"- [{k.type}] {k.title}" + (f" <{k.email}>" if k.email else "") for k in known
    )


def _context(
    req: ExtractRequest,
    known: list[KnownEntry],
    document: str,
    *,
    file_name: bool = True,
    path: bool = True,
    instructions: Mapping[str, str] | None = None,
) -> str:
    """What the model is told; the file name and the folder path unless the version reads
    neither."""
    from pipeline.content_security import wrap_untrusted

    return (
        f"{_head(req, file_name=file_name, path=path)}"
        f"Types of entries:\n{types_text(req.types, instructions)}\n\n"
        f"Entries the knowledge base has:\n{_known_text(known)}\n\n"
        f"The document:\n{wrap_untrusted(document, preamble='')}"
    )


def _head(req: ExtractRequest, *, file_name: bool, path: bool) -> str:
    head = f"File name: {req.file_name}\n" if file_name else ""
    head += f"Folder path: {req.path or '(none)'}\n" if path else ""
    return head + "\n" if head else ""


def _draft_text(req: ExtractRequest, context: str) -> str:
    if req.previous is None:
        return context + "\n\nRecord the entries this document holds."
    problems = "\n".join(f"- {p}" for p in req.problems) or "- (none named)"
    last = json.dumps(req.previous, ensure_ascii=False)
    return (
        f"{context}\n\nYour last answer:\n{last}\n\nProblems found in it:\n{problems}\n\n"
        "Answer again with the whole set of entries, each problem fixed and the rest kept."
    )


# ---- checking quotes ------------------------------------------------------------------------


def quote_problems(proposal: Proposal, sources: dict[str, str]) -> list[dict[str, str]]:
    """The values whose quote is not in the source they name."""
    normed = {name: _norm(text) for name, text in sources.items()}
    out = []
    for entry in proposal.entries:
        for cell in entry.cells:
            if not cell.text.strip():
                continue
            quote = _norm(cell.quote)
            if not quote:
                detail = "it has no quote from its source"
            elif quote not in normed.get(cell.source, ""):
                where = cell.source.replace("_", " ")
                detail = f"its quote “{cell.quote[:80]}” is not in the {where}"
            else:
                continue
            out.append({"entry": entry.title, "field": cell.field, "detail": detail})
    return out


# ---- a round --------------------------------------------------------------------------------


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
        """Ask *model* (the draft's when None); *log* is what the interaction log keeps of
        *user* (the text, with a file part named rather than copied)."""
        from pipeline.parsers.llm import _log_interaction

        model, max_tokens = model or self.model, max_tokens or self.max_tokens
        try:
            done = self.gateway.complete(
                model=model,
                system=system,
                user=user,
                max_tokens=max_tokens,
                attribution=self.attribution,
                stream=True,
                total_timeout=self.timeout,
                response_format=answer,
            )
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
            max_tokens=max_tokens, completion=done, purpose=self.purpose, doc_id=self.doc_id,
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
            "cost": sum(x for x in costs if x is not None) if any(costs) else None,
            "currency": next(
                (c.usage.currency for c in self.completions if c.usage.currency), None
            ),
        }


def parse_answer(text: str) -> Any:
    """The JSON object a model answered, with any code fence around it taken off."""
    body = text.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", body, re.DOTALL)
    return json.loads(fenced.group(1) if fenced else body)


def _proposal(completion: Completion) -> Proposal:
    try:
        return Proposal.model_validate(parse_answer(completion.text))
    except (ValueError, ValidationError) as exc:
        raise GatewayOutputError(
            "The model's answer is not the entries asked for",
            code="bad_answer",
            request_id=completion.request_id,
        ) from exc


class RoundFailedError(Exception):
    """A round that went wrong after the model had answered: what its calls used, which was
    spent all the same. *final*: asking again would only go wrong the same way."""

    def __init__(
        self, message: str, *, usage: dict[str, Any], model: str, final: bool = False
    ) -> None:
        super().__init__(message)
        self.usage, self.model, self.final = usage, model, final


def _with_title(store: DocumentStore, doc_id: str, file_name: str, body: str) -> str:
    """The text, headed by the document's title when the text itself lacks it: a Word file's
    title (its Title style) is kept apart from its text, yet it often names what it is about."""
    try:
        title = str(store.load_manifest(doc_id).get("title") or "").strip()
    except (KeyError, NotImplementedError):
        return body
    stem = file_name.rsplit(".", 1)[0]
    if not title or _norm(title) in (_norm(stem), "") or _norm(title) in _norm(body):
        return body
    return f"# {title}\n\n{body}"


def _route(calls: _Calls, reading: Reading, req: ExtractRequest, document: str) -> dict[str, Any]:
    """The types the document holds, as the model picks them from its beginning: ``types``
    (``key``, ``why``) and ``by``: ``model``, or ``all`` when the call failed or picked none,
    and every type is read for."""
    from pipeline import tracing
    from pipeline.content_security import wrap_untrusted

    keys = [t.key for t in req.types]
    user = (
        f"{_head(req, file_name=reading.use_file_name, path=reading.use_path)}"
        f"Types of entries:\n{catalogue(req.types)}\n\n"
        f"The beginning of the document:\n"
        f"{wrap_untrusted(document[: reading.route_head_chars], preamble='')}\n\n"
        "Which of these types does the document hold?"
    )
    with tracing.step("decision", "types", request={"offered": keys}) as note:
        picked: list[dict[str, str]] = []
        failed = ""
        try:
            answered = calls.ask(
                reading.route_prompt,
                user,
                route_format(keys),
                user,
                model=reading.route_model,
                max_tokens=reading.route_max_tokens,
            )
            for one in Picking.model_validate(parse_answer(answered.text)).types:
                if one.key in keys and one.key not in {p["key"] for p in picked}:
                    picked.append({"key": one.key, "why": one.why.strip()[:300]})
        except (GatewayError, ValueError, ValidationError) as exc:
            # Picking that fails reads for every type, as without the step.
            logger.warning("Picking the types of %s failed: %s", req.doc_id[:8], exc)
            failed = str(exc)[:300]
        if picked:
            out: dict[str, Any] = {"types": picked, "by": "model"}
        else:
            out = {
                "types": [{"key": k, "why": ""} for k in keys],
                "by": "all",
                "why": failed or "No type was picked.",
            }
        note.response = out
        note.status = "ok" if picked else "error" if failed else "problems"
    return out


def widens(review: Review, left_out: list[TypeSpec]) -> bool:
    """Whether the second opinion found something of a type that was not read for: an entry
    missing, or of the wrong type, that names one of *left_out* by its key or its name."""
    names = {_norm(n) for t in left_out for n in (t.key, t.name, t.plural) if n.strip()}
    for issue in review.issues:
        if issue.kind not in ("missing_entry", "wrong_type"):
            continue
        said = _norm(f"{issue.entry} {issue.detail}")
        if any(re.search(rf"\b{re.escape(n)}", said) for n in names):
            return True
    return False


def run_round(
    req: ExtractRequest,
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
    """One round: the proposal, the second opinion and the quotes not found. *reading*: the
    version of the reading agent's settings (None: one that sets nothing of its own)."""
    from pipeline import tracing
    from pipeline.agents.effective import resolve

    if reading is None:
        reading = resolve(None, session_factory=session_factory, runtime=runtime)
    file_name = req.file_name if reading.use_file_name else ""
    path = req.path if reading.use_path else ""
    body = _with_title(store, req.doc_id, req.file_name, store.load_body(req.doc_id))
    document = body[: reading.max_chars]
    known = relevant(req.known, document, file_name, path, min_word_len=reading.known_min_word_len)
    known = known[: reading.known_max_sent]
    run = tracing.current()
    if run is not None:
        # Its texts hold the document and the entries sent: erasing either blanks them.
        run.refs += [
            ("document", req.doc_id),
            *(tracing.external_ref(req.project, k.id) for k in known),
        ]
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
    # The types read for: those the first round picked, or every one.
    routed: dict[str, Any] | None = None
    types = req.types
    if req.routed is not None:
        types = [t for t in req.types if t.key in set(req.routed)] or req.types
    elif reading.route and len(req.types) > 1:
        routed = _route(calls, reading, req, document)
        chosen = {t["key"] for t in routed["types"]}
        types = [t for t in req.types if t.key in chosen]
    left_out = [t for t in req.types if t not in types]
    read_for = req.model_copy(update={"types": types})
    sources = {"document": body}
    if reading.use_file_name:
        sources["file_name"] = req.file_name
    if reading.use_path:
        sources["path"] = req.path
    answer = proposal_format(read_for, tuple(sources))
    context = _context(
        read_for,
        known,
        document,
        file_name=reading.use_file_name,
        path=reading.use_path,
        instructions=reading.type_instructions,
    )
    draft = _draft_text(req, context)
    user: str | list[dict[str, Any]] = draft
    log = draft
    scant = len(document.strip()) < reading.pdf_text_threshold
    if scant and req.file_name.lower().endswith(".pdf"):
        user = _with_pdf(store, req.doc_id, draft)
        if user is not draft:
            log = f"[the PDF file {req.file_name}, sent as it is]\n\n{draft}"
    try:
        try:
            answered = calls.ask(reading.prompt, user, answer, log)
        except GatewayError as exc:
            if user is draft or exc.code != "unsupported_feature":
                raise
            answered = calls.ask(reading.prompt, draft, answer, draft)
        proposal = _proposal(answered)
    except Exception as exc:
        if not calls.completions:
            raise
        message, final = str(exc), False
        if isinstance(exc, GatewayOutputError) and exc.code == "length":
            # The same file gets the same answer, cut off at the same place: no use asking again.
            final = True
            where = (
                "in the reading agent's Finding entries step"
                if "runtime.extract_max_tokens" in reading.own
                else "for advanced reading in AI Management"
            )
            message = (
                f"The model's answer was cut off at its limit of {reading.max_tokens} tokens:"
                f" the file holds more than one answer can take. An admin can raise the limit"
                f" {where}, or the file can be split."
            )
        raise RoundFailedError(
            message, usage=calls.usage(), model=calls.served(reading.model), final=final
        ) from exc

    review, review_error = Review(), ""
    # With types left out, finding nothing may mean the wrong ones were picked: checked too.
    if reading.review and (proposal.entries or left_out):
        check = (
            f"{context}\n\nThe entries taken from it:\n"
            f"{json.dumps(proposal.model_dump(), ensure_ascii=False)}"
        )
        if left_out:
            check += (
                f"\n\nTypes the knowledge base has that were not read for this time:\n"
                f"{catalogue(left_out)}\n"
                "If the document holds something of one of these, report it as a missing_entry "
                "issue that names its type."
            )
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
        except (GatewayError, ValueError, ValidationError) as exc:
            # A second opinion that fails leaves the proposal to kb-api's own checks.
            logger.warning("The review of %s failed: %s", req.doc_id[:8], exc)
            review_error = str(exc)[:300]
    elif not proposal.entries:
        review = Review(verdict="complete")
    widen = bool(left_out) and widens(review, left_out)

    unquoted: list[dict[str, str]] = []
    if reading.quotes:
        with tracing.step(
            "check",
            "quotes",
            request={"round": req.round, "values": sum(len(e.cells) for e in proposal.entries)},
        ) as note:
            unquoted = quote_problems(proposal, sources)
            note.response = {"not_found": unquoted}
            note.status = "ok" if not unquoted else "problems"
    return {
        "proposal": proposal.model_dump(),
        "review": review.model_dump(),
        "review_error": review_error,
        "quote_problems": unquoted,
        "model": calls.served(reading.model),
        "usage": calls.usage(),
        "truncated": len(body) > reading.max_chars,
        "known_sent": len(known),
        "agent": reading.agent(),
        "read_for": [t.key for t in types],
        # The first round's picking, which kb-api keeps for the others; and whether the next
        # round is to read for every type.
        "routed": routed,
        "widen": widen,
    }


def _with_pdf(store: DocumentStore, doc_id: str, text: str) -> str | list[dict[str, Any]]:
    """The PDF as it is, with the text: when its Markdown holds too little to go by."""
    try:
        data, name = store.load_source_blob(doc_id)
    except Exception:
        return text
    if len(data) > MAX_PDF_BYTES:
        return text
    return [pdf_part(data, name or "document.pdf"), text_part(text)]
