"""kb's AI gateway: the deployment's ``PACOD_GW_*``, or the one an admin sets in AI Management.

Four settings: the gateway's address (``PACOD_GW_URL``; blank = AI off), its key
(``PACOD_GW_API_KEY``, a ``pgw_…``), the agent the key speaks for (``PACOD_GW_AGENT_ID``,
blank = none) and the idle timeout (``PACOD_GW_IDLE_TIMEOUT_SECS``, the longest silence
between bytes, 10 to 900 s). Each is the deployment's until an admin sets it in AI
Management; the overrides are rows of the ledger's ``app_settings`` (both storage backends),
and Reset deletes them. Another gateway is any that speaks pacod-gw's API: the OpenAI
chat-completions shape and ``GET /v1/models`` (a call it does not price is shown unpriced).

The key and the agent id go only to the address they were given for. The deployment's
belong to ``PACOD_GW_URL``; ones saved on the page are stored with the address they were
saved for (``gateway.api_key_url``, ``gateway.agent_id_url``) and are sent nowhere else.
Pointing kb at another gateway without that gateway's key is refused (``key_required``), so
the first gateway's key never reaches the second; an agent id not given for the new address
is simply not sent.

A saved key is Fernet-encrypted under a key derived (HKDF-SHA256) from
``PIPELINE_API_SECRET``: a copy of the ledger alone yields no key. Changing the secret makes a
saved key unreadable; it is then sent nowhere and AI Management asks for it again. The key is
never in any answer: :func:`describe` reports its source and, for a long one, its last four
characters.

:func:`pipeline.gateway.get_gateway` builds its client from :func:`get_connection`, so every
call (conversion, the security screen, advanced reading, the tests on the page) uses the
gateway in force, from the next call on.
"""

from __future__ import annotations

import logging
import re
import threading
import urllib.parse
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any, Final

from pipeline import settings_store

if TYPE_CHECKING:
    from pipeline.config import Config

logger = logging.getLogger(__name__)

DEPLOYMENT: Final = "deployment"
CONSOLE: Final = "console"
NONE: Final = "none"

URL_KEY: Final = "gateway.url"
IDLE_TIMEOUT_KEY: Final = "gateway.idle_timeout_seconds"
API_KEY_KEY: Final = "gateway.api_key"  # Fernet ciphertext
API_KEY_URL_KEY: Final = "gateway.api_key_url"  # the address the saved key belongs to
AGENT_ID_KEY: Final = "gateway.agent_id"  # "" = none, chosen on the page
AGENT_ID_URL_KEY: Final = "gateway.agent_id_url"  # the address the saved agent id belongs to
KEYS: Final = (
    URL_KEY,
    IDLE_TIMEOUT_KEY,
    API_KEY_KEY,
    API_KEY_URL_KEY,
    AGENT_ID_KEY,
    AGENT_ID_URL_KEY,
)

IDLE_TIMEOUT_BOUNDS: Final = (10.0, 900.0)
_MAX_URL = 500
_MAX_KEY = 4096
_AGENT_ID = re.compile(r"[A-Za-z0-9_.:-]{1,200}")
_HKDF_INFO = b"pacod-kb gateway key v1"


class _Keep:
    def __repr__(self) -> str:
        return "KEEP"


KEEP: Final = _Keep()  # save(api_key=KEEP, agent_id=KEEP): leave it as it is


class GatewayConfigError(Exception):
    """A change refused before anything was written; ``code`` names the reason."""

    def __init__(self, code: str, message: str, status: int = 422) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


@dataclass(frozen=True)
class GatewayConnection:
    """The connection in force. ``sources`` maps url, api_key, agent_id and
    idle_timeout_seconds to ``deployment``, ``console`` or ``none`` (the key and agent id)."""

    url: str
    api_key: str = field(repr=False)
    agent_id: str
    idle_timeout: float
    sources: dict[str, str] = field(default_factory=dict, hash=False, compare=False)
    key_unreadable: bool = False

    @property
    def configured(self) -> bool:
        return bool(self.url and self.api_key)


# ---- resolving ----------------------------------------------------------------------


def _idle_timeout(raw: str | None) -> float | None:
    try:
        value = float(raw) if raw is not None else None
    except ValueError:
        return None
    if value is None or not IDLE_TIMEOUT_BOUNDS[0] <= value <= IDLE_TIMEOUT_BOUNDS[1]:
        return None
    return value


def resolve(config: Config, rows: dict[str, str], secret: str) -> GatewayConnection:
    """The connection the deployment and the stored overrides (*rows*) make together."""
    sources: dict[str, str] = {}
    if URL_KEY in rows:
        url, sources["url"] = rows[URL_KEY], CONSOLE
    else:
        url, sources["url"] = config.gateway_url, DEPLOYMENT

    stored_timeout = _idle_timeout(rows.get(IDLE_TIMEOUT_KEY))
    if stored_timeout is not None:
        idle, sources["idle_timeout_seconds"] = stored_timeout, CONSOLE
    else:
        idle, sources["idle_timeout_seconds"] = config.gateway_idle_timeout_secs, DEPLOYMENT

    api_key, unreadable = "", False
    if url and rows.get(API_KEY_URL_KEY) == url and rows.get(API_KEY_KEY):
        plain = settings_store.decrypt(secret, _HKDF_INFO, rows[API_KEY_KEY])
        api_key, unreadable = (plain, False) if plain is not None else ("", True)
        sources["api_key"] = CONSOLE
    elif url and url == config.gateway_url and config.gateway_api_key:
        api_key, sources["api_key"] = config.gateway_api_key, DEPLOYMENT
    else:
        sources["api_key"] = NONE  # another address: the deployment's key stays home

    agent_id = ""
    if url and rows.get(AGENT_ID_URL_KEY) == url and AGENT_ID_KEY in rows:
        agent_id, sources["agent_id"] = rows[AGENT_ID_KEY], CONSOLE  # "" = none, chosen here
    elif url and url == config.gateway_url and config.gateway_agent_id:
        agent_id, sources["agent_id"] = config.gateway_agent_id, DEPLOYMENT
    else:
        sources["agent_id"] = NONE
    return GatewayConnection(
        url=url,
        api_key=api_key,
        agent_id=agent_id,
        idle_timeout=idle,
        sources=sources,
        key_unreadable=unreadable,
    )


_lock = threading.Lock()
_cache: tuple[tuple[Any, ...], GatewayConnection] | None = None
_generation = 0  # bumped by invalidate: a read begun before a save is not cached after it
# What get_gateway(config) reads when it is not told: the ledger and the secret of the
# running pipeline, set in its lifespan (configure).
_bound: tuple[Any | None, str] = (None, "")


def configure(session_factory: Any | None, secret: str) -> None:
    """The ledger and secret :func:`get_connection` reads by default (None, "": none)."""
    global _bound
    with _lock:
        _bound = (session_factory, secret)
    invalidate()


def bound() -> tuple[Any | None, str]:
    return _bound


def invalidate() -> None:
    global _cache, _generation
    with _lock:
        _cache = None
        _generation += 1


def get_connection(
    config: Config, session_factory: Any | None = None, secret: str | None = None
) -> GatewayConnection:
    """The connection in force, cached until the next save or reset (one pipeline process).

    With neither *session_factory* nor *secret* given, the ones :func:`configure` set. A
    ledger that cannot be read leaves the deployment's connection.
    """
    global _cache
    if session_factory is None and secret is None:
        session_factory, secret = _bound
    secret = secret or ""
    key = (
        id(session_factory),
        config.gateway_url,
        config.gateway_api_key,
        config.gateway_agent_id,
        config.gateway_idle_timeout_secs,
        secret,
    )
    with _lock:
        if _cache is not None and _cache[0] == key:
            return _cache[1]
        generation = _generation
    try:
        rows = settings_store.load_rows(session_factory, KEYS)
    except Exception as exc:
        logger.warning(
            "AI gateway settings unreadable; using the deployment's",
            extra={"error": type(exc).__name__},
        )
        return resolve(config, {}, secret)
    conn = resolve(config, rows, secret)
    with _lock:
        if generation == _generation:
            _cache = (key, conn)
    return conn


# ---- changing -----------------------------------------------------------------------


def check_url(value: str) -> str:
    """*value* as a gateway address (``""`` = AI off); GatewayConfigError when it is not one."""
    url = value.strip().rstrip("/")
    if not url:
        return ""
    if len(url) > _MAX_URL:
        raise GatewayConfigError(
            "invalid_url", f"The address is longer than {_MAX_URL} characters."
        )
    if any(c.isspace() or not c.isprintable() for c in url):
        raise GatewayConfigError("invalid_url", "The address may not contain spaces.")
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise GatewayConfigError("invalid_url", "The address must be http(s)://host[:port][/path].")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise GatewayConfigError(
            "invalid_url", "The address may not carry a user, a query or a fragment."
        )
    try:
        _ = parsed.port
    except ValueError:
        raise GatewayConfigError("invalid_url", "The address has an invalid port.") from None
    return url


def _check_key(value: str) -> str:
    key = value.strip()
    if not key:
        raise GatewayConfigError("invalid_key", "Enter the gateway's key.")
    if len(key) > _MAX_KEY or any(not c.isprintable() or c.isspace() for c in key):
        raise GatewayConfigError("invalid_key", "The key must be one line without spaces.")
    return key


def _check_agent_id(value: str) -> str:
    agent = value.strip()
    if agent and not _AGENT_ID.fullmatch(agent):
        raise GatewayConfigError(
            "invalid_agent_id",
            "The agent id is up to 200 letters, digits and _ . : - (blank: none).",
        )
    return agent


def save(
    config: Config,
    session_factory: Any | None,
    secret: str,
    changes: dict[str, Any],
    *,
    api_key: str | None | _Keep = KEEP,
    agent_id: str | None | _Keep = KEEP,
    updated_by: str = "api",
) -> GatewayConnection:
    """Apply *changes* (``url``, ``idle_timeout_seconds``; a value of None = the deployment's).

    *api_key*: KEEP leaves it; None drops the saved one (back to the deployment's pairing);
    any other text is the key for the resulting address. *agent_id*: the same, and ``""`` is
    none for the resulting address. Everything is checked before anything is written.
    """
    if session_factory is None:
        raise RuntimeError("gateway settings cannot be saved: no ledger session factory")
    rows = settings_store.load_rows(session_factory, KEYS)
    before = resolve(config, rows, secret)
    after_rows = dict(rows)

    if "url" in changes:
        value = changes["url"]
        if value is None:
            after_rows.pop(URL_KEY, None)
        else:
            after_rows[URL_KEY] = check_url(str(value))
    if "idle_timeout_seconds" in changes:
        value = changes["idle_timeout_seconds"]
        if value is None:
            after_rows.pop(IDLE_TIMEOUT_KEY, None)
        else:
            low, high = IDLE_TIMEOUT_BOUNDS
            if (
                isinstance(value, bool)
                or not isinstance(value, int | float)
                or not low <= float(value) <= high
            ):
                raise GatewayConfigError(
                    "invalid_timeout",
                    f"The idle timeout must be between {low:g} and {high:g} s.",
                )
            after_rows[IDLE_TIMEOUT_KEY] = repr(float(value))

    target_url = after_rows.get(URL_KEY, config.gateway_url)
    if isinstance(api_key, _Keep):
        pass
    elif api_key is None:
        after_rows.pop(API_KEY_KEY, None)
        after_rows.pop(API_KEY_URL_KEY, None)
    else:
        if not target_url:
            raise GatewayConfigError("url_required", "Set the gateway's address before its key.")
        plain = _check_key(api_key)
        if not secret:
            raise GatewayConfigError(
                "secrets_disabled",
                "A key cannot be stored: the pipeline has no PIPELINE_API_SECRET.",
                status=503,
            )
        after_rows[API_KEY_KEY] = settings_store.encrypt(secret, _HKDF_INFO, plain)
        after_rows[API_KEY_URL_KEY] = target_url

    if isinstance(agent_id, _Keep):
        pass
    elif agent_id is None:
        after_rows.pop(AGENT_ID_KEY, None)
        after_rows.pop(AGENT_ID_URL_KEY, None)
    else:
        if not target_url:
            raise GatewayConfigError(
                "url_required", "Set the gateway's address before its agent id."
            )
        after_rows[AGENT_ID_KEY] = _check_agent_id(agent_id)
        after_rows[AGENT_ID_URL_KEY] = target_url

    after = resolve(config, after_rows, secret)
    if (
        after.url
        and not after.api_key
        and not after.key_unreadable
        and (after.url != before.url or not isinstance(api_key, _Keep))
    ):
        raise GatewayConfigError(
            "key_required",
            "This gateway needs its own key: kb's key goes only to the address it was given for.",
        )

    upserts = {k: v for k, v in after_rows.items() if rows.get(k) != v}
    deletes = set(rows) - set(after_rows)
    if upserts or deletes:
        settings_store.write_rows(session_factory, upserts, deletes, updated_by)
    invalidate()
    return after


def reset(session_factory: Any | None) -> None:
    """Back to the deployment's gateway: every stored setting and key removed."""
    if session_factory is None:
        raise RuntimeError("gateway settings cannot be reset: no ledger session factory")
    settings_store.write_rows(session_factory, {}, set(KEYS), "api")
    invalidate()


def describe(config: Config, conn: GatewayConnection, secret: str) -> dict[str, Any]:
    """The connection for AI Management: values, their sources and defaults; no key."""
    key = conn.api_key
    return {
        "configured": conn.configured,
        "url": {"value": conn.url, "source": conn.sources["url"], "default": config.gateway_url},
        "api_key": {
            "configured": bool(key),
            "source": conn.sources["api_key"],
            "last4": key[-4:] if len(key) >= 8 else None,
            "deployment_configured": bool(config.gateway_api_key),
            "unreadable": conn.key_unreadable,
        },
        "agent_id": {
            "value": conn.agent_id,
            "source": conn.sources["agent_id"],
            "default": config.gateway_agent_id,
        },
        "idle_timeout_seconds": {
            "value": conn.idle_timeout,
            "source": conn.sources["idle_timeout_seconds"],
            "default": config.gateway_idle_timeout_secs,
        },
        "editable": bool(secret),
        "bounds": {
            "idle_timeout_seconds": {"min": IDLE_TIMEOUT_BOUNDS[0], "max": IDLE_TIMEOUT_BOUNDS[1]}
        },
    }
