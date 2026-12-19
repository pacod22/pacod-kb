"""kb-api as kb's authority on who may do what: its rules pushed to pacod-id, and
``GET /v1/session``, what a screen asks first (kb_api/identity.py, kb_api/access.py)."""

from __future__ import annotations

import asyncio
from typing import Any

import httpx
import pytest
from sqlalchemy import URL

from kb_api import identity as identity_module
from kb_api.access import PLATFORM_PERMISSIONS
from kb_api.db import Person as Known
from kb_api.identity import Identity
from kb_api.settings import Settings
from tests.fake_id import INTERNAL_URL, ISSUER, SERVICE_CLIENT, FakeId
from tests.levels_support import Levels, wait_until

ALL = list(PLATFORM_PERMISSIONS)
READ = ["kb.docs.read"]
WRITE = ["kb.docs.read", "kb.docs.write"]

# name: the roles they hold, each at a scope; what /v1/session says of them.
PEOPLE: dict[str, tuple[list[tuple[str, str]], str | None, list[str], bool]] = {
    "nobody": ([], None, [], False),
    "kb_viewer": ([("kb.viewer", "platform")], "viewer", READ, False),
    "kb_editor": ([("kb.editor", "platform")], "editor", WRITE, False),
    "kb_admin": ([("kb.admin", "platform")], "admin", ALL, False),
    # Organisations are theirs to add.
    "id_admin": ([("id.admin", "platform")], None, [], True),
    "everything": ([("kb.admin", "platform"), ("id.admin", "platform")], "admin", ALL, True),
    "member": ([("kb.org_member", "organisation")], None, [], True),
    # members.manage, but at their organisation, not the platform.
    "curator": ([("kb.org_curator", "organisation")], None, [], True),
    "ws_viewer": ([("kb.ws_viewer", "workspace")], None, [], True),
    "elsewhere": ([("kb.org_curator", "elsewhere")], None, [], True),
    # A role that grants nothing.
    "agent": ([("kb.agent", "organisation")], None, [], False),
    # Roles at scopes they are not for count for nothing.
    "odd": (
        [("kb.admin", "organisation"), ("kb.org_curator", "platform"), ("id.admin", "elsewhere")],
        None,
        [],
        False,
    ),
}


def _settings() -> Settings:
    return Settings(
        database=URL.create("sqlite"),
        pipeline_url="http://pipeline.test",
        pipeline_secret="k" * 48,
        issuer=ISSUER,
        id_internal_url=INTERNAL_URL,
        id_client_id=SERVICE_CLIENT[0],
        id_client_secret=SERVICE_CLIENT[1],
    )


def test_the_rules_are_pushed_and_tried_again(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(identity_module, "CATALOG_RETRY", (0.01, 0.02))
    fake = FakeId()
    fake.catalog_failures = 2

    async def main() -> bool:
        identity = Identity(_settings(), transport=httpx.MockTransport(fake.handle))
        identity.start()
        try:
            for _ in range(300):
                if identity.catalog_pushed:
                    break
                await asyncio.sleep(0.01)
            return identity.catalog_pushed
        finally:
            await identity.stop()

    assert asyncio.run(main())
    assert fake.catalog_failures == 0
    assert fake.catalog is not None and fake.catalog["product"] == "kb"
    assert {"viewer", "editor", "admin", "org_curator", "agent"} <= set(fake.catalog["roles"])


def test_a_push_that_never_lands_ends_with_kb_api() -> None:
    fake = FakeId()
    fake.catalog_failures = 1000

    async def main() -> bool:
        identity = Identity(_settings(), transport=httpx.MockTransport(fake.handle))
        identity.start()
        await asyncio.sleep(0.05)
        await identity.stop()
        return identity.catalog_pushed

    assert asyncio.run(main()) is False


def test_the_platform_permissions_are_all_the_platform_roles_allow() -> None:
    manifest = Identity(_settings()).manifest
    allowed = {
        f"kb.{permission}"
        for role in manifest.source["roles"].values()
        if "platform" in role["at"]
        for permission in role.get("permissions", [])
    }
    assert set(PLATFORM_PERMISSIONS) == allowed


# kb-api running over the pipeline (conftest.py's levels).
on_files = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)


@on_files
def test_kb_api_pushes_its_rules_when_it_starts(levels: Levels) -> None:
    identity = levels.service.identity
    wait_until(lambda: identity.catalog_pushed)
    # The fake starts with a stand-in (levels_support.levels_running): this is kb-api's.
    assert levels.fake.catalog is not None
    assert set(levels.fake.catalog["roles"]) >= {"viewer", "editor", "admin"}


@on_files
def test_the_session_says_who_they_are_and_what_kb_lets_them_do(levels: Levels) -> None:
    acme = levels.add_organisation()
    levels.add_organisation("Bolt", "org_bolt")
    curator = levels.person("founder", "kb.org_curator", *levels.at())
    sales = levels.workspace(curator, acme)
    scopes = {
        "platform": (),
        "organisation": levels.at(),
        "workspace": levels.at(workspace=sales),
        "elsewhere": levels.at("org_bolt"),
    }
    for name, (roles, role, permissions, has_levels) in PEOPLE.items():
        person = levels.person(name)
        for held, scope in roles:
            levels.give(person.sub, held, *scopes[scope])
        said = person.ok("GET", "/v1/session")
        assert said == {
            "sub": person.sub,
            "name": name.title(),
            "email": f"{name}@example.test",
            "role": role,
            "permissions": permissions,
            "levels": has_levels,
        }, name


@on_files
def test_asking_who_one_is_leaves_no_trace(levels: Levels) -> None:
    """Everyone who signs in asks, those kb is not for too: kb-api notes nobody for it."""
    nobody, viewer = levels.person("nobody"), levels.person("reader", "kb.viewer")
    for person in (nobody, viewer):
        assert person.get("/v1/session").status_code == 200
    assert {row.sub for row in levels.rows(Known)} & {nobody.sub, viewer.sub} == set()
    viewer.ok("GET", "/v1/spaces")
    assert viewer.sub in {row.sub for row in levels.rows(Known)}


@on_files
def test_a_new_name_or_address_at_pacod_id_is_kept_at_the_next_call(levels: Levels) -> None:
    viewer = levels.person("reader", "kb.viewer")
    viewer.ok("GET", "/v1/spaces")
    levels.fake.accounts[viewer.sub].update(name="Ada Reader", email="ada@example.test")
    viewer.ok("GET", "/v1/spaces")
    (row,) = [r for r in levels.rows(Known) if r.sub == viewer.sub]
    assert (row.name, row.email) == ("Ada Reader", "ada@example.test")


def _refused(r: Any, status: int, code: str) -> None:
    assert (r.status_code, r.json()["error"]["code"]) == (status, code), r.text


@on_files
def test_an_ended_sign_in_and_an_unknown_state_are_refused(
    levels: Levels, monkeypatch: pytest.MonkeyPatch
) -> None:
    ended, disabled = levels.person("ended", "kb.viewer"), levels.person("gone", "kb.editor")
    other = levels.person("other", "kb.viewer")
    _refused(levels.client.get("/v1/session"), 401, "signed_out")
    levels.heard(levels.fake.end_session(ended.sid))
    _refused(ended.get("/v1/session"), 401, "signed_out")
    levels.heard(levels.fake.disable(disabled.sub))
    _refused(disabled.get("/v1/session"), 401, "signed_out")
    assert other.get("/v1/session").status_code == 200
    cache = levels.service.identity.cache
    monkeypatch.setattr(type(cache), "feed_age", property(lambda _self: 61.0))
    _refused(other.get("/v1/session"), 503, "unavailable")
    assert levels.client.get("/health").json()["identity"] == "stale"


def test_the_health_check_says_when_kb_api_is_not_set_up(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from fastapi.testclient import TestClient

    from kb_api.app import app

    for name in ("PIPELINE_LEVELS_SECRET", "PACOD_ID_ISSUER", "PACOD_ID_SERVICE_SECRET"):
        monkeypatch.delenv(name, raising=False)
    with TestClient(app) as client:
        r = client.get("/health")
    assert r.json() == {"status": "ok", "ready": False, "identity": "off"}
