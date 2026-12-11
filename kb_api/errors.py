"""What kb-api refuses, and how it says so: ``{"error": {"code", "message"}}``.

``code`` is for programs (kb-ui words some of them itself), ``message`` for people. What is wrong
with single fields of a form comes with it as ``fields``: key -> message.
"""

from __future__ import annotations


class Refused(Exception):  # noqa: N818 - an answer, not a fault
    """A request that is answered with *status*, *code* and a sentence for the person."""

    def __init__(
        self, status: int, code: str, message: str, fields: dict[str, str] | None = None
    ) -> None:
        super().__init__(f"{status} {code}: {message}")
        self.status, self.code, self.message = status, code, message
        self.fields = fields


def not_found() -> Refused:
    """Also the answer for what exists but the person may not know of."""
    return Refused(404, "not_found", "There is nothing here that you can see.")


def not_allowed() -> Refused:
    return Refused(403, "not_allowed", "Your role here does not allow this.")


def unavailable(what: str) -> Refused:
    return Refused(503, "unavailable", f"{what} cannot be reached. Try again in a moment.")
