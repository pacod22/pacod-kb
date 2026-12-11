"""pacod-id for kb-api: who is asking, and the roles they hold.

Like kb-ui's (web/identity.py), but as a service alone: kb-ui signs people in and pushes kb's
rules; kb-api checks the access token kb-ui passes on, follows the same feed, and registers
organisations and workspaces.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx
import jwt
from pacod_id.authz import Catalog, Manifest, Subject
from pacod_id.cache import AuthzCache
from pacod_id.client import IdClient, IdConfig
from pacod_id.verify import InvalidToken, JwtVerifier, KeysUnavailable

from kb_api.errors import Refused, unavailable
from kb_api.settings import Settings

logger = logging.getLogger(__name__)

PRODUCT = "kb"
AUDIENCE = "pacod-kb"
# kb's rules, the one file of web/ this service's image has too.
MANIFEST_PATH = Path(__file__).parent.parent / "web" / "authz" / "kb.yaml"


@dataclass(frozen=True)
class Caller:
    """The signed-in person a request acts for."""

    sub: str
    name: str
    email: str


class Identity:
    def __init__(
        self, settings: Settings, *, transport: httpx.AsyncBaseTransport | None = None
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

    def on_event(self, listener: Callable[[dict[str, Any]], None]) -> None:
        self.cache.on_event(listener)

    def start(self) -> None:
        self.cache.start()

    async def stop(self) -> None:
        await self.cache.stop()
        await self.client.aclose()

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
