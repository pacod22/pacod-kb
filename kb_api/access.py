"""Who may do what with which space.

Roles come from pacod-id's feed and kb's rules (authz/kb.yaml); the things decided here alone
are the private space, which no role reaches, and the shared space (one of kb's shared
projects), which kb's roles at the platform reach: viewers read it, editors write in it, and
kb's administrators define its types, publish it and set its policy. Five actions:

* ``read``: see the space, what it holds and find it in searches;
* ``write``: add, replace and erase documents and entries;
* ``define``: make types of entries for it;
* ``curate``: shape the level (rename it; an organisation's: its workspaces);
* ``members``: give and take its roles (pacod-id decides; this says whether to offer it).
"""

from __future__ import annotations

from typing import Literal

from pacod_id.authz import Catalog, Subject

from kb_api.db import Space

Action = Literal["read", "write", "define", "curate", "members"]
ACTIONS: tuple[Action, ...] = ("read", "write", "define", "curate", "members")
_OWNERS_ACTIONS: tuple[Action, ...] = ("read", "write", "define")
# The rules know no "define": whoever shapes a level decides on its types.
_PERMISSIONS: dict[Action, str] = {"define": "curate"}

PLATFORM = "platform"
# What each action asks of kb's roles at the platform in a shared space: viewer, editor, admin.
_SHARED_PERMISSIONS: dict[Action, str] = {
    "read": "kb.docs.read",
    "write": "kb.docs.write",
    "define": "kb.settings.manage",
    "curate": "kb.settings.manage",
}
# A person's kb role: the first whose permission the rules allow them at the platform.
Role = Literal["admin", "editor", "viewer"]
ROLE_PERMISSIONS: tuple[tuple[Role, str], ...] = (
    ("admin", "kb.settings.manage"),
    ("editor", "kb.docs.write"),
    ("viewer", "kb.docs.read"),
)
# What kb's roles at the platform allow (tests/test_kb_api_session.py holds it to the rules).
PLATFORM_PERMISSIONS = ("kb.docs.read", "kb.docs.write", "kb.settings.manage", "kb.members.manage")


def path_of(space: Space) -> tuple[str, ...]:
    """The space's scope at pacod-id, from the platform down."""
    path = (PLATFORM, f"organisation:{space.organisation_id}")
    return path if space.kind == "organisation" else (*path, f"kb.workspace:{space.id}")


class Access:
    """What one person may do, as of now."""

    def __init__(self, catalog: Catalog, sub: str, subject: Subject) -> None:
        self._catalog, self.sub, self._subject = catalog, sub, subject

    @property
    def id_admin(self) -> bool:
        """An administrator of pacod-id, who adds organisations and names their first curator.
        (pacod-id's own roles are not in kb's rules, so the rules engine ignores them.)"""
        return any(
            b.role == "id.admin" and tuple(b.path) == (PLATFORM,) for b in self._subject.bindings
        )

    @property
    def kb_admin(self) -> bool:
        """An administrator of kb (AI Management), who reads the log of what AI and agents
        asked and were answered, the levels' too (kb_api/activity.py)."""
        return self._catalog.allowed(self._subject, "kb.settings.manage", (PLATFORM,))

    @property
    def reads_shared(self) -> bool:
        """Whether they read kb's shared projects (viewer, editor or admin)."""
        return self._catalog.allowed(self._subject, "kb.docs.read", (PLATFORM,))

    @property
    def role(self) -> Role | None:
        """``admin``, ``editor`` or ``viewer``: what they may do with kb's shared projects."""
        for role, permission in ROLE_PERMISSIONS:
            if self._catalog.allowed(self._subject, permission, (PLATFORM,)):
                return role
        return None

    @property
    def permissions(self) -> list[str]:
        """What kb allows them at the platform, of :data:`PLATFORM_PERMISSIONS`."""
        return [
            permission
            for permission in PLATFORM_PERMISSIONS
            if self._catalog.allowed(self._subject, permission, (PLATFORM,))
        ]

    @property
    def levels(self) -> bool:
        """Whether some organisation or workspace is open to them, or theirs to set up: the
        screens of the levels are for them."""
        return self.id_admin or any(
            self._catalog.allowed_somewhere(self._subject, permission)
            for permission in ("kb.org.read", "kb.workspace.read")
        )

    def member_of(self, organisation_id: str) -> bool:
        """Whether they hold a role in the organisation or one of its workspaces.

        A role at the platform does not count, and neither does ``agent``, which grants
        nothing."""
        here = Subject(
            self._subject.kind,
            tuple(
                b
                for b in self._subject.bindings
                if tuple(b.path[:2]) == (PLATFORM, f"organisation:{organisation_id}")
            ),
        )
        return any(
            self._catalog.allowed_somewhere(here, permission)
            for permission in ("kb.org.read", "kb.workspace.read")
        )

    def may(self, action: Action, space: Space) -> bool:
        if space.status != "active":
            return False
        if space.kind == "shared":
            # kb's roles at the platform; its members are nobody's to give (it has none).
            permission = _SHARED_PERMISSIONS.get(action)
            return permission is not None and self._catalog.allowed(
                self._subject, permission, (PLATFORM,)
            )
        if space.kind == "private":
            return (
                space.owner == self.sub
                and action in _OWNERS_ACTIONS
                and self.member_of(space.organisation_id)
            )
        level = "org" if space.kind == "organisation" else "workspace"
        permission = f"kb.{level}.{_PERMISSIONS.get(action, action)}"
        return self._catalog.allowed(self._subject, permission, path_of(space))

    def may_add_documents(self, space: Space) -> bool:
        """Whether they may add, replace and erase the space's documents: who may ``write``
        there."""
        return self.may("write", space)

    def may_make_workspaces(self, organisation: Space) -> bool:
        return self.may("curate", organisation)


# The operator's tools, which kb-api's operator key (KB_OPERATOR_SECRET) speaks for: the
# pipeline's CLI, its dropzone and its URL watches. Each is the actor of what it does, by a name
# of the form the pipeline takes for one (X-KB-Actor): ``op_cli``, ``op_dropzone``, ``op_watch``.
TOOLS: dict[str, str] = {
    "cli": "The operator's CLI",
    "dropzone": "The dropzone",
    "watch": "A URL watch",
}
OPERATORS: dict[str, str] = {f"op_{tool}": name for tool, name in TOOLS.items()}


class Operator(Access):
    """One of the operator's tools, by kb-api's operator key: in the shared spaces, what a kb
    administrator may do with their documents (see, add, replace, erase), and nothing anywhere
    else. It is nobody at pacod-id, so no rule is asked: what is not decided here fails, as
    the rules it has none of are never read."""

    def __init__(self, tool: str) -> None:  # no catalog, no subject: on purpose
        self.sub = f"op_{tool}"

    @property
    def id_admin(self) -> bool:
        return False

    @property
    def kb_admin(self) -> bool:
        return False  # the log of what AI and agents asked is no tool's

    @property
    def reads_shared(self) -> bool:
        return True

    @property
    def role(self) -> Role | None:
        return "admin"  # in the shared spaces: may skip the security scan, as kb's admins may

    @property
    def permissions(self) -> list[str]:
        return []

    @property
    def levels(self) -> bool:
        return False

    def member_of(self, organisation_id: str) -> bool:
        return False

    def may(self, action: Action, space: Space) -> bool:
        return space.status == "active" and space.kind == "shared" and action in ("read", "write")
