"""``POST /mcp``: the Model Context Protocol, by which AI agents use the tools
(kb_api/mcp_tools.py). Only pacod-gw reaches it: it is on no public address.

Streamable HTTP without sessions, answers in JSON, two revisions on one address, as pacod-gw's
own server does it:

- **2026-07-28.** A request says its version in ``params._meta`` and repeats it, the method and
  what it names in headers, which are checked against the body.
- **2025-11-25 and before.** ``initialize`` is answered without a session; errors come with
  status 200.

A request needs a service account's token (:meth:`kb_api.identity.Identity.agent`); one that is
made for a person has the gateway's statement of it too (kb_api/statements.py). What a tool
cannot do is an answer with ``isError``, which the agent reads; of any other status than 200 the
gateway passes on only the number.
"""

from __future__ import annotations

import base64
import binascii
import functools
import json
import logging
import re
import time
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from kb_api import mcp_tools, statements
from kb_api.agents import Agent, Unclear
from kb_api.asking import Kb
from kb_api.db import Document, Entry, Publication, Space
from kb_api.errors import Refused, unavailable
from kb_api.pipeline_client import Run

logger = logging.getLogger(__name__)
router = APIRouter()

MODERN = mcp_tools.PROTOCOL
LEGACY = ("2025-11-25", "2025-06-18", "2025-03-26")
_VERSION, _SERVER = (
    "io.modelcontextprotocol/protocolVersion",
    "io.modelcontextprotocol/serverInfo",
)

PARSE_ERROR = -32700
INVALID_REQUEST = -32600
METHOD_NOT_FOUND = -32601
INVALID_PARAMS = -32602
HEADER_MISMATCH = -32020
UNSUPPORTED_VERSION = -32022

BODY_MAX = 256 * 1024
RESULT_MAX = 400 * 1024  # bytes; the gateway refuses more than a megabyte

_SERVER_INFO = {"name": "pacod-kb", "version": "1"}


class _Wrong(Exception):  # noqa: N818 - an answer
    """A request that is answered with an error of the protocol."""

    def __init__(self, code: int, message: str, *, data: Any = None, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.data, self.status = code, message, data, status


# ---- answers -------------------------------------------------------------------------------


def _result(modern: bool, rid: Any, result: dict[str, Any]) -> Response:
    if modern:
        result = {**result, "resultType": "complete", "_meta": {_SERVER: _SERVER_INFO}}
    return JSONResponse({"jsonrpc": "2.0", "id": rid, "result": result})


def _error(
    modern: bool, rid: Any, wrong: _Wrong, headers: dict[str, str] | None = None
) -> Response:
    error: dict[str, Any] = {"code": wrong.code, "message": wrong.message}
    if wrong.data is not None:
        error["data"] = wrong.data
    status = wrong.status if modern or wrong.status in (401, 403, 503) else 200
    body = {"jsonrpc": "2.0", "id": rid, "error": error}
    return JSONResponse(body, status_code=status, headers=headers)


def _told(value: dict[str, Any]) -> dict[str, Any]:
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if len(text.encode()) > RESULT_MAX:
        raise Unclear("That is too much for one answer. Ask for less: a lower limit.")
    return {"content": [{"type": "text", "text": text}], "isError": False}


def _refused(message: str) -> dict[str, Any]:
    return {"content": [{"type": "text", "text": message}], "isError": True}


# ---- what a request is ---------------------------------------------------------------------


def _params(message: dict[str, Any]) -> dict[str, Any]:
    params = message.get("params")
    return params if isinstance(params, dict) else {}


def _meta(message: dict[str, Any]) -> dict[str, Any]:
    meta = _params(message).get("_meta")
    return meta if isinstance(meta, dict) else {}


def _is_modern(request: Request, message: dict[str, Any]) -> bool:
    if message["method"] == "initialize":
        return False
    header = request.headers.get("mcp-protocol-version")
    return _VERSION in _meta(message) or (header is not None and header not in LEGACY)


def _check_headers(request: Request, message: dict[str, Any]) -> None:
    """What the 2026-07-28 revision has a server check of the headers against the body."""
    params, version = _params(message), request.headers.get("mcp-protocol-version")
    said = _meta(message).get(_VERSION)
    if version is None:
        raise _Wrong(HEADER_MISMATCH, "The MCP-Protocol-Version header is missing.")
    if not isinstance(said, str):
        raise _Wrong(INVALID_PARAMS, f"_meta has no {_VERSION}.")
    _same("MCP-Protocol-Version", version, said)
    if version != MODERN:
        data = {"supported": [MODERN, LEGACY[0]], "requested": version}
        raise _Wrong(UNSUPPORTED_VERSION, "Unsupported protocol version", data=data)
    method = message["method"]
    _same("Mcp-Method", request.headers.get("mcp-method"), method)
    if method == "tools/call":
        _same("Mcp-Name", _decoded(request.headers.get("mcp-name")), params.get("name"))


def _same(name: str, header: str | None, body: Any) -> None:
    if header is None:
        raise _Wrong(HEADER_MISMATCH, f"The {name} header is missing.")
    if header != body:
        raise _Wrong(HEADER_MISMATCH, f"The {name} header does not say what the body says.")


def _decoded(value: str | None) -> str | None:
    if value is not None and value.startswith("=?base64?") and value.endswith("?="):
        try:
            return base64.b64decode(value[9:-2], validate=True).decode()
        except (binascii.Error, UnicodeDecodeError):
            return None
    return value


async def _message(request: Request) -> dict[str, Any]:
    body = bytearray()
    async for chunk in request.stream():
        body += chunk
        if len(body) > BODY_MAX:
            raise _Wrong(INVALID_REQUEST, "The request is too large.", status=413)
    try:
        message = json.loads(bytes(body))
    except (ValueError, RecursionError):
        raise _Wrong(PARSE_ERROR, "This is not JSON.") from None
    if (
        not isinstance(message, dict)
        or message.get("jsonrpc") != "2.0"
        or not isinstance(message.get("method"), str)
    ):
        raise _Wrong(INVALID_REQUEST, "This is not a JSON-RPC request.")
    return message


# ---- the address ---------------------------------------------------------------------------


@router.api_route("/mcp", methods=["GET", "DELETE"], include_in_schema=False)
async def no_stream() -> Response:
    return Response(status_code=405, headers={"allow": "POST"})


@router.post("/mcp", include_in_schema=False)
async def mcp(request: Request) -> Response:
    kb: Kb | None = request.app.state.kb
    try:
        if kb is None:
            raise unavailable("The knowledge base")
        agent = await kb.identity.agent(
            request.headers.get("authorization"), request.headers.get(statements.HEADER)
        )
    except Refused as exc:
        wrong = _Wrong(INVALID_REQUEST, exc.message, status=exc.status)
        asks = {"www-authenticate": 'Bearer realm="pacod-kb"'} if exc.status == 401 else None
        return _error(True, None, wrong, asks)
    rid, modern = None, True
    try:
        message = await _message(request)
        rid, modern = message.get("id"), _is_modern(request, message)
        if modern:
            _check_headers(request, message)
        if "id" not in message:
            return Response(status_code=202)
        later: list[Callable[[], Awaitable[None]]] = []
        answer = _result(modern, rid, await _answer(kb, agent, message, modern, later))
        if later:  # the log, once the agent has its answer
            answer.background = BackgroundTask(_after, later)
        return answer
    except _Wrong as wrong:
        return _error(modern, rid, wrong)


async def _after(later: list[Callable[[], Awaitable[None]]]) -> None:
    for job in later:
        try:
            await job()
        except Exception:  # the log never fails what it logs
            logger.exception("A tool's call was not logged")


async def _answer(
    kb: Kb,
    agent: Agent,
    message: dict[str, Any],
    modern: bool,
    later: list[Callable[[], Awaitable[None]]],
) -> dict[str, Any]:
    method, params = message["method"], _params(message)
    if method == "initialize" and not modern:
        asked = params.get("protocolVersion")
        return {
            "protocolVersion": asked if asked in LEGACY else LEGACY[0],
            "capabilities": {"tools": {"listChanged": False}},
            "serverInfo": _SERVER_INFO,
            "instructions": mcp_tools.INSTRUCTIONS,
        }
    if method == "server/discover" and modern:
        return {
            "supportedVersions": [MODERN],
            "capabilities": {"tools": {}},
            "instructions": mcp_tools.INSTRUCTIONS,
        }
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": mcp_tools.TOOLS}
    if method == "tools/call":
        return await _call(kb, agent, params, later)
    raise _Wrong(METHOD_NOT_FOUND, "There is no such method.", status=404)


async def _call(
    kb: Kb, agent: Agent, params: dict[str, Any], later: list[Callable[[], Awaitable[None]]]
) -> dict[str, Any]:
    """A tool's answer; *later* gets the logging of the call, done once it is sent."""
    name, given = params.get("name"), params.get("arguments")
    if not isinstance(name, str) or name not in mcp_tools.GIVEN:
        raise _Wrong(INVALID_PARAMS, "There is no such tool.", status=200)
    person = agent.person.sub if agent.person is not None else None
    # A run of the pipeline's log (Activity): what was asked, what was answered.
    run = Run.new("tool", "agent_tool", title=name, agent=agent.sub, actor=person)
    desk = mcp_tools.Desk(agent, kb.db, kb.pipeline, kb.settings.ui_origin, run=run)
    started, outcome = time.perf_counter(), "ok"
    found: Any = None
    try:
        found = await mcp_tools.run(name, given, desk)
        return _told(found)
    except Unclear as exc:
        outcome, found = "refused", str(exc)
        return _refused(str(exc))
    except Exception:
        outcome = "failed"
        logger.exception("The tool %s failed", name)
        return _refused("This did not work. Try again in a moment.")
    finally:
        duration_ms = round((time.perf_counter() - started) * 1000)
        # The log line never holds what was asked for, nor what was found: the run does,
        # where kb's admins read it.
        logger.info(
            "An agent used a tool",
            extra={
                "tool": name,
                "outcome": outcome,
                "agent": agent.sub,
                "person": person or "",
                "duration_ms": duration_ms,
            },
        )
        later.append(
            functools.partial(_log_call, kb, run, name, given, found, outcome, duration_ms)
        )


# What an answer names, by kb-api's ids: erasing any of them blanks the step that holds it.
_KB_ID = re.compile(r"(?:ent|doc|pub|spc)_[0-9a-f]{20}")


def _named(*values: Any) -> set[str]:
    out: set[str] = set()
    stack = list(values)
    while stack:
        value = stack.pop()
        if isinstance(value, dict):
            stack.extend(value.keys())
            stack.extend(value.values())
        elif isinstance(value, list | tuple):
            stack.extend(value)
        elif isinstance(value, str) and len(value) < 2000:
            out.update(_KB_ID.findall(value))
    return out


def _refs(s: Session, ids: set[str]) -> list[dict[str, str]]:
    """Each entry and file by the pipeline's external id in its space's project, and each space
    an answer touched."""
    if not ids:
        return []
    found: list[tuple[str, str | None]] = []  # (space id, external id)
    found += [(x.space_id, x.id) for x in s.scalars(select(Entry).where(Entry.id.in_(ids)))]
    found += [(x.space_id, x.id) for x in s.scalars(select(Document).where(Document.id.in_(ids)))]
    found += [
        (x.space_id, None) for x in s.scalars(select(Publication).where(Publication.id.in_(ids)))
    ]
    found += [(x, None) for x in ids if x.startswith("spc_")]
    spaces = {x for x, _ in found}
    project = {
        x.id: x.project for x in s.scalars(select(Space).where(Space.id.in_(sorted(spaces))))
    }
    refs = [
        {"project": project[space], "external_id": kb_id}
        for space, kb_id in found
        if kb_id is not None and space in project
    ]
    return refs + [{"project": p} for p in sorted(set(project.values()))]


async def _log_call(
    kb: Kb, run: Run, name: str, given: Any, found: Any, outcome: str, duration_ms: int
) -> None:
    try:
        ids = _named(given, found)
        refs = await kb.db.run(lambda s: _refs(s, ids)) if ids else []
    except Exception:
        logger.exception("What the tool %s named was not looked up", name)
        refs = []
    step = {
        "kind": "tool",
        "name": name,
        "request": given,
        "response": found,
        "status": "ok" if outcome == "ok" else outcome,
        "duration_ms": duration_ms,
        "refs": refs,
    }
    if outcome == "failed":
        step["error"] = "The tool failed (kb-api's log has the details)."
    run.duration_ms = duration_ms
    await kb.pipeline.record(run, [step], finish=True)
