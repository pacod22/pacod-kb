"""pacod-id for kb-api: who is asking, and the roles they hold.

Like kb-ui's (web/identity.py), but as a service alone: kb-ui signs people in and pushes kb's
rules; kb-api checks the access token kb-ui passes on, follows the same feed, and registers
organisations and workspaces.
"""

from __future__ import annotations

import hashlib
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx
import jwt
from pacod_id.authz import Catalog, Manifest, Subject
from pacod_id.cache import AuthzCache
from pacod_id.client import ApiError, IdClient, IdConfig
from pacod_id.verify import InvalidToken, JwtVerifier, KeysUnavailable

from kb_api.access import Access
from kb_api.agents import ROLE as AGENT
from kb_api.agents import Agent
from kb_api.errors import Refused, unavailable
from kb_api.settings import Settings
from kb_api.statements import Statements

logger = logging.getLogger(__name__)

PRODUCT = "kb"
AUDIENCE = "pacod-kb"
# kb's rules, the one file of web/ this service's image has too.
MANIFEST_PATH = Path(__file__).parent.parent / "web" / "authz" / "kb.yaml"
# How long a service account's token is believed before pacod-id is asked again, unless it
# says before that one was revoked.
_BELIEVED_SECS = 30.0
_TOKENS_MAX = 1000


@dataclass(frozen=True)
class Caller:
    """The signed-in person a request acts for."""

    sub: str
    name: str
    email: str


class Identity:
    def __init__(
        self,
        settings: Settings,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
        gateway_transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        config = IdConfig(
            issuers=(settings.issuer,),
            internal_url=settings.id_internal_url,
            client_id=settings.id_client_id,
            client_secret=settings.id_client_secret,
            product=PRODUCT,
            audience=AUDIENCE,
        )
        # Longer than the feed's 25-second long poll.
        http = httpx.AsyncClient(timeout=40, follow_redirects=False, transport=transport)
        self.settings = settings
        self.client = IdClient(config, http=http)
        self.verifier = JwtVerifier(self.client)
        self.cache = AuthzCache(self.client)
        self.catalog = Catalog([Manifest.from_yaml(MANIFEST_PATH.read_text(encoding="utf-8"))])
        # A token's hash -> when it was asked about, and the account it is of ("": none).
        self._tokens: dict[str, tuple[float, str]] = {}
        self.cache.on_event(self._forget_tokens)
        # None: nothing says whom an agent works for.
        self.statements: Statements | None = None
        if settings.gateway_url:
            self.statements = Statements(
                settings.gateway_url, settings.tools_url, transport=gateway_transport
            )

    def on_event(self, listener: Callable[[dict[str, Any]], None]) -> None:
        self.cache.on_event(listener)

    def start(self) -> None:
        self.cache.start()

    async def stop(self) -> None:
        await self.cache.stop()
        await self.client.aclose()
        if self.statements is not None:
            await self.statements.aclose()

    @property
    def fresh(self) -> bool:
        """Whether the copy of who may do what is recent enough to decide on."""
        age = self.cache.feed_age
        return age is not None and age <= self.settings.max_staleness

    def subject(self, sub: str) -> Subject:
        return Subject("user", self.cache.bindings_of(sub))

    async def caller(self, authorization: str | None) -> Caller:
        """The person whose access token this is; refuses (401, 403, 503) otherwise."""
        scheme, _, token = (authorization or "").partition(" ")
        if scheme.lower() != "bearer" or not token:
            raise Refused(401, "signed_out", "Sign in first.")
        try:
            claims = await self.verifier.verify(token)
        except KeysUnavailable as exc:
            raise unavailable("pacod-id") from exc
        except InvalidToken as exc:
            logger.info("An access token was refused: %s", exc)
            raise Refused(401, "signed_out", "Your sign-in has expired. Sign in again.") from exc
        if claims.kind != "user" or not claims.sid:
            raise Refused(403, "people_only", "Only a signed-in person may ask this.")
        # A valid signature says who signed in, not that the session still stands.
        if not self.fresh:
            raise unavailable("pacod-id")
        if self.cache.sid_revoked(claims.sid) or self.cache.is_disabled(claims.sub):
            raise Refused(401, "signed_out", "Your sign-in has ended. Sign in again.")
        # The verifier drops the name and address: read again from the same, verified, token.
        extra = jwt.decode(token, options={"verify_signature": False})
        return Caller(
            sub=claims.sub,
            name=str(extra.get("name") or ""),
            email=str(extra.get("email") or ""),
        )

    async def agent(self, authorization: str | None, statement: str | None = None) -> Agent:
        """The AI agent whose service account's token this is, and whom it works for, if a
        *statement* of the gateway says so; refuses (401, 403, 503) otherwise."""
        scheme, _, token = (authorization or "").partition(" ")
        token = token.strip()
        if scheme.lower() != "bearer" or not token:
            raise Refused(401, "no_token", "This needs the token of a service account.")
        if not token.startswith("pidt_"):
            raise Refused(403, "agents_only", "Only a service account may ask this.")
        if not self.fresh:
            raise unavailable("pacod-id")
        sub = await self._service(token)
        if not sub or self.cache.is_disabled(sub):
            raise Refused(401, "bad_token", "This token is not valid, or not any more.")
        scopes = frozenset(tuple(b.path) for b in self.cache.bindings_of(sub) if b.role == AGENT)
        if not scopes:
            raise Refused(403, "no_agent", "This service account is no agent of any space.")
        return Agent(sub, scopes, await self._person(statement, token))

    async def _person(self, statement: str | None, token: str) -> Access | None:
        """The person the agent with this *token* works for."""
        if statement is None or self.statements is None:
            return None
        person = await self.statements.person(statement, token)
        if self.cache.is_disabled(person):
            raise Refused(403, "bad_statement", "Whom this is asked for has no account here.")
        return Access(self.catalog, person, self.subject(person))

    async def _service(self, token: str) -> str:
        """The service account a token is of; blank for none."""
        key, at = hashlib.sha256(token.encode()).hexdigest(), time.monotonic()
        asked = self._tokens.get(key)
        if asked is not None and at - asked[0] < _BELIEVED_SECS:
            return asked[1]
        try:
            answer = await self.client.introspect(token)
        except (ApiError, httpx.HTTPError) as exc:
            raise unavailable("pacod-id") from exc
        mine = bool(answer.get("active")) and answer.get("pid_kind") == "service"
        sub = str(answer.get("sub") or "") if mine else ""
        if len(self._tokens) >= _TOKENS_MAX:
            self._tokens.clear()
        self._tokens[key] = (at, sub)
        return sub

    def _forget_tokens(self, event: dict[str, Any]) -> None:
        if str(event.get("kind")).startswith(("credential.", "principal.")):
            self._tokens.clear()
