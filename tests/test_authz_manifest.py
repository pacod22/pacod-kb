"""kb's manifest (web/authz/kb.yaml) through pacod-id's rules engine."""

from __future__ import annotations

from pathlib import Path

import pytest
from pacod_id.authz import Manifest, ManifestError
from pacod_id.vectors import run

_ROOT = Path(__file__).parent.parent
_MANIFEST = _ROOT / "web" / "authz" / "kb.yaml"


def _load(name: str) -> Manifest:
    if name != "kb":
        raise ManifestError("unknown", name)
    return Manifest.from_yaml(_MANIFEST.read_text(encoding="utf-8"))


_PLATFORM_ROLES = {"kb.viewer", "kb.editor", "kb.admin"}
_LEVEL_ROLES = {
    "kb.org_member": ("organisation",),
    "kb.org_curator": ("organisation",),
    "kb.ws_viewer": ("kb.workspace",),
    "kb.ws_editor": ("kb.workspace",),
    "kb.ws_curator": ("kb.workspace",),
    "kb.agent": ("organisation", "kb.workspace"),
}


def test_manifest_is_valid_and_has_no_implicit_role() -> None:
    manifest = _load("kb")
    assert manifest.product == "kb"
    assert {r.name for r in manifest.roles()} == _PLATFORM_ROLES | set(_LEVEL_ROLES)
    assert not any(r.implicit for r in manifest.roles())


def test_vectors() -> None:
    checks, failures = run(
        (Path(__file__).parent / "authz" / "kb_vectors.yaml").read_text(encoding="utf-8"), _load
    )
    assert checks >= 70
    assert failures == []


@pytest.mark.parametrize("role", sorted(_PLATFORM_ROLES))
def test_the_roles_from_before_levels_are_held_at_the_platform(role: str) -> None:
    held = _load("kb").role(role)
    assert held is not None
    assert held.at == ("platform",)


@pytest.mark.parametrize(("role", "at"), sorted(_LEVEL_ROLES.items()))
def test_a_level_role_is_never_held_at_the_platform(role: str, at: tuple[str, ...]) -> None:
    held = _load("kb").role(role)
    assert held is not None
    assert held.at == at


def test_no_admin_permission_gives_a_level_role() -> None:
    """A new level role without a grant rule of its own would fall to kb's admins."""
    manifest = _load("kb")
    for role in _LEVEL_ROLES:
        assert manifest.grant_permission(role) in ("kb.org.members", "kb.workspace.members"), role
