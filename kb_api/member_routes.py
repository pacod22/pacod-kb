"""kb-api's routes for who holds which of kb's roles, and invitations (kb_api/members.py):
the platform's under /v1/members, an organisation's or a workspace's under its space."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter
from pacod_id.client import ApiError
from pydantic import BaseModel, Field

from kb_api import members
from kb_api.asking import Asking, Asks
from kb_api.db import Space
from kb_api.errors import Refused

router = APIRouter(prefix="/v1")


class Inviting(BaseModel):
    email: Annotated[str, Field(max_length=320)] = ""
    role: Annotated[str, Field(max_length=100)] = ""
    # A link to hand over, instead of pacod-id's mail: answered once, as ``link``.
    link: bool = False


class Giving(BaseModel):
    role: Annotated[str, Field(max_length=100)] = ""


async def _ask(ask: Asking, method: str, path: str, **kwargs: Any) -> Any:
    """pacod-id's admin API, as the person."""
    try:
        return await ask.kb.identity.admin(method, path, ask.caller, **kwargs)
    except ApiError as exc:
        raise members.refusal(exc) from exc


async def _changed(ask: Asking, answer: Any) -> None:
    """Until kb-api knows of the change too."""
    await ask.kb.identity.wait_for((answer or {}).get("seq"))


async def _invite(ask: Asking, body: Inviting, role: str, scope: str, where: str) -> Any:
    sent = {
        "email": body.email.strip(),
        "role": role,
        "scope": scope,
        "deliver": "link" if body.link else "email",
        # The words of pacod-id's mail.
        "labels": {"role": members.label(role), "scope": where},
    }
    answer = await _ask(ask, "POST", "/invitations", json=sent) or {}
    return {"invitation": members.invitation(answer), "link": answer.get("link")}


# ---- the platform: kb's shared projects --------------------------------------------------------


@router.get("/members")
async def list_members(ask: Asks) -> dict[str, Any]:
    """Who holds kb's roles at the platform, who is invited to one, and which roles the person
    may give. kb's administrators'."""
    members.manages(ask.access)
    listed = await _ask(ask, "GET", members.PLATFORM_MEMBERS) or {}
    # Who is invited to an organisation or workspace is its curators' business.
    params = {"scope": "platform", "below": "false"}
    invited = await _ask(ask, "GET", "/invitations", params=params) or {}
    return {
        "members": members.of_the_platform(listed.get("members", []), ask.caller.sub),
        "invitations": [members.invitation(i) for i in invited.get("invitations", [])],
        "roles": members.shown_roles("platform"),
        "grantable": ask.kb.identity.grantable(ask.caller.sub),
    }


def _platform_role(ask: Asking, role: str) -> str:
    given = members.role_of("platform", role)
    if role not in ask.kb.identity.grantable(ask.caller.sub):
        raise Refused(403, "not_allowed", "You may not make this change.")
    return given


@router.post("/members/invitations", status_code=201)
async def invite_member(body: Inviting, ask: Asks) -> dict[str, Any]:
    members.manages(ask.access)
    role = _platform_role(ask, body.role)
    answer: dict[str, Any] = await _invite(ask, body, role, "platform", "pacod-kb")
    return answer


def _not_yourself(ask: Asking, principal: str, what: str) -> str:
    members.checked(principal)
    if principal == ask.caller.sub:
        raise Refused(409, "yourself", f"You cannot {what} yourself.")
    return principal


@router.put("/members/{principal}")
async def give_role(principal: str, body: Giving, ask: Asks) -> dict[str, Any]:
    members.manages(ask.access)
    _not_yourself(ask, principal, "change the role of")
    role = _platform_role(ask, body.role)
    path = f"{members.PLATFORM_MEMBERS}/{principal}"
    await _changed(ask, await _ask(ask, "PUT", path, json={"role": role}))
    return {"principal": principal, "role": body.role}


@router.delete("/members/{principal}")
async def take_role(principal: str, ask: Asks) -> dict[str, Any]:
    """Take their role at the platform; those in organisations and workspaces stay."""
    members.manages(ask.access)
    _not_yourself(ask, principal, "remove")
    path = f"{members.PLATFORM_MEMBERS}/{principal}"
    await _changed(ask, await _ask(ask, "DELETE", path, params={"below": "false"}))
    return {"principal": principal, "role": None}


@router.delete("/members/invitations/{invitation}")
async def revoke_invitation(invitation: str, ask: Asks) -> dict[str, Any]:
    members.manages(ask.access)
    await _ask(ask, "DELETE", f"/invitations/{members.checked(invitation)}")
    return {"revoked": invitation}


@router.post("/members/invitations/{invitation}/resend")
async def resend_invitation(invitation: str, ask: Asks) -> dict[str, Any]:
    members.manages(ask.access)
    path = f"/invitations/{members.checked(invitation)}/resend"
    return {"invitation": members.invitation(await _ask(ask, "POST", path, json={}) or {})}


# ---- organisations and workspaces -------------------------------------------------------------


async def _space(ask: Asking, space_id: str) -> Space:
    space: Space = await ask.kb.db.run(lambda s: members.space_of(s, ask.access, space_id))
    return space


@router.get("/spaces/{space_id}/members")
async def list_space_members(space_id: str, ask: Asks) -> dict[str, Any]:
    """Who holds a role in the space, or reaches it from its organisation, and who is invited:
    for its curators, and an organisation's for pacod-id's administrators too.

    ``may_change_own``: whether the person may change their own role here (pacod-id's
    administrators, who can always undo it); ``can_become_curator``: whether they may name
    themselves the organisation's curator (``PUT`` their own role ``org_curator``)."""
    space = await _space(ask, space_id)
    scope = members.scope_of(space)
    listed = await _ask(ask, "GET", members.members_path(scope)) or {}
    invited = await _ask(ask, "GET", "/invitations", params={"scope": scope, "below": "false"})
    shown = members.of_the_space(listed.get("members", []), scope, ask.caller.sub)
    id_admin = ask.access.id_admin
    return {
        "members": shown,
        "invitations": [members.invitation(i) for i in (invited or {}).get("invitations", [])],
        "roles": members.shown_roles(space.kind),
        "may_change_own": id_admin,
        "can_become_curator": id_admin
        and space.kind == "organisation"
        and not any(m["me"] and m["role"] == "org_curator" for m in shown),
    }


@router.post("/spaces/{space_id}/members/invitations", status_code=201)
async def invite_to_space(space_id: str, body: Inviting, ask: Asks) -> dict[str, Any]:
    space = await _space(ask, space_id)
    role = members.role_of(space.kind, body.role)
    answer: dict[str, Any] = await _invite(ask, body, role, members.scope_of(space), space.name)
    return answer


@router.put("/spaces/{space_id}/members/{principal}")
async def give_space_role(space_id: str, principal: str, body: Giving, ask: Asks) -> dict[str, Any]:
    space = await _space(ask, space_id)
    path = members.members_path(members.scope_of(space), members.target(ask.access, principal))
    role = members.role_of(space.kind, body.role)
    await _changed(ask, await _ask(ask, "PUT", path, json={"role": role}))
    return {"principal": principal, "role": body.role}


@router.delete("/spaces/{space_id}/members/{principal}")
async def take_space_role(space_id: str, principal: str, ask: Asks) -> dict[str, Any]:
    """Take their role here; out of an organisation, those in its workspaces too."""
    space = await _space(ask, space_id)
    path = members.members_path(members.scope_of(space), members.target(ask.access, principal))
    await _changed(ask, await _ask(ask, "DELETE", path, params={"below": "true"}))
    return {"principal": principal, "role": None}


@router.delete("/spaces/{space_id}/members/invitations/{invitation}")
async def revoke_space_invitation(space_id: str, invitation: str, ask: Asks) -> dict[str, Any]:
    await _space(ask, space_id)
    await _ask(ask, "DELETE", f"/invitations/{members.checked(invitation)}")
    return {"revoked": invitation}


@router.post("/spaces/{space_id}/members/invitations/{invitation}/resend")
async def resend_space_invitation(space_id: str, invitation: str, ask: Asks) -> dict[str, Any]:
    await _space(ask, space_id)
    path = f"/invitations/{members.checked(invitation)}/resend"
    return {"invitation": members.invitation(await _ask(ask, "POST", path, json={}) or {})}
