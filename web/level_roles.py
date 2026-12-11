"""The roles of an organisation and of a workspace, as the members pages show them.

What each may do is in web/authz/kb.yaml; the role ``agent`` is for service accounts and is
given elsewhere.
"""

from __future__ import annotations

from typing import Any

# (role, label, what it lets a person do), least first.
Role = tuple[str, str, str]

ORGANISATION: tuple[Role, ...] = (
    ("org_member", "Member", "reads what is for everyone in the organisation"),
    (
        "org_curator",
        "Curator",
        "also adds, changes and approves, there and in every workspace, and manages members",
    ),
)
WORKSPACE: tuple[Role, ...] = (
    ("ws_viewer", "Viewer", "reads the workspace"),
    ("ws_editor", "Editor", "also adds, changes and deletes"),
    ("ws_curator", "Curator", "also approves, and manages the workspace's members"),
)
_LABELS = {role: label for role, label, _ in (*ORGANISATION, *WORKSPACE)}


def roles_of(kind: str) -> tuple[Role, ...]:
    return ORGANISATION if kind == "organisation" else WORKSPACE


def label(role: str) -> str:
    return _LABELS.get(role.removeprefix("kb."), "")


def scope_of(space: dict[str, Any]) -> str:
    """The scope at pacod-id where the roles of *space* (as kb-api shows it) are given."""
    if space["kind"] == "organisation":
        return f"organisation:{space['organisation_id']}"
    return f"kb.workspace:{space['id']}"
