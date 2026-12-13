"""kb-api's settings, from its environment (docker-compose.yml passes each by name)."""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import URL

logger = logging.getLogger(__name__)

TOOLS_URL = "http://kb-api:8000/mcp"


@dataclass(frozen=True)
class Broker:
    """pacod-broker, and what is announced there."""

    url: str
    token: str
    mcp_url: str  # where agents reach the tools: the gateway's public /mcp


@dataclass(frozen=True)
class Settings:
    database: URL
    pipeline_url: str
    pipeline_secret: str  # the pipeline's second key, which alone reaches levels
    issuer: str  # pacod-id's public issuer, as tokens carry it in ``iss``
    id_internal_url: str
    id_client_id: str
    id_client_secret: str
    types_dir: Path | None = None  # the folder of types of entries (kb_api/types.py)
    # Whether what is changed on screen of the installation's types is written into the folder
    # (KB_TYPES_MODE=rw, which mounts it so too); otherwise the screen takes over from its files.
    types_written: bool = False
    ui_origin: str = ""  # kb-ui's address, for the pages named to AI agents
    # pacod-broker, where what is published is announced: blank: nowhere.
    broker_url: str = ""
    broker_token: str = ""  # of a service account with the role broker.provider
    mcp_url: str = ""
    # pacod-gw, which says whom an agent works for: blank: nobody does.
    gateway_url: str = ""
    tools_url: str = TOOLS_URL  # where the gateway finds the tools, as it is set there
    max_staleness: float = 60.0  # seconds after which the copy of pacod-id's feed is too old
    # How many rounds of finding a document's entries and checking them, at most.
    extract_rounds: int = 3

    @classmethod
    def from_env(cls) -> Settings | None:
        """None when kb-api is not set up: it then answers only its health check."""
        types = os.environ.get("KB_TYPES_DIR", "").strip()
        settings = cls(
            database=database_url(),
            pipeline_url=os.environ.get("PIPELINE_API_URL", "http://kb-pipeline:8000").rstrip("/"),
            pipeline_secret=os.environ.get("PIPELINE_LEVELS_SECRET", "").strip(),
            issuer=os.environ.get("PACOD_ID_ISSUER", "").strip().rstrip("/"),
            id_internal_url=os.environ.get(
                "PACOD_ID_INTERNAL_URL", "http://pacod-id-internal:8071"
            ).rstrip("/"),
            id_client_id=os.environ.get("PACOD_ID_SERVICE_CLIENT_ID", "pacod-kb-service"),
            id_client_secret=os.environ.get("PACOD_ID_SERVICE_SECRET", "").strip(),
            types_dir=Path(types) if types else None,
            types_written=os.environ.get("KB_TYPES_MODE", "").strip() == "rw",
            ui_origin=os.environ.get("KB_UI_ORIGIN", "").strip().rstrip("/"),
            broker_url=os.environ.get("KB_ANNOUNCE_URL", "").strip().rstrip("/"),
            broker_token=os.environ.get("KB_ANNOUNCE_TOKEN", "").strip(),
            mcp_url=os.environ.get("KB_MCP_URL", "").strip(),
            gateway_url=os.environ.get("KB_GATEWAY_URL", "").strip().rstrip("/"),
            tools_url=os.environ.get("KB_TOOLS_URL", "").strip() or TOOLS_URL,
            extract_rounds=_rounds(os.environ.get("KB_EXTRACT_ROUNDS", "")),
        )
        missing = [
            name
            for name, value in (
                ("PIPELINE_LEVELS_SECRET", settings.pipeline_secret),
                ("PACOD_ID_ISSUER", settings.issuer),
                ("PACOD_ID_SERVICE_SECRET", settings.id_client_secret),
            )
            if not value
        ]
        if missing:
            logger.warning("kb-api is not set up: %s blank", ", ".join(missing))
            return None
        announcing = (settings.broker_url, settings.broker_token, settings.mcp_url)
        if any(announcing) and not all(announcing):
            logger.warning(
                "Nothing is announced on the broker: that needs KB_ANNOUNCE_URL, KB_ANNOUNCE_TOKEN"
                " and KB_MCP_URL"
            )
        return settings

    @property
    def broker(self) -> Broker | None:
        if not (self.broker_url and self.broker_token and self.mcp_url):
            return None
        return Broker(self.broker_url, self.broker_token, self.mcp_url)


def _rounds(given: str) -> int:
    """KB_EXTRACT_ROUNDS: 1 to 10; blank or anything else, 3."""
    text = given.strip()
    if text.isdigit() and 1 <= int(text) <= 10:
        return int(text)
    if text:
        logger.warning("KB_EXTRACT_ROUNDS is 1 to 10, not %r: 3 rounds it is", text)
    return 3


def database_url() -> URL:
    """PostgreSQL when KB_API_DB_HOST names a server, else a SQLite file (KB_API_DB_PATH)."""
    host = os.environ.get("KB_API_DB_HOST", "").strip()
    if not host:
        path = Path(os.environ.get("KB_API_DB_PATH", "") or "/data/kb-api/kb-api.db")
        return URL.create("sqlite", database=str(path))
    return URL.create(
        "postgresql+psycopg2",
        host=host,
        port=int(os.environ.get("KB_API_DB_PORT", "") or 5432),
        username=os.environ.get("KB_API_DB_USER", "") or "kb_api",
        password=os.environ.get("KB_API_DB_PASSWORD", ""),
        database=os.environ.get("KB_API_DB_NAME", "") or "kb_api",
    )
