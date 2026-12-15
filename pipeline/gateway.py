"""pacod-gw: the one way pacod-kb calls a language model.

Every LLM call — document conversion, the content-security second opinion, advanced
reading, the AI Management connection test — goes through :class:`Gateway`, which speaks the
OpenAI chat-completions shape to pacod-gw: ``POST {url}/v1/chat/completions`` with a ``pgw_``
key. The address and key are the deployment's (``PACOD_GW_URL``, ``PACOD_GW_API_KEY``) unless
an admin set another gateway in AI Management (:mod:`pipeline.gateway_config`). The gateway
picks the provider from the model name (``anthropic/claude-opus-5-5``, or a template
``@name``), translates a PDF file part for the models that read documents, fails over, and
prices each call; kb keeps the cost and the gateway's request id with its usage rows.

The reading agent talks with the model in turns (:meth:`Gateway.converse`): the messages so
far and its tools go along, and the model answers with the tools it wants run, which kb runs
itself; the gateway only passes them on.

``GET /v1/models`` lists what the key may call: its models, then the workspace's
templates (``@name``, each naming the model it uses). A call on a template sends
``@name`` as is; :meth:`Gateway.uses` names the model behind it, for labels and the
Broker page's reputation lookup (``broker_resource_id``, models only).

Rules (shared with pacod-cms's AiGateway):

* attribution headers carry opaque ids only: ``x-gw-task`` (the feature),
  ``x-gw-trace`` (the job or document), ``x-gw-end-user`` (the project),
  ``x-gw-user-id`` (the person's ``usr_`` id);
* ``x-gw-agent-id`` (``PACOD_GW_AGENT_ID``, blank by default) goes on every call, the model
  list included, when set: it must be the agent the key is bound to, since the gateway refuses
  a key's call that names another agent (403); a key bound to one agent needs none;
* one retry, and only for a 429, after its ``Retry-After`` (at most 30 s) — never for
  a 402 (the budget is spent) or a 504 (the model may still be generating, and billing);
  the gateway already retries and fails over;
* an answer cut short (``length``), declined (``content_filter`` or a refusal) or empty
  is a failure: :class:`GatewayOutputError`;
* an error names the status, the gateway's error code and request id — never the body.
"""

from __future__ import annotations

import base64
import dataclasses
import json
import logging
import re
import threading
import time
import urllib.parse
from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

import httpx

from pipeline import gateway_config

if TYPE_CHECKING:
    from pipeline.config import Config

logger = logging.getLogger(__name__)

# Raw PDF bytes sent inline; base64 makes 20 MiB about 26.7 MiB, under the gateway's
# default 32 MiB body limit (PGW_MAX_BODY_BYTES). Larger PDFs go as extracted text.
MAX_PDF_BYTES = 20 * 1024 * 1024
MAX_RETRY_AFTER_SECS = 30.0
_MODELS_TTL_SECS = 60.0

# What may be sent in an attribution header or quoted from a gateway answer.
_TOKEN = re.compile(r"[A-Za-z0-9_.:-]{1,200}")
_TASK_MAX = 64

_REASONS: dict[int, str] = {
    400: "The model cannot take this input",
    401: "The AI gateway refused the key",
    402: "The AI budget is used up",
    # The key is good, the call is not: a model the key may not use, or a gateway rule.
    403: "The AI gateway refused the call",
    404: "The AI gateway does not know this model",
    413: "The request is too large for the AI gateway",
    429: "The AI gateway is busy; try again later",
    503: "The AI gateway is unavailable; try again later",
    504: "The model did not answer in time",
}


def _token(value: str | None) -> str | None:
    if value and _TOKEN.fullmatch(value):
        return value
    return None


@dataclass(frozen=True)
class Attribution:
    """Who and what a call is for, as the gateway records it."""

    task: str
    user_id: str | None = None
    trace: str | None = None
    end_user: str | None = None

    def headers(self) -> dict[str, str]:
        out: dict[str, str] = {}
        if len(self.task) <= _TASK_MAX and _token(self.task):
            out["x-gw-task"] = self.task
        for name, value in (
            ("x-gw-trace", self.trace),
            ("x-gw-end-user", self.end_user),
            ("x-gw-user-id", self.user_id),
        ):
            if _token(value):
                out[name] = str(value)
        return out


@dataclass(frozen=True)
class Usage:
    input_tokens: int = 0
    output_tokens: int = 0
    cached_tokens: int = 0
    cost: float | None = None  # None: the gateway did not price the call
    currency: str | None = None


@dataclass(frozen=True)
class ToolCall:
    """A tool the model asked for: its call's id, the tool's name, the arguments as the JSON
    text the model wrote (read by whoever runs the tool)."""

    id: str
    name: str
    arguments: str


@dataclass(frozen=True)
class Completion:
    text: str
    finish_reason: str
    model_served: str | None
    request_id: str | None
    usage: Usage
    dropped_params: tuple[str, ...] = ()
    duration_ms: int = 0
    # Of a conversation (:meth:`Gateway.converse`): the tools asked for, and the assistant's
    # message as it came, to be sent back unchanged with the next turn (a thinking model needs
    # its thinking blocks back).
    tool_calls: tuple[ToolCall, ...] = ()
    message: dict[str, Any] | None = None


@dataclass(frozen=True)
class GatewayModel:
    """One entry of ``GET /v1/models``: a model, or a template (``@name``)."""

    id: str
    kind: str  # "model" or "template"
    model: str | None = None  # a template's model (the first of its pool); None for a model
    owned_by: str | None = None
    broker_resource_id: str | None = None  # models only: the broker resource it is linked to
    state: str | None = None  # models only: active, deprecated or disabled


def _model_row(entry: dict[str, Any]) -> GatewayModel:
    mid = str(entry["id"])
    raw = entry.get("gateway")
    gw: dict[str, Any] = raw if isinstance(raw, dict) else {}
    kind = str(gw.get("kind") or ("template" if mid.startswith("@") else "model"))
    if kind not in ("model", "template"):
        kind = "template" if mid.startswith("@") else "model"

    def text(value: Any) -> str | None:
        return str(value) if isinstance(value, str) and value else None

    return GatewayModel(
        id=mid,
        kind=kind,
        model=text(gw.get("model")) if kind == "template" else None,
        owned_by=text(entry.get("owned_by")),
        broker_resource_id=text(gw.get("broker_resource_id")) if kind == "model" else None,
        state=text(gw.get("state")) if kind == "model" else None,
    )


class GatewayError(Exception):
    """A call that produced nothing usable; the message is safe for logs and the UI."""

    def __init__(
        self, message: str, *, status: int = 0, code: str = "", request_id: str | None = None
    ) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.request_id = request_id


class GatewayNotConfiguredError(GatewayError):
    """No gateway address or key: AI features are off."""


class GatewayOutputError(GatewayError):
    """The model answered, but the answer is unusable: cut off, declined, empty, or cut.
    *completion*: that answer, when there was one: its usage was paid for all the same."""

    def __init__(
        self,
        message: str,
        *,
        status: int = 0,
        code: str = "",
        request_id: str | None = None,
        completion: Completion | None = None,
    ) -> None:
        super().__init__(message, status=status, code=code, request_id=request_id)
        self.completion = completion


class _BusyError(Exception):
    def __init__(self, error: GatewayError, retry_after: float) -> None:
        self.error = error
        self.retry_after = retry_after


def text_part(text: str) -> dict[str, Any]:
    return {"type": "text", "text": text}


def pdf_part(data: bytes, filename: str = "document.pdf") -> dict[str, Any]:
    """A PDF as an OpenAI ``file`` part; the gateway translates it per provider."""
    if len(data) > MAX_PDF_BYTES:
        raise ValueError(f"PDF is {len(data)} bytes, over the {MAX_PDF_BYTES}-byte inline limit")
    encoded = base64.standard_b64encode(data).decode("ascii")
    return {
        "type": "file",
        "file": {"filename": filename, "file_data": f"data:application/pdf;base64,{encoded}"},
    }


def _usage_from(raw: Any, header_cost: str | None = None) -> Usage:
    if not isinstance(raw, dict):
        raw = {}
    details = raw.get("prompt_tokens_details")
    cached = details.get("cached_tokens", 0) if isinstance(details, dict) else 0
    cost: float | None = None
    currency: str | None = None
    priced = raw.get("cost")
    amount = priced.get("amount") if isinstance(priced, dict) else priced
    if isinstance(amount, int | float) and not isinstance(amount, bool):
        cost = float(amount)
        cur = priced.get("currency") if isinstance(priced, dict) else None
        currency = str(cur) if cur else "USD"
    elif header_cost:
        try:
            cost, currency = float(header_cost.split()[0]), "USD"
        except (ValueError, IndexError):
            pass
    return Usage(
        input_tokens=int(raw.get("prompt_tokens") or 0),
        output_tokens=int(raw.get("completion_tokens") or 0),
        cached_tokens=int(cached or 0),
        cost=cost,
        currency=currency,
    )


def _status_error(status: int, headers: httpx.Headers, body: bytes) -> GatewayError:
    """A refusal in words, with what helps find it in the gateway's log — never the body."""
    reason = _REASONS.get(status, f"The AI gateway answered {status}")
    code = ""
    try:
        err = json.loads(body).get("error")
        if isinstance(err, dict):
            code = str(err.get("code") or err.get("type") or "")
    except (ValueError, AttributeError):
        pass  # not JSON: the header below, or the status alone
    code = _token(code) or _token(headers.get("x-gw-error-type")) or ""
    request_id = _token(headers.get("x-gw-request-id"))
    details = [d for d in (code, f"request {request_id}" if request_id else "") if d]
    message = f"{reason} ({', '.join(details)})" if details else reason
    return GatewayError(message, status=status, code=code, request_id=request_id)


def _retry_after(headers: httpx.Headers) -> float:
    try:
        return min(float(headers.get("retry-after", "2").strip()), MAX_RETRY_AFTER_SECS)
    except ValueError:
        return 2.0


class Gateway:
    """pacod-gw's chat completions for kb (thread-safe; one per process)."""

    def __init__(
        self,
        url: str,
        api_key: str,
        *,
        connect_timeout: float = 10.0,
        idle_timeout: float = 120.0,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], float] = time.monotonic,
        agent_id: str = "",
    ) -> None:
        self.url = (url or "").strip().rstrip("/")
        self._key = (api_key or "").strip()
        agent = (agent_id or "").strip()
        self._agent_id = _token(agent)
        if agent and self._agent_id is None:
            # Not sent, as a bad attribution value is not: the gateway could not read it as meant.
            logger.warning(
                "PACOD_GW_AGENT_ID is not an agent id ([A-Za-z0-9_.:-], 1-200): none is sent"
            )
        self._connect_timeout = connect_timeout
        self._idle_timeout = idle_timeout
        self._sleep = sleep
        self._clock = clock
        self._client = httpx.Client(transport=transport, follow_redirects=False)
        self._models: tuple[float, list[GatewayModel]] | None = None

    @classmethod
    def from_config(cls, config: Config) -> Gateway:
        return cls(
            config.gateway_url,
            config.gateway_api_key,
            idle_timeout=config.gateway_idle_timeout_secs,
            agent_id=config.gateway_agent_id,
        )

    def configured(self) -> bool:
        """Whether there is a gateway to call: an address and a key."""
        return bool(self.url and self._key)

    @property
    def origin(self) -> str:
        """``scheme://host:port`` of the gateway, for display (no path, no credentials)."""
        if not self.url:
            return ""
        parts = urllib.parse.urlsplit(self.url)
        host = parts.hostname or ""
        return f"{parts.scheme}://{host}{f':{parts.port}' if parts.port else ''}"

    def close(self) -> None:
        self._client.close()

    def _identity(self) -> dict[str, str]:
        """The key, and the agent it speaks for when one is set: on every call."""
        headers = {"authorization": f"Bearer {self._key}"}
        if self._agent_id:
            headers["x-gw-agent-id"] = self._agent_id
        return headers

    # ---- calls ------------------------------------------------------------------

    def complete(
        self,
        *,
        model: str,
        system: str,
        user: str | list[dict[str, Any]],
        max_tokens: int,
        attribution: Attribution,
        temperature: float | None = None,
        stream: bool = False,
        total_timeout: float = 600.0,
        response_format: dict[str, Any] | None = None,
    ) -> Completion:
        """One completion; raises :class:`GatewayError` when nothing usable came back."""
        if not self.configured():
            raise GatewayNotConfiguredError(
                "AI is not set up: no gateway address and key (AI Management, or PACOD_GW_URL "
                "and PACOD_GW_API_KEY)",
                code="not_configured",
            )
        body: dict[str, Any] = {
            "model": model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "max_tokens": max_tokens,
        }
        if temperature is not None:
            body["temperature"] = temperature
        if response_format is not None:
            body["response_format"] = response_format
        return self._send(body, attribution, stream=stream, total_timeout=total_timeout)

    def converse(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int,
        attribution: Attribution,
        tool_choice: str | None = None,
        reasoning_effort: str | None = None,
        stream: bool = True,
        total_timeout: float = 600.0,
    ) -> Completion:
        """One turn of a conversation with tools: *messages* as they went so far (the
        assistant's sent back as :attr:`Completion.message` gave them), *tools* in the
        chat-completions shape. The answer's ``tool_calls`` are the tools the model asks for;
        an answer of tool calls alone has no text, and that is no failure."""
        if not self.configured():
            raise GatewayNotConfiguredError(
                "AI is not set up: no gateway address and key (AI Management, or PACOD_GW_URL "
                "and PACOD_GW_API_KEY)",
                code="not_configured",
            )
        body: dict[str, Any] = {"model": model, "messages": messages, "max_tokens": max_tokens}
        if tools:
            body["tools"] = tools
        if tool_choice is not None:
            body["tool_choice"] = tool_choice
        if reasoning_effort is not None:
            body["reasoning_effort"] = reasoning_effort
        return self._send(body, attribution, stream=stream, total_timeout=total_timeout)

    def _send(
        self, body: dict[str, Any], attribution: Attribution, *, stream: bool, total_timeout: float
    ) -> Completion:
        headers = {**self._identity(), **attribution.headers()}
        started = self._clock()
        deadline = started + total_timeout

        completion: Completion | None = None
        for attempt in (1, 2):
            try:
                if stream:
                    completion = self._stream(body, headers, deadline, total_timeout)
                else:
                    completion = self._plain(body, headers, deadline, total_timeout)
                break
            except _BusyError as busy:
                if attempt == 2 or self._clock() + busy.retry_after > deadline:
                    raise busy.error from None
                logger.info("AI gateway busy; retrying in %.0f s", busy.retry_after)
                self._sleep(busy.retry_after)
        assert completion is not None
        done = dataclasses.replace(completion, duration_ms=int((self._clock() - started) * 1000))
        if done.dropped_params:
            logger.info(
                "AI gateway dropped parameters %s for %s",
                ",".join(done.dropped_params),
                body.get("model"),
            )
        _check_output(done)
        return done

    def models(self) -> list[str]:
        """The names this key may call: its models, then its templates (``@name``)."""
        return [row.id for row in self.model_rows()]

    def template_models(self) -> dict[str, str]:
        """``{"@name": model}`` for each template whose model the gateway names."""
        return {r.id: r.model for r in self.model_rows() if r.kind == "template" and r.model}

    def uses(self, name: str) -> str:
        """The model behind *name*: a template's model, else *name* itself.

        Only a template name reads the list; an unknown template, or a list that cannot be
        read, answers *name* unchanged.
        """
        if not name or not name.startswith("@"):
            return name
        try:
            return self.template_models().get(name, name)
        except GatewayError:
            return name

    def model_rows(self) -> list[GatewayModel]:
        """``GET /v1/models``, cached for a minute: models first, then templates, each by id."""
        now = self._clock()
        if self._models is not None and now - self._models[0] < _MODELS_TTL_SECS:
            return list(self._models[1])
        if not self.configured():
            raise GatewayNotConfiguredError(
                "AI is not set up: no gateway address and key (AI Management, or PACOD_GW_URL "
                "and PACOD_GW_API_KEY)",
                code="not_configured",
            )
        try:
            resp = self._client.get(
                f"{self.url}/v1/models",
                headers=self._identity(),
                timeout=self._timeout(15.0),
            )
        except httpx.TransportError as exc:
            raise GatewayError(
                f"The AI gateway cannot be reached ({type(exc).__name__})", code="unreachable"
            ) from None
        if resp.status_code != 200:
            raise _status_error(resp.status_code, resp.headers, resp.content)
        try:
            data = resp.json().get("data") or []
            rows = {
                row.id: row
                for row in (_model_row(m) for m in data if isinstance(m, dict) and m.get("id"))
            }
        except (ValueError, AttributeError, KeyError, TypeError):
            raise GatewayError("The AI gateway sent an unreadable model list") from None
        ordered = sorted(rows.values(), key=lambda r: (r.kind != "model", r.id))
        self._models = (now, ordered)
        return list(ordered)

    def ping(self, model: str) -> Completion:
        """The smallest real call there is: address, key and model, end to end."""
        return self.complete(
            model=model,
            system='Answer with a JSON object whose "reply" is the word pong.',
            user="ping",
            max_tokens=64,
            attribution=Attribution(task="ping"),
            total_timeout=30.0,
            response_format={
                "type": "json_schema",
                "json_schema": {
                    "name": "ping",
                    "strict": True,
                    "schema": {
                        "type": "object",
                        "properties": {"reply": {"type": "string"}},
                        "required": ["reply"],
                        "additionalProperties": False,
                    },
                },
            },
        )

    # ---- transport --------------------------------------------------------------

    def _timeout(self, total: float) -> httpx.Timeout:
        # The read timeout is the idle timeout: the longest silence between bytes.
        return httpx.Timeout(
            connect=self._connect_timeout,
            read=min(self._idle_timeout, total),
            write=60.0,
            pool=10.0,
        )

    def _plain(
        self, body: dict[str, Any], headers: dict[str, str], deadline: float, total: float
    ) -> Completion:
        try:
            resp = self._client.post(
                f"{self.url}/v1/chat/completions",
                json=body,
                headers=headers,
                timeout=self._timeout(total),
            )
        except httpx.TimeoutException:
            raise GatewayError(
                f"The AI gateway sent nothing for {min(self._idle_timeout, total):.0f} s",
                code="timeout",
            ) from None
        except httpx.TransportError as exc:
            raise GatewayError(
                f"The AI gateway cannot be reached ({type(exc).__name__})", code="unreachable"
            ) from None
        if resp.status_code != 200:
            raise self._failure(resp)
        request_id = _token(resp.headers.get("x-gw-request-id"))
        try:
            data = resp.json()
            choice = (data.get("choices") or [{}])[0]
            message = choice.get("message") or {}
        except (ValueError, AttributeError, IndexError):
            raise GatewayOutputError(
                "The AI gateway sent an unreadable answer", code="unreadable", request_id=request_id
            ) from None
        content = message.get("content")
        if isinstance(content, list):  # content parts
            content = "".join(str(p.get("text", "")) for p in content if isinstance(p, dict))
        refusal = message.get("refusal")
        finish = str(choice.get("finish_reason") or "")
        if refusal:
            finish = "refusal"
        calls = _tool_calls(message.get("tool_calls"))
        return Completion(
            text=str(content or ""),
            finish_reason=finish,
            model_served=resp.headers.get("x-gw-model-served") or data.get("model"),
            request_id=request_id,
            usage=_usage_from(data.get("usage"), resp.headers.get("x-gw-cost")),
            dropped_params=_dropped(resp.headers),
            tool_calls=calls,
            message=_sent_back(message) if isinstance(message, dict) else None,
        )

    def _stream(
        self, body: dict[str, Any], headers: dict[str, str], deadline: float, total: float
    ) -> Completion:
        body = {**body, "stream": True, "stream_options": {"include_usage": True}}
        parts: list[str] = []
        message = _Assembled()
        refused = False
        finish = ""
        usage_raw: Any = None
        ended = False
        request_id: str | None = None
        try:
            with self._client.stream(
                "POST",
                f"{self.url}/v1/chat/completions",
                json=body,
                headers=headers,
                timeout=self._timeout(total),
            ) as resp:
                if resp.status_code != 200:
                    resp.read()
                    raise self._failure(resp)
                request_id = _token(resp.headers.get("x-gw-request-id"))
                model_served = resp.headers.get("x-gw-model-served")
                dropped = _dropped(resp.headers)
                for line in resp.iter_lines():
                    if self._clock() > deadline:
                        raise GatewayError(
                            f"The model did not finish within {total:.0f} s",
                            code="total_timeout",
                            request_id=request_id,
                        )
                    if not line.startswith("data:"):
                        continue  # blank lines, comments, event names
                    data = line[5:].strip()
                    if data == "[DONE]":
                        ended = True
                        break
                    try:
                        chunk = json.loads(data)
                    except ValueError:
                        continue
                    if not isinstance(chunk, dict):
                        continue
                    if chunk.get("error"):
                        err = chunk["error"] if isinstance(chunk["error"], dict) else {}
                        code = _token(str(err.get("code") or err.get("type") or "")) or ""
                        raise GatewayError(
                            "The AI gateway reported an error mid-answer"
                            + (f" ({code})" if code else ""),
                            code=code,
                            request_id=request_id,
                        )
                    for choice in chunk.get("choices") or []:
                        delta = choice.get("delta") or {}
                        if delta.get("content"):
                            parts.append(str(delta["content"]))
                        if delta.get("refusal"):
                            refused = True
                        message.add(delta)
                        if choice.get("finish_reason"):
                            finish = str(choice["finish_reason"])
                    if chunk.get("usage"):
                        usage_raw = chunk["usage"]
                    if not model_served and chunk.get("model"):
                        model_served = str(chunk["model"])
        except httpx.ReadTimeout:
            raise GatewayError(
                f"The AI gateway sent nothing for {min(self._idle_timeout, total):.0f} s",
                code="idle_timeout",
                request_id=request_id,
            ) from None
        except httpx.TimeoutException:
            raise GatewayError(
                "The AI gateway did not answer in time", code="timeout", request_id=request_id
            ) from None
        except httpx.TransportError as exc:
            raise GatewayError(
                f"The AI gateway cannot be reached ({type(exc).__name__})",
                code="unreachable",
                request_id=request_id,
            ) from None
        if not ended and not finish:
            raise GatewayOutputError(
                "The answer stream ended early", code="stream_cut", request_id=request_id
            )
        text = "".join(parts)
        whole = message.whole(text)
        return Completion(
            text=text,
            finish_reason="refusal" if refused else finish,
            model_served=model_served,
            request_id=request_id,
            usage=_usage_from(usage_raw),
            dropped_params=dropped,
            tool_calls=_tool_calls(whole.get("tool_calls")),
            message=whole,
        )

    def _failure(self, resp: httpx.Response) -> Exception:
        error = _status_error(resp.status_code, resp.headers, resp.content)
        if resp.status_code == 429:
            return _BusyError(error, _retry_after(resp.headers))
        return error


def _dropped(headers: httpx.Headers) -> tuple[str, ...]:
    raw = headers.get("x-gw-dropped-params", "")
    return tuple(p.strip() for p in raw.split(",") if _token(p.strip()))


def _check_output(c: Completion) -> None:
    if c.finish_reason == "length":
        raise GatewayOutputError(
            "The answer was cut off (max_tokens reached)",
            code="length",
            request_id=c.request_id,
            completion=c,
        )
    if c.finish_reason in ("content_filter", "refusal"):
        raise GatewayOutputError(
            "The model declined", code="refused", request_id=c.request_id, completion=c
        )
    if not c.text.strip() and not c.tool_calls:
        raise GatewayOutputError(
            "The model returned no text", code="empty", request_id=c.request_id, completion=c
        )


def _tool_calls(raw: Any) -> tuple[ToolCall, ...]:
    """The tool calls of an assistant's message, those with a name."""
    out = []
    for call in raw if isinstance(raw, list) else []:
        function = call.get("function") if isinstance(call, dict) else None
        if not isinstance(function, dict) or not function.get("name"):
            continue
        out.append(
            ToolCall(
                id=str(call.get("id") or ""),
                name=str(function["name"]),
                arguments=str(function.get("arguments") or ""),
            )
        )
    return tuple(out)


def _sent_back(message: dict[str, Any]) -> dict[str, Any]:
    """An assistant's message as the next turn sends it back: as it came, with its role."""
    out = {k: v for k, v in message.items() if v is not None}
    out["role"] = "assistant"
    out.setdefault("content", None)
    return out


class _Assembled:
    """An assistant's message put together from a stream's deltas: its text, its reasoning,
    its tool calls by their index (the arguments in pieces), and the fields a provider adds
    (``provider_specific_fields``, where a thinking model's blocks come)."""

    def __init__(self) -> None:
        self.reasoning: list[str] = []
        self.calls: dict[int, dict[str, Any]] = {}
        self.fields: dict[str, Any] = {}

    def add(self, delta: dict[str, Any]) -> None:
        if delta.get("reasoning_content"):
            self.reasoning.append(str(delta["reasoning_content"]))
        for piece in delta.get("tool_calls") or []:
            if not isinstance(piece, dict):
                continue
            index = piece.get("index")
            index = index if isinstance(index, int) else len(self.calls)
            call = self.calls.setdefault(
                index, {"id": "", "type": "function", "function": {"name": "", "arguments": ""}}
            )
            for key, value in piece.items():
                if key == "index" or value is None:
                    continue
                if key == "function" and isinstance(value, dict):
                    function = call["function"]
                    if value.get("name"):
                        function["name"] = str(value["name"])
                    function["arguments"] += str(value.get("arguments") or "")
                    function.update(
                        {k: v for k, v in value.items() if k not in ("name", "arguments")}
                    )
                elif key == "id":
                    call["id"] = call["id"] or str(value)
                else:
                    call[key] = value
        extra = delta.get("provider_specific_fields")
        if isinstance(extra, dict):
            for key, value in extra.items():
                if isinstance(value, list):
                    self.fields.setdefault(key, []).extend(value)
                elif value is not None:
                    self.fields[key] = value

    def whole(self, text: str) -> dict[str, Any]:
        out: dict[str, Any] = {"role": "assistant", "content": text or None}
        if self.reasoning:
            out["reasoning_content"] = "".join(self.reasoning)
        if self.calls:
            out["tool_calls"] = [self.calls[i] for i in sorted(self.calls)]
        if self.fields:
            out["provider_specific_fields"] = self.fields
        return out


_lock = threading.Lock()
_gateways: dict[tuple[str, str, float, str], Gateway] = {}


def get_gateway(
    config: Config, session_factory: Any | None = None, secret: str | None = None
) -> Gateway:
    """The process-wide client for the gateway in force: the deployment's ``PACOD_GW_*``, or
    the one an admin set in AI Management (:mod:`pipeline.gateway_config`).

    With neither *session_factory* nor *secret* given, the ledger and secret the pipeline's
    lifespan bound. A client is kept per connection: one replaced in AI Management stays for
    the calls already under way, and the next call gets the new one.
    """
    conn = gateway_config.get_connection(config, session_factory, secret)
    key = (conn.url, conn.api_key, conn.idle_timeout, conn.agent_id)
    with _lock:
        gateway = _gateways.get(key)
        if gateway is None:
            gateway = Gateway(
                conn.url, conn.api_key, idle_timeout=conn.idle_timeout, agent_id=conn.agent_id
            )
            _gateways[key] = gateway
        return gateway
