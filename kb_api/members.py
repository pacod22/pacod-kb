"""Who holds which of kb's roles, and who is invited to one: pacod-id's admin API, as the person.

kb-api exchanges the person's access token for a 60-second admin-API token through the kb
product (``Identity.admin``): pacod-id lists and changes kb's roles alone, and has the last word
on whether the person may make each change. What is checked here first only decides whether to
ask it. After a change kb-api waits until its copy of pacod-id's decisions carries it, so what
is asked next is decided on it.

Two places to hold roles: the platform's (viewer, editor, admin: kb's shared projects), for
those who manage kb's members; and an organisation's or a workspace's, for its curators, and an
organisation's for pacod-id's administrators too, who name its first curator.

What each role may do is in authz/kb.yaml; ``agent`` is for service accounts and is given
elsewhere (kb_api/agents.py).
"""

from __future__ import annotations

import logging
import re
from typing import Any

from pacod_id.client import ApiError
from sqlalchemy.orm import Session

from kb_api.access import Access, path_of
from kb_api.db import Space
from kb_api.errors import Refused, not_allowed, not_found, unavailable

logger = logging.getLogger(__name__)

# pacod-id's ids: usr_…, svc_…, inv_… (letters and digits after the prefix).
ID = re.compile(r"^[a-z]{2,4}_[A-Za-z0-9]{1,64}$")
PLATFORM_MEMBERS = "/scopes/platform/kb/members"

# (role, label, what it lets a person do), least first.
Role = tuple[str, str, str]

PLATFORM: tuple[Role, ...] = (
    ("viewer", "Viewer", "reads the shared projects: documents, searches, jobs"),
    ("editor", "Editor", "also adds and deletes documents, runs jobs and manages projects"),
    ("admin", "Admin", "also AI Management, the settings, and who holds these roles"),
)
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
_LABELS = {role: label for role, label, _ in (*PLATFORM, *ORGANISATION, *WORKSPACE)}

# What pacod-id's refusals mean to the person; its code stays the answer's.
_TOLD = {
    "last_holder": "The knowledge base needs another admin first.",
    "not_allowed": "You may not make this change.",
    "binding_exists": "They already hold that role.",
    "invitation_exists": "An invitation to this address is already pending.",
    "bad_email": "That is not an email address.",
    "principal_unknown": "pacod-id has no such account.",
    "not_a_member": "They hold no role here.",
    "email_unavailable": "This installation sends no mail: ask for a link instead.",
    "not_found": "That invitation is gone.",
    "scope_unknown": "pacod-id does not know this organisation or workspace.",
}


def label(role: str) -> str:
    return _LABELS.get(role.removeprefix("kb."), "")


def roles_of(kind: str) -> tuple[Role, ...]:
    """The roles given in a space of *kind*, or at the platform."""
    if kind == "platform":
        return PLATFORM
    return ORGANISATION if kind == "organisation" else WORKSPACE


def shown_roles(kind: str) -> list[dict[str, str]]:
    return [{"role": r, "label": label, "hint": hint} for r, label, hint in roles_of(kind)]


def role_of(kind: str, role: str) -> str:
    """*role*, when it is one given there (as pacod-id names it); 422 otherwise."""
    if role not in [r for r, _, _ in roles_of(kind)]:
        raise Refused(422, "bad_role", "Choose a role.")
    return f"kb.{role}"


def checked(an_id: str) -> str:
    if not ID.fullmatch(an_id):
        raise not_found()
    return an_id


def refusal(exc: ApiError) -> Refused:
    """What kb-api answers when pacod-id refuses or cannot be reached."""
    if exc.code in ("invalid_grant", "invalid_token"):
        # The sign-in ended a moment ago, and kb-api has not heard yet.
        return Refused(401, "signed_out", "Your sign-in has ended. Sign in again.")
    if not 400 <= exc.status < 500:
        logger.warning("pacod-id's admin API failed: %s", exc)
        return unavailable("pacod-id")
    told = _TOLD.get(exc.code) or f"pacod-id refused: {exc.message or exc.code}"
    return Refused(exc.status, exc.code, told)


# ---- the platform ------------------------------------------------------------------------------


def manages(access: Access) -> None:
    """Those who give and take kb's roles at the platform: kb's administrators."""
    if "kb.members.manage" not in access.permissions:
        raise not_allowed()


def of_the_platform(listed: list[dict[str, Any]], me: str) -> list[dict[str, Any]]:
    """Who holds one of kb's roles at the platform. pacod-id lists everyone with a role below it
    too: those who hold one only in an organisation or workspace are not among them."""
    out = []
    for m in listed:
        here = [str(r.get("role", "")) for r in m.get("roles", []) if r.get("scope") == "platform"]
        role = next((r.removeprefix("kb.") for r in here if r.startswith("kb.")), "")
        if role not in [r for r, _, _ in PLATFORM]:
            continue
        out.append({**_person(m, me), "role": role, "label": label(role)})
    return out


# ---- organisations and workspaces ------------------------------------------------------------


def space_of(s: Session, access: Access, space_id: str) -> Space:
    """The space whose members the person may see and change: its curators', and an
    organisation's for pacod-id's administrators, who need not read it. 404 for those who may
    not see it, 403 for those who may but not this."""
    space = s.get(Space, space_id)
    founder = (
        space is not None
        and space.kind == "organisation"
        and space.status == "active"
        and access.id_admin
    )
    if space is None or not (founder or access.may("read", space)):
        raise not_found()
    if not (founder or access.may("members", space)):
        raise not_allowed()
    return space


def scope_of(space: Space) -> str:
    """Where at pacod-id the roles of *space* are given."""
    return path_of(space)[-1]


def members_path(scope: str, principal: str = "") -> str:
    kind, _, scope_id = scope.partition(":")
    path = f"/scopes/{kind}/{scope_id}/members"
    return f"{path}/{principal}" if principal else path


def of_the_space(listed: list[dict[str, Any]], scope: str, me: str) -> list[dict[str, Any]]:
    """The people with a role here, or above it (not the platform's), or in a workspace below:
    the role they hold here, and those that reach here from above. Those with one here first,
    by name."""
    out = []
    for m in listed:
        if m.get("principal_kind") != "user":
            continue
        roles = m.get("roles", [])
        here = next((str(r["role"]) for r in roles if r.get("scope") == scope), "")
        above = [str(r["role"]).removeprefix("kb.") for r in roles if r.get("inherited")]
        out.append(
            {
                **_person(m, me),
                "role": here.removeprefix("kb."),
                "label": label(here),
                "above": [{"role": r, "label": label(r)} for r in above if label(r)],
                "below": any(r.get("scope") != scope and not r.get("inherited") for r in roles),
            }
        )
    out.sort(key=lambda m: (not m["role"], str(m["name"] or m["email"]).casefold()))
    return out


def target(access: Access, principal: str) -> str:
    """Whose role in a space is to change: a person, and not oneself, unless one may always
    undo it (pacod-id's administrators)."""
    if not ID.fullmatch(principal) or not principal.startswith("usr_"):
        raise not_found()
    if principal == access.sub and not access.id_admin:
        raise Refused(409, "yourself", "Another curator has to change your role.")
    return principal


# ---- both --------------------------------------------------------------------------------------


def _person(member: dict[str, Any], me: str) -> dict[str, Any]:
    return {
        "principal": str(member.get("principal", "")),
        "name": str(member.get("name") or ""),
        "email": str(member.get("email") or ""),
        "status": str(member.get("status") or "active"),
        "me": member.get("principal") == me,
    }


def invitation(found: dict[str, Any]) -> dict[str, Any]:
    role = str(found.get("role", "")).removeprefix("kb.")
    return {
        "id": str(found.get("id", "")),
        "email": str(found.get("email", "")),
        "role": role,
        "label": label(role),
        "expires_at": found.get("expires_at"),
        "expired": bool(found.get("expired")),
    }
