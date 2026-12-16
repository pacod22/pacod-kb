"""Who holds which of kb's roles, through kb-api: pacod-id's admin API, as the person asking
(kb_api/members.py, kb_api/member_routes.py)."""

from __future__ import annotations

from typing import Any

import httpx
import pytest

from tests.levels_support import Levels, Person

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

EXCHANGE = "token:urn:ietf:params:oauth:grant-type:token-exchange"


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def member(levels: Levels, acme: str) -> Person:
    return levels.person("member", "kb.org_member", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def boss(levels: Levels) -> Person:
    return levels.person("boss", "kb.admin")


def _refused(r: httpx.Response, status: int, code: str, *told: str) -> None:
    assert (r.status_code, r.json()["error"]["code"]) == (status, code), r.text
    for words in told:
        assert words in r.json()["error"]["message"], r.text


def _roles(levels: Levels, sub: str) -> list[str]:
    return [b["role"] for b in levels.fake.bindings if b["principal"] == sub]


# ---- the platform ------------------------------------------------------------------------------


def test_only_kb_admins_manage_kbs_members(levels: Levels, curator: Person) -> None:
    editor = levels.person("editor", "kb.editor")
    for person in (editor, curator):  # a curator manages members, but of the organisation
        _refused(person.get("/v1/members"), 403, "not_allowed")
        body = {"email": "a@example.test", "role": "viewer"}
        _refused(person.call("POST", "/v1/members/invitations", json=body), 403, "not_allowed")
    assert levels.fake.calls[EXCHANGE] == 0
    assert levels.fake.invitations == []


def test_members_are_listed_with_their_kb_role(levels: Levels, boss: Person) -> None:
    ed = levels.person("ed", "kb.editor")
    org = levels.at("o1")
    # A role in an organisation is no role in the knowledge base.
    only = levels.person("orgonly", "kb.org_curator", *org)
    levels.give(only.sub, "kb.ws_viewer", *org, "kb.workspace:w1")
    both = levels.person("both", "kb.viewer")
    levels.give(both.sub, "kb.org_member", *org)
    said = boss.ok("GET", "/v1/members")
    shown = {m["email"]: m for m in said["members"]}
    assert set(shown) == {"boss@example.test", "ed@example.test", "both@example.test"}
    assert shown["ed@example.test"] == {
        "principal": ed.sub, "name": "Ed", "email": "ed@example.test", "status": "active",
        "me": False, "role": "editor", "label": "Editor",
    }  # fmt: skip
    assert (shown["both@example.test"]["role"], shown["boss@example.test"]["me"]) == (
        "viewer",
        True,
    )
    assert said["grantable"] == ["viewer", "editor", "admin"]
    assert [r["role"] for r in said["roles"]] == ["viewer", "editor", "admin"]
    assert levels.fake.calls[EXCHANGE] == 1  # one admin token for both of pacod-id's lists


def test_an_organisations_invitations_are_not_the_platforms(levels: Levels, boss: Person) -> None:
    levels.fake.organisation("o1", "Acme")
    levels.fake.invitations.append(
        {
            "id": "inv_1", "email": "secret@example.test", "role": "kb.org_member",
            "scope": "organisation:o1", "emailed": True, "expired": False,
        }
    )  # fmt: skip
    assert boss.ok("GET", "/v1/members")["invitations"] == []


def test_invite_by_mail_and_by_link(levels: Levels, boss: Person) -> None:
    body = {"email": " new@example.test ", "role": "editor"}
    made = boss.ok("POST", "/v1/members/invitations", json=body)
    assert made["link"] is None
    assert (made["invitation"]["email"], made["invitation"]["role"]) == (
        "new@example.test",
        "editor",
    )
    (sent,) = levels.fake.invitations
    assert (sent["role"], sent["scope"], sent["emailed"]) == ("kb.editor", "platform", True)

    body = {"email": "link@example.test", "role": "viewer", "link": True}
    assert "/invite?token=" in boss.ok("POST", "/v1/members/invitations", json=body)["link"]

    again = boss.call(
        "POST", "/v1/members/invitations", json={"email": "new@example.test", "role": "viewer"}
    )
    _refused(again, 409, "invitation_exists", "already pending")
    listed = boss.ok("GET", "/v1/members")["invitations"]
    assert sorted(i["email"] for i in listed) == ["link@example.test", "new@example.test"]


@pytest.mark.parametrize("role", ["", "superuser", "agent", "kb.viewer", "org_member"])
def test_only_the_platforms_roles_are_given_there(levels: Levels, boss: Person, role: str) -> None:
    ed = levels.person("ed", "kb.editor")
    before = list(levels.fake.bindings)
    body = {"email": "x@example.test", "role": role}
    _refused(boss.call("POST", "/v1/members/invitations", json=body), 422, "bad_role")
    _refused(boss.call("PUT", f"/v1/members/{ed.sub}", json=body), 422, "bad_role")
    assert levels.fake.bindings == before and levels.fake.invitations == []


def test_change_a_role_and_take_it(levels: Levels, boss: Person) -> None:
    ed = levels.person("ed", "kb.editor")
    assert boss.ok("PUT", f"/v1/members/{ed.sub}", json={"role": "viewer"}) == {
        "principal": ed.sub,
        "role": "viewer",
    }
    # kb-api waited for pacod-id's feed: what is asked next is decided on the change.
    assert ed.ok("GET", "/v1/session")["role"] == "viewer"
    assert boss.ok("DELETE", f"/v1/members/{ed.sub}")["role"] is None
    assert ed.ok("GET", "/v1/session")["role"] is None


def test_a_role_at_the_platform_is_taken_alone(levels: Levels, boss: Person) -> None:
    both = levels.person("both", "kb.viewer")
    levels.give(both.sub, "kb.org_member", *levels.at())
    boss.ok("DELETE", f"/v1/members/{both.sub}")
    assert _roles(levels, both.sub) == ["kb.org_member"]


def test_admins_do_not_change_or_remove_themselves(levels: Levels, boss: Person) -> None:
    put = boss.call("PUT", f"/v1/members/{boss.sub}", json={"role": "viewer"})
    _refused(put, 409, "yourself")
    _refused(boss.call("DELETE", f"/v1/members/{boss.sub}"), 409, "yourself")
    assert _roles(levels, boss.sub) == ["kb.admin"]


def test_pacod_id_refusals_are_explained(
    levels: Levels, boss: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    other = levels.person("other", "kb.admin")
    monkeypatch.setattr(levels.fake, "_last_admin_would_go", lambda *_a: True)
    r = boss.call("PUT", f"/v1/members/{other.sub}", json={"role": "editor"})
    _refused(r, 409, "last_holder", "needs another admin")


def test_a_refused_admin_token_is_exchanged_again_once(
    levels: Levels, boss: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    real, refused = levels.fake._admin, []

    def flaky(request: httpx.Request, path: str) -> httpx.Response:
        if not refused:
            refused.append(path)
            return httpx.Response(401, json={"error": {"details": {"code": "invalid_token"}}})
        return real(request, path)

    monkeypatch.setattr(levels.fake, "_admin", flaky)
    assert boss.get("/v1/members").status_code == 200
    assert levels.fake.calls[EXCHANGE] == 2


def test_pacod_id_out_of_reach_and_a_sign_in_that_just_ended(
    levels: Levels, boss: Person, monkeypatch: pytest.MonkeyPatch
) -> None:
    def down(request: httpx.Request, _path: str) -> httpx.Response:
        raise httpx.ConnectError("down", request=request)

    with monkeypatch.context() as m:
        m.setattr(levels.fake, "_admin", down)
        _refused(boss.get("/v1/members"), 503, "unavailable")
    # pacod-id has ended the session, and its feed has not said so yet.
    other = levels.person("other", "kb.admin")
    levels.fake.revoked_sids.add(other.sid)
    _refused(other.get("/v1/members"), 401, "signed_out")


def test_invitations_are_sent_again_and_revoked(levels: Levels, boss: Person) -> None:
    body = {"email": "gone@example.test", "role": "viewer"}
    made = boss.ok("POST", "/v1/members/invitations", json=body)["invitation"]
    path = f"/v1/members/invitations/{made['id']}"
    assert boss.ok("POST", f"{path}/resend")["invitation"]["email"] == "gone@example.test"
    assert boss.ok("DELETE", path) == {"revoked": made["id"]}
    assert levels.fake.invitations == []
    _refused(boss.call("DELETE", path), 404, "not_found", "gone")


def test_ids_are_checked(levels: Levels, boss: Person) -> None:
    for method, path in (
        ("PUT", "/v1/members/x;y"),
        ("DELETE", "/v1/members/usr_%2E%2E"),
        ("DELETE", "/v1/members/invitations/x;y"),
        ("POST", "/v1/members/invitations/inv_%2E/resend"),
    ):
        r = boss.call(method, path, json={"role": "viewer"})
        _refused(r, 404, "not_found")
    assert not any(k.startswith("admin:") for k in levels.fake.calls)


# ---- organisations and workspaces --------------------------------------------------------------


def _members(person: Person, space: str) -> dict[str, dict[str, Any]]:
    said = person.ok("GET", f"/v1/spaces/{space}/members")
    return {m["email"].split("@")[0]: m for m in said["members"]}


def test_members_of_an_organisation(
    levels: Levels, curator: Person, member: Person, sales: str, acme: str
) -> None:
    levels.person("wanda", "kb.ws_viewer", *levels.at(workspace=sales))
    levels.person("admin", "kb.admin")
    levels.fake.bind("svc_robot", "kb.agent", ("platform", *levels.at()))
    shown = _members(curator, acme)
    # kb's own roles are /v1/members'; service accounts are no members.
    assert set(shown) == {"curator", "member", "wanda"}
    assert (shown["curator"]["role"], shown["curator"]["me"]) == ("org_curator", True)
    assert (shown["wanda"]["role"], shown["wanda"]["below"]) == ("", True)
    said = curator.ok("GET", f"/v1/spaces/{acme}/members")
    assert [r["role"] for r in said["roles"]] == ["org_member", "org_curator"]
    assert (said["may_change_own"], said["can_become_curator"]) == (False, False)

    put = curator.ok("PUT", f"/v1/spaces/{acme}/members/{member.sub}", json={"role": "org_curator"})
    assert put == {"principal": member.sub, "role": "org_curator"}
    assert _roles(levels, member.sub) == ["kb.org_curator"]
    # Their own role is another curator's to change.
    body = {"role": "org_member"}
    _refused(curator.call("PUT", f"/v1/spaces/{acme}/members/{curator.sub}", json=body), 409,
             "yourself", "Another curator")  # fmt: skip
    _refused(curator.call("DELETE", f"/v1/spaces/{acme}/members/{curator.sub}"), 409, "yourself")
    # Out of the organisation, and out of its workspaces.
    curator.ok("DELETE", f"/v1/spaces/{acme}/members/usr_wanda")
    assert _roles(levels, "usr_wanda") == []


def test_only_an_administrator_of_accounts_names_themselves(
    levels: Levels, curator: Person, sales: str, acme: str
) -> None:
    body = {"role": "org_curator"}
    _refused(curator.call("PUT", f"/v1/spaces/{acme}/members/{curator.sub}", json=body), 409,
             "yourself")  # fmt: skip
    root = levels.person("root", "id.admin")
    # They need not read the organisation to name its curators, and read no workspace.
    _refused(root.get(f"/v1/spaces/{sales}/members"), 404, "not_found")
    said = root.ok("GET", f"/v1/spaces/{acme}/members")
    assert (said["may_change_own"], said["can_become_curator"]) == (True, True)
    root.ok("PUT", f"/v1/spaces/{acme}/members/{root.sub}", json=body)
    assert root.ok("GET", f"/v1/spaces/{acme}/members")["can_become_curator"] is False
    assert "curator" in _members(root, sales)  # now they read it
    # They can always undo it, and so they may.
    root.ok("DELETE", f"/v1/spaces/{acme}/members/{root.sub}")
    assert root.ok("GET", f"/v1/spaces/{acme}/members")["can_become_curator"] is True


def test_members_of_a_workspace(
    levels: Levels, curator: Person, member: Person, sales: str
) -> None:
    wanda = levels.person("wanda", "kb.ws_curator", *levels.at(workspace=sales))
    shown = _members(wanda, sales)
    # The organisation's curator and its member, neither with a role of the workspace's.
    assert [shown[n]["role"] for n in ("curator", "member", "wanda")] == ["", "", "ws_curator"]
    assert shown["curator"]["above"] == [{"role": "org_curator", "label": "Curator"}]
    levels.give(member.sub, "kb.ws_viewer", *levels.at(workspace=sales))
    shown = _members(wanda, sales)
    assert (shown["member"]["role"], shown["member"]["above"]) == (
        "ws_viewer",
        [{"role": "org_member", "label": "Member"}],
    )
    # Who reaches it through the organisation is shown, and not changed here.
    _refused(wanda.call("DELETE", f"/v1/spaces/{sales}/members/{curator.sub}"), 404, "not_a_member")
    assert _roles(levels, curator.sub) == ["kb.org_curator"]
    wanda.ok("DELETE", f"/v1/spaces/{sales}/members/{member.sub}")
    assert _roles(levels, member.sub) == ["kb.org_member"]


@pytest.mark.parametrize("role", ["", "org_curator", "agent", "admin", "kb.ws_viewer", "x"])
def test_only_a_workspaces_roles_are_given_there(
    levels: Levels, curator: Person, member: Person, sales: str, role: str
) -> None:
    before = list(levels.fake.bindings)
    body = {"role": role, "email": "jane@example.test"}
    for method, path in (
        ("PUT", f"/v1/spaces/{sales}/members/{member.sub}"),
        ("POST", f"/v1/spaces/{sales}/members/invitations"),
    ):
        _refused(curator.call(method, path, json=body), 422, "bad_role", "Choose a role.")
    assert levels.fake.bindings == before and levels.fake.invitations == []


def test_members_that_are_none(levels: Levels, curator: Person, acme: str) -> None:
    levels.fake.bind("svc_robot", "kb.agent", ("platform", *levels.at()))
    for who in ("svc_robot", "x;y", "usr_%2E%2E"):
        for method in ("PUT", "DELETE"):
            r = curator.call(
                method, f"/v1/spaces/{acme}/members/{who}", json={"role": "org_member"}
            )
            _refused(r, 404, "not_found")
    r = curator.call("PUT", f"/v1/spaces/{acme}/members/usr_stranger", json={"role": "org_member"})
    _refused(r, 404, "principal_unknown", "no such account")


def test_invitations_to_a_space(levels: Levels, curator: Person, sales: str, acme: str) -> None:
    path = f"/v1/spaces/{sales}/members/invitations"
    body = {"email": "jane@example.test", "role": "ws_viewer"}
    made = curator.ok("POST", path, json=body)
    assert (made["invitation"]["label"], made["link"]) == ("Viewer", None)
    (sent,) = levels.fake.invitations
    assert (sent["role"], sent["scope"]) == ("kb.ws_viewer", f"kb.workspace:{sales}")
    _refused(curator.call("POST", path, json=body), 409, "invitation_exists")
    # The workspace's, not the organisation's.
    assert curator.ok("GET", f"/v1/spaces/{acme}/members")["invitations"] == []
    (listed,) = curator.ok("GET", f"/v1/spaces/{sales}/members")["invitations"]
    one = f"{path}/{listed['id']}"
    assert curator.call("POST", f"{one}/accept").status_code in (404, 405)
    curator.ok("POST", f"{one}/resend")
    assert curator.ok("DELETE", one) == {"revoked": listed["id"]}
    assert levels.fake.invitations == []
    _refused(curator.call("DELETE", one), 404, "not_found")


def test_who_reaches_a_spaces_members(
    levels: Levels, curator: Person, member: Person, sales: str, acme: str
) -> None:
    outsider = levels.person("outsider")
    for person, space, status, code in (
        (member, acme, 403, "not_allowed"),  # reads it, gives no roles
        (member, sales, 404, "not_found"),  # does not read it
        (outsider, acme, 404, "not_found"),
        (member, member.private(), 403, "not_allowed"),  # nobody's members but theirs
        (curator, member.private(), 404, "not_found"),
    ):
        _refused(person.get(f"/v1/spaces/{space}/members"), status, code)
        body = {"email": "jane@example.test", "role": "ws_viewer"}
        r = person.call("POST", f"/v1/spaces/{space}/members/invitations", json=body)
        _refused(r, status, code)
    assert not any(k.startswith("admin:") for k in levels.fake.calls)


def test_pacod_id_has_the_last_word_on_roles(
    levels: Levels, curator: Person, member: Person, acme: str
) -> None:
    """kb-api may be a moment behind it."""
    levels.fake.forget(curator.sub)
    r = curator.call("PUT", f"/v1/spaces/{acme}/members/{member.sub}", json={"role": "org_curator"})
    _refused(r, 403, "not_allowed", "You may not make this change.")
