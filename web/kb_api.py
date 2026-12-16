"""kb-api, where the levels are (docs/levels.md), called as the signed-in person.

Each call carries the person's own access token: kb-api decides what they may do, and the UI
only shows it.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated, Any
from urllib.parse import quote

import httpx
from fastapi import Depends, HTTPException, Request

from web.auth import Principal, fresh_access_token, require_person

logger = logging.getLogger(__name__)


class KbApiError(Exception):
    """kb-api refused, with a *message* for the person; *status* 503 when it did not answer.

    *fields*: what is wrong with single fields of a form."""

    def __init__(
        self, status: int, code: str, message: str, fields: dict[str, str] | None = None
    ) -> None:
        super().__init__(f"kb-api answered {status} {code}")
        self.status, self.code, self.message = status, code, message
        self.fields = fields or {}


def _gone() -> KbApiError:
    return KbApiError(503, "unavailable", "kb-api cannot be reached. Try again in a moment.")


def not_found() -> KbApiError:
    return KbApiError(404, "not_found", "There is no such page, or it is not yours to see.")


def not_allowed() -> KbApiError:
    return KbApiError(403, "not_allowed", "You may not do this.")


def client(url: str, transport: httpx.AsyncBaseTransport | None = None) -> httpx.AsyncClient:
    return httpx.AsyncClient(
        base_url=url.rstrip("/"), timeout=120.0, follow_redirects=False, transport=transport
    )


@dataclass
class Levels:
    """The levels as the person of this request may see and change them."""

    me: Principal
    _request: Request
    _http: httpx.AsyncClient

    async def _headers(self) -> dict[str, str]:
        token = await fresh_access_token(self._request)
        if token is None:
            raise KbApiError(401, "signed_out", "Your sign-in has expired. Sign in again.")
        return {"Authorization": f"Bearer {token}"}

    async def call(self, method: str, *path: str, **kwargs: Any) -> Any:
        """``/v1/`` + the parts of *path*, each quoted."""
        headers = await self._headers()
        try:
            r = await self._http.request(method, _url(path), headers=headers, **kwargs)
        except httpx.HTTPError as exc:
            logger.warning("kb-api cannot be reached: %s", type(exc).__name__)
            raise _gone() from exc
        if r.is_success:
            return r.json()
        raise _error(r)

    async def get(self, *path: str, **params: Any) -> Any:
        return await self.call("GET", *path, params=params)

    @asynccontextmanager
    async def open(self, *path: str) -> AsyncIterator[httpx.Response]:
        """A download, to be read in pieces."""
        headers = await self._headers()
        try:
            async with self._http.stream("GET", _url(path), headers=headers) as r:
                if not r.is_success:
                    await r.aread()
                    raise _error(r)
                yield r
        except httpx.HTTPError as exc:
            raise _gone() from exc

    async def tree(self) -> dict[str, Any]:
        """Every organisation the person sees, with what is in it."""
        tree: dict[str, Any] = await self.get("spaces")
        return tree


def _url(parts: tuple[str, ...]) -> str:
    return "/v1/" + "/".join(quote(p, safe="") for p in parts)


def _error(r: httpx.Response) -> KbApiError:
    try:
        error = r.json()["error"]
        return KbApiError(
            r.status_code, str(error["code"]), str(error["message"]), error.get("fields")
        )
    except (ValueError, KeyError, TypeError):
        logger.error("kb-api answered %s: %s", r.status_code, r.text[:200])
        return KbApiError(r.status_code, "error", "That did not work.")


async def _levels(request: Request, me: Principal = Depends(require_person)) -> Levels:
    http: httpx.AsyncClient | None = request.app.state.kb_api
    if http is None:  # this installation has no levels
        raise HTTPException(status_code=404)
    return Levels(me, request, http)


LevelsDep = Annotated[Levels, Depends(_levels)]


async def _maybe_levels(
    request: Request, me: Principal = Depends(require_person)
) -> Levels | None:
    """The levels, or None on an installation without them: for pages that are there either
    way (Ingest, Documents)."""
    http: httpx.AsyncClient | None = request.app.state.kb_api
    return None if http is None else Levels(me, request, http)


MaybeLevelsDep = Annotated[Levels | None, Depends(_maybe_levels)]
