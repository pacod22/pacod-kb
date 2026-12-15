"""AI Management and the reading agent: who sets what.

A setting the published version of the reader sets itself is the agent editor's: AI Management
shows the version's value (what readings run with) and refuses to change it (409
``managed_by_agent_editor``). Values are compared, not keys: AI Management's form sends every
field on each save, and sending back the value it showed is no change. A setting the version
leaves blank stays AI Management's.

The value a version sets is never written into ``app_settings``: a rollback to a version that
inherits the setting brings back AI Management's own value.
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)

MANAGED = "managed_by_agent_editor"


def owned(factory: Any) -> dict[str, Any]:
    """The published version's own values of AI Management's settings, by target
    (``runtime.<field>``, ``prompt.<id>``); empty when it sets none or cannot be read."""
    from pipeline.agents.store import load_compiled

    try:
        compiled = load_compiled(factory)
    except Exception:
        logger.warning("The reading agent's published version could not be read", exc_info=True)
        return {}
    if compiled is None:
        return {}
    return {
        target: value
        for target, value in compiled.values.items()
        if target.startswith(("runtime.", "prompt."))
    }


def of_group(owned_values: dict[str, Any], group: str) -> dict[str, Any]:
    """``{"runtime.extract_model": x}`` → ``{"extract_model": x}`` for *group* runtime."""
    prefix = group + "."
    return {k[len(prefix) :]: v for k, v in owned_values.items() if k.startswith(prefix)}


def conflicts(updates: dict[str, Any], mine: dict[str, Any]) -> list[str]:
    """The fields *updates* would change although the version sets them."""
    return sorted(k for k, v in updates.items() if k in mine and v is not None and v != mine[k])


def without_owned(updates: dict[str, Any], mine: dict[str, Any]) -> dict[str, Any]:
    """*updates* less the fields the version sets (whose shown value was sent back)."""
    return {k: v for k, v in updates.items() if k not in mine}


def with_owned(effective: dict[str, Any], mine: dict[str, Any]) -> dict[str, Any]:
    """The values as readings see them."""
    return {**effective, **{k: v for k, v in mine.items() if k in effective}}


def message(fields: list[str]) -> dict[str, Any]:
    return {
        "code": MANAGED,
        "message": "The reading agent's published version sets these itself; change them in "
        "the Agent editor: " + ", ".join(fields),
        "fields": fields,
    }
