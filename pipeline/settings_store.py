"""Connection settings an admin overrides on a page: rows of the ledger's ``app_settings``.

Shared by the broker's connection (:mod:`pipeline.broker_config`) and the AI gateway's
(:mod:`pipeline.gateway_config`). A secret among them is Fernet-encrypted under a key derived
(HKDF-SHA256) from ``PIPELINE_API_SECRET``; each caller names its own HKDF ``info``, so a
ciphertext stored for one cannot be read as the other's.
"""

from __future__ import annotations

import base64
from collections.abc import Iterable
from datetime import UTC, datetime
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


def fernet(secret: str, info: bytes) -> Fernet:
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=info).derive(secret.encode())
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt(secret: str, info: bytes, plain: str) -> str:
    return fernet(secret, info).encrypt(plain.encode()).decode()


def decrypt(secret: str, info: bytes, ciphertext: str) -> str | None:
    """The plain text, or None when it cannot be read (no secret, another secret or info)."""
    if not secret:
        return None
    try:
        return fernet(secret, info).decrypt(ciphertext.encode()).decode()
    except (InvalidToken, ValueError):
        return None


def load_rows(session_factory: Any | None, keys: Iterable[str]) -> dict[str, str]:
    if session_factory is None:
        return {}
    from sqlalchemy import select

    from pipeline.db_models import AppSetting
    from pipeline.document_store import _session_scope

    with _session_scope(session_factory) as s:
        rows = s.execute(select(AppSetting).where(AppSetting.key.in_(list(keys)))).scalars().all()
        return {str(r.key): str(r.value) for r in rows}


def write_rows(
    session_factory: Any,
    upserts: dict[str, str],
    deletes: set[str],
    updated_by: str,
) -> None:
    from sqlalchemy import delete, select

    from pipeline.db_models import AppSetting
    from pipeline.document_store import _session_scope

    now = datetime.now(UTC).isoformat()
    with _session_scope(session_factory) as s:
        if deletes:
            s.execute(delete(AppSetting).where(AppSetting.key.in_(sorted(deletes))))
        for key, value in upserts.items():
            row = s.execute(select(AppSetting).where(AppSetting.key == key)).scalar_one_or_none()
            if row is None:
                s.add(AppSetting(key=key, value=value, updated_by=updated_by, updated_at=now))
            else:
                row.value = value
                row.updated_by = updated_by
                row.updated_at = now
