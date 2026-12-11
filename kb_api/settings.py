"""kb-api's settings, from its environment (docker-compose.yml passes each by name)."""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import URL

logger = logging.getLogger(__name__)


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
    ui_origin: str = ""  # kb-ui's address, for the pages named to AI agents
    max_staleness: float = 60.0  # seconds after which the copy of pacod-id's feed is too old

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
            ui_origin=os.environ.get("KB_UI_ORIGIN", "").strip().rstrip("/"),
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
        return settings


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
