"""pacod-id for kb-api: who is asking, and the roles they hold.

kb-api is kb's authority on who may do what: it pushes kb's rules (authz/kb.yaml) to pacod-id at
every start, follows pacod-id's feed, checks the access token the UI passes on, and registers
organisations and workspaces. kb-ui signs people in, and pushes the same rules too until the new
UI replaces it (the push changes nothing when they are already there).
"""

from __future__ import annotations

import asyncio
import contextlib
import hashlib
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass, field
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
# kb's rules, which kb-api pushes to pacod-id.
MANIFEST_PATH = Path(__file__).parent.parent / "authz" / "kb.yaml"
# The catalogue push retries with backoff: first wait, longest wait (seconds).
CATALOG_RETRY = (2.0, 60.0)
# How long a service account's token is believed before pacod-id is asked again, unless it
# says before that one was revoked.
_BELIEVED_SECS = 30.0
_TOKENS_MAX = 1000
# pacod-id's admin-API tokens live 60 s: one is used this long, for the person it was made for.
_ADMIN_TOKEN_SECS = 50.0


@dataclass(frozen=True)
class Caller:
    """The signed-in person a request acts for."""

    sub: str
    name: str
    email: str
    # Their access token, for what kb-api asks pacod-id for them (members): never shown.
    token: str = field(default="", repr=False, compare=False)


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
        self.manifest = Manifest.from_yaml(MANIFEST_PATH.read_text(encoding="utf-8"))
        self.catalog = Catalog([self.manifest])
        self.catalog_pushed = False
        self._push: asyncio.Task[None] | None = None
        # A token's hash -> when it was asked about, and the account it is of ("": none).
        self._tokens: dict[str, tuple[float, str]] = {}
        # An access token's hash -> until when its admin-API token is used, and that token.
        self._admin_tokens: dict[str, tuple[float, str]] = {}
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
        """Follow the feed and push kb's rules (in the background: start never waits)."""
        self.cache.start()
        self._push = asyncio.create_task(self._push_catalog())

    async def stop(self) -> None:
        if self._push is not None:
            self._push.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await self._push
            self._push = None
        await self.cache.stop()
        await self.client.aclose()
        if self.statements is not None:
            await self.statements.aclose()

    async def _push_catalog(self) -> None:
        """PUT /internal/v1/catalog/kb until pacod-id takes it (the same rules change nothing).
        Until they land, pacod-id keeps bindings to kb's roles but counts none: the first
        administrator's kb.admin included."""
        backoff, longest = CATALOG_RETRY
        while True:
            try:
                answer = await self.client.call(
                    "PUT", f"/internal/v1/catalog/{PRODUCT}", {"manifest": self.manifest.source}
                )
            except Exception as exc:
                logger.warning("kb catalogue push failed (%s); retrying in %.0f s", exc, backoff)
                await asyncio.sleep(backoff)
                backoff = min(backoff * 2, longest)
                continue
            self.catalog_pushed = True
            logger.info(
                "kb catalogue pushed to pacod-id (version %s, changed %s)",
                (answer or {}).get("version"),
                (answer or {}).get("changed"),
            )
            return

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
            token=token,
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

    # ---- pacod-id's admin API, acting for a person (kb_api/members.py) ------------------------

    async def admin(
        self,
        method: str,
        path: str,
        caller: Caller,
        *,
        json: Any = None,
        params: dict[str, str] | None = None,
    ) -> Any:
        """``/admin/v1`` + *path* as *caller*, through the kb product: pacod-id lists and
        changes kb's roles alone, and checks the caller's own right to each change. Raises
        ``ApiError`` with pacod-id's code; a refused admin token is exchanged again once."""
        for attempt in (1, 2):
            token = await self._admin_token(caller.token)
            try:
                r = await self.client.http.request(
                    method,
                    self.client.url("/admin/v1" + path),
                    headers={"authorization": f"Bearer {token}"},
                    json=json,
                    params=params,
                )
            except httpx.HTTPError as exc:
                raise ApiError(0, "unreachable", str(exc)) from exc
            if r.status_code == 401 and attempt == 1:
                self._admin_tokens.pop(_hash(caller.token), None)
                continue
            return _answer(r)
        raise AssertionError("unreachable")

    async def _admin_token(self, access_token: str) -> str:
        """A 60-second admin-API token for whoever holds *access_token* (used 50 s)."""
        key, now = _hash(access_token), time.monotonic()
        made = self._admin_tokens.get(key)
        if made is not None and made[0] > now:
            return made[1]
        tokens = await self.client.exchange_for_admin(access_token)
        self._admin_tokens = {k: v for k, v in self._admin_tokens.items() if v[0] > now}
        if len(self._admin_tokens) >= _TOKENS_MAX:
            self._admin_tokens.clear()
        self._admin_tokens[key] = (now + _ADMIN_TOKEN_SECS, tokens.access_token)
        return tokens.access_token

    async def wait_for(self, seq: Any) -> None:
        """Until the copy of pacod-id's decisions has change *seq* (at most 5 s), so what is
        asked next is decided on it."""
        if seq is not None:
            await self.cache.wait_for(int(seq), 5.0)

    def grantable(self, sub: str) -> list[str]:
        """The kb roles *sub* may give at the platform, least privileged first."""
        subject = self.subject(sub)
        return [
            role
            for role in ("viewer", "editor", "admin")
            if self.catalog.can_grant(subject, f"{PRODUCT}.{role}", ("platform",)) is None
        ]

    def _forget_tokens(self, event: dict[str, Any]) -> None:
        if str(event.get("kind")).startswith(("credential.", "principal.")):
            self._tokens.clear()


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _answer(r: httpx.Response) -> Any:
    """pacod-id's answer, or ApiError with its ``details.code`` (as pacod_id.client reads it)."""
    try:
        body = r.json() if r.content else None
    except ValueError:
        body = None
    if r.is_success:
        return body
    err = body.get("error") if isinstance(body, dict) else None
    if isinstance(err, dict):
        code = (err.get("details") or {}).get("code") or err.get("type") or "error"
        raise ApiError(r.status_code, str(code), str(err.get("message", "")))
    raise ApiError(r.status_code, str(err or "error"), "")
