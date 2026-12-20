"""kb-api, as the operator's tools ask it: the CLI, the dropzone and URL watches add the shared
projects' documents through kb-api's operator routes (``/v1/operator/...``, docs/levels.md),
which send them back to this pipeline with kb-api's own key. So kb-api knows each of them from
the start, keeps the space's policy for it (a new version kept as history, or not; the reading
options) and says which tool added it.

``KB_API_URL`` (default ``http://kb-api:8000``) and ``KB_OPERATOR_SECRET``, kb-api's operator key.
"""

from __future__ import annotations

import os
import time
from typing import Any

import httpx

SETTLED = ("ok", "held", "failed")  # kb-api's statuses of a document read, or not
_sleep = time.sleep  # how a wait waits (a test has kb-api's background work done instead)


class KbApiError(Exception):
    """kb-api said no (*status* 4xx: asking again will not help), or could not be asked
    (*status* 0 or 5xx: later, it may). A document kb-api is still reading or erasing is
    :attr:`busy` (409): that one, asked again later, may be taken."""

    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status, self.code, self.message = status, code, message

    @property
    def busy(self) -> bool:
        return self.status == 409 and self.code == "busy"

    @property
    def refused(self) -> bool:
        return 400 <= self.status < 500 and not self.busy


class KbApi:
    """kb-api's operator routes, for *tool*: ``cli``, ``dropzone`` or ``watch``."""

    def __init__(
        self, tool: str, url: str, key: str, *, client: httpx.Client | None = None
    ) -> None:
        self.tool, self._url = tool, url.rstrip("/")
        self._headers = {"X-KB-Operator-Key": key, "X-KB-Tool": tool}
        self._client = client or httpx.Client(timeout=60.0)

    @classmethod
    def from_env(cls, tool: str) -> KbApi:
        key = os.environ.get("KB_OPERATOR_SECRET", "").strip()
        if not key:
            raise KbApiError(
                0, "no_operator",
                "KB_OPERATOR_SECRET is not set: the CLI, the dropzone and URL watches add "
                "documents through kb-api with it (docs/levels.md)",
            )  # fmt: skip
        url = os.environ.get("KB_API_URL", "").strip() or "http://kb-api:8000"
        return cls(tool, url, key)

    def _call(self, method: str, path: str, **kwargs: Any) -> Any:
        try:
            r = self._client.request(
                method, self._url + path, headers=self._headers, **kwargs
            )
        except httpx.HTTPError as exc:
            raise KbApiError(0, "unreachable", f"kb-api cannot be reached: {exc}") from exc
        if r.status_code >= 400:
            try:
                told = r.json()["error"]
                code, message = str(told["code"]), str(told["message"])
            except (ValueError, KeyError, TypeError):
                code, message = "error", r.text[:300] or r.reason_phrase
            raise KbApiError(r.status_code, code, message)
        return r.json()

    # ---- what there is --------------------------------------------------------------------

    def spaces(self) -> list[dict[str, Any]]:
        """The shared spaces, each with its ``project`` and policy."""
        return list(self._call("GET", "/v1/operator/spaces")["spaces"])

    def space_of(self, project: str) -> dict[str, Any]:
        """The shared space of *project*: kb-api makes one for each shared project within a
        minute of its making."""
        for space in self.spaces():
            if space["project"] == project:
                return space
        raise KbApiError(
            404, "no_space",
            f"kb-api has no shared space for the project {project!r} (yet: it reads the projects "
            "every minute)",
        )  # fmt: skip

    def documents(self, space_id: str) -> list[dict[str, Any]]:
        return list(self._call("GET", f"/v1/operator/spaces/{space_id}/documents")["documents"])

    def named(self, space_id: str, name: str, path: str = "") -> dict[str, Any] | None:
        """The space's document of this name (a web page's: its address) and folders."""
        for doc in self.documents(space_id):
            if doc["name"] == name and doc.get("path", "") == path and not doc.get("entry"):
                return doc
        return None

    def document(self, document_id: str) -> dict[str, Any]:
        return dict(self._call("GET", f"/v1/operator/documents/{document_id}"))

    # ---- adding, replacing, erasing ------------------------------------------------------

    def add_file(
        self,
        space_id: str,
        name: str,
        content: bytes,
        *,
        replace: bool = False,
        replaces: str = "",
        path: str = "",
        options: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """A file into the space: kb-api has taken it (202), the pipeline reads it now.
        *replace*: one of the same name and folders becomes its earlier version; *replaces*: a
        document of the space by its id, whatever its name. *options*: the shared projects'
        reading options, where the space's policy offers them."""
        form: dict[str, str] = {"replace": "true" if replace else "false"}
        if replaces:
            form["replaces"] = replaces
        if path:
            form["path"] = path
        form.update({k: _form_value(v) for k, v in (options or {}).items() if v is not None})
        return dict(
            self._call(
                "POST", f"/v1/operator/spaces/{space_id}/documents",
                data=form, files={"file": (name, content)},
            )  # fmt: skip
        )

    def add_page(
        self,
        space_id: str,
        url: str,
        *,
        replace: bool = False,
        options: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """A web page into the space; *replace*: here already, it is read again."""
        given = {k: v for k, v in (options or {}).items() if v is not None}
        body = {"url": url, "replace": replace, **given}
        return dict(self._call("POST", f"/v1/operator/spaces/{space_id}/pages", json=body))

    def erase(self, document_id: str) -> None:
        self._call("DELETE", f"/v1/operator/documents/{document_id}")

    def wait(
        self,
        document_id: str,
        *,
        within: float = 600.0,
        every: float = 1.0,
    ) -> dict[str, Any]:
        """The document once kb-api has it read (``ok``), held for review (``held``) or failed;
        as it is after *within* seconds otherwise."""
        deadline = time.monotonic() + within
        while True:
            doc = self.document(document_id)
            if doc["status"] in SETTLED or time.monotonic() >= deadline:
                return doc
            _sleep(every)


def _form_value(value: Any) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)
