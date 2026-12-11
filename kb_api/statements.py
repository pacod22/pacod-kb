"""Whom an AI agent works for, when pacod-gw says so (its runbook, section 21.5).

An application that signs people in tells the gateway which of them a question is asked for; the
gateway makes sure, and says it here in a header of the same request: a statement it signed. It is
believed only as it was meant: signed by a key of the gateway's, for this service's address, in
the last minute, beside the same service account's token. That last one keeps apart the
organisations that share a gateway: what one of them was told is worth nothing beside another's
token.

kb-api is reached by the gateway alone, but does not go by that.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import logging
import time
from typing import Any

import httpx
import jwt

from kb_api.errors import Refused, unavailable

logger = logging.getLogger(__name__)

HEADER = "x-gw-user-statement"
ISSUER = "pacod-gw"
TYPE = "pacod-gw-user+jwt"
ALGORITHM = "EdDSA"
CLAIMS = ["iss", "aud", "sub", "iat", "exp", "ath"]
LEEWAY_SECS = 10.0  # the gateway may run on another machine, with another clock

# For a key nobody knows, the gateway's keys are read anew, but not again and again.
_AGAIN_SECS = 10.0
# The keys are read anew after this long in any case: one that was taken away is forgotten.
_KEPT_SECS = 3600.0


class Statements:
    """Checks the gateway's statements."""

    def __init__(
        self,
        gateway_url: str,
        own_url: str,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        """*own_url*: this service's address for the tools, as the gateway has it."""
        self._url, self._own_url = f"{gateway_url}/.well-known/jwks.json", own_url
        self._http = httpx.AsyncClient(timeout=5, follow_redirects=False, transport=transport)
        self._keys: dict[str, jwt.PyJWK] = {}
        self._read_at: float | None = None
        self._tried_at: float | None = None
        self._lock = asyncio.Lock()

    async def aclose(self) -> None:
        await self._http.aclose()

    async def person(self, statement: str, token: str) -> str:
        """The person (pacod-id's id) that *statement* names; refuses (403, 503) one that does
        not hold. *token*: the service account's, which came with it."""
        try:
            header = jwt.get_unverified_header(statement)
            if header.get("typ") != TYPE:
                raise jwt.InvalidTokenError("it is something else")
            claims = jwt.decode(
                statement,
                await self._key(str(header.get("kid") or "")),
                algorithms=[ALGORITHM],
                issuer=ISSUER,
                audience=self._own_url,
                leeway=LEEWAY_SECS,
                options={"require": CLAIMS},
            )
            if not hmac.compare_digest(str(claims["ath"]).encode(), _hash(token).encode()):
                raise jwt.InvalidTokenError("it was made for another token")
            if not claims["sub"]:
                raise jwt.InvalidTokenError("it names nobody")
        except jwt.PyJWTError as exc:
            logger.warning("A statement of whom an agent works for was refused: %s", exc)
            raise Refused(
                403, "bad_statement", "It cannot be told whom this is asked for."
            ) from exc
        return str(claims["sub"])

    async def _key(self, kid: str) -> jwt.PyJWK:
        async with self._lock:
            old = self._read_at is None or time.monotonic() - self._read_at > _KEPT_SECS
            if kid not in self._keys or old:
                await self._read()
        if kid in self._keys:
            return self._keys[kid]
        if self._read_at is None or self._read_at != self._tried_at:
            raise unavailable("The AI gateway")
        raise jwt.InvalidTokenError("no key of the gateway's signed it")

    async def _read(self) -> None:
        now = time.monotonic()
        if self._tried_at is not None and now - self._tried_at < _AGAIN_SECS:
            return
        self._tried_at = now
        try:
            answer = await self._http.get(self._url)
            answer.raise_for_status()
            self._keys = _usable(answer.json())
            self._read_at = now
        except (httpx.HTTPError, ValueError) as exc:
            logger.warning("The AI gateway's keys cannot be read: %s", exc)


def _usable(answer: Any) -> dict[str, jwt.PyJWK]:
    """The keys, by their ids, that a statement may be signed with."""
    listed = answer.get("keys") if isinstance(answer, dict) else None
    found = {}
    for key in listed if isinstance(listed, list) else []:
        if not isinstance(key, dict) or (key.get("kty"), key.get("crv")) != ("OKP", "Ed25519"):
            continue
        try:
            found[str(key["kid"])] = jwt.PyJWK(key, algorithm=ALGORITHM)
        except (KeyError, jwt.PyJWTError):
            continue
    return found


def _hash(token: str) -> str:
    """How a statement names the token it is good with, as RFC 9449 does it."""
    digest = hashlib.sha256(token.encode()).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
