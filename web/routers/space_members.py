"""Who holds which role in an organisation or workspace: pacod-id's admin API, as the person.

pacod-id decides whether the person may see and change the roles; what kb-api says they may do
only decides whether the page is offered. Like web/routers/members.py, which is about the
platform's roles. kb-api offers the same at /v1/spaces/{id}/members (kb_api/members.py).
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Form, Request
from fastapi.responses import HTMLResponse, Response
from pacod_id.client import ApiError

from web import level_roles
from web.kb_api import KbApiError, Levels, LevelsDep, not_allowed, not_found
from web.routers.members import ID, admin_token, explain
from web.routers.spaces import Place, back, check_id, find, page

router = APIRouter(prefix="/kb/spaces/{space_id}/members")

_DONE = {
    "invited": "Invited. pacod-id mailed the invitation.",
    "changed": "The role is changed.",
    "gone": "Removed.",
    "curator": "You are a curator here now.",
    "revoked": "The invitation is revoked.",
    "resent": "The invitation was sent again.",
}


async def _place(levels: Levels, space_id: str) -> Place:
    place = await find(levels, check_id(space_id))
    if not place.has_members:
        raise not_allowed()
    return place


async def _ask(request: Request, method: str, path: str, **kwargs: Any) -> Any:
    """pacod-id's admin API as the person."""
    identity = request.app.state.identity
    return await identity.admin(method, path, await admin_token(request), **kwargs)


def _members_path(place: Place, principal: str = "") -> str:
    kind, _, scope_id = level_roles.scope_of(place.space).partition(":")
    path = f"/scopes/{kind}/{scope_id}/members"
    return f"{path}/{principal}" if principal else path


async def _wait(request: Request, answer: Any) -> None:
    """Until the UI knows of the change too."""
    await request.app.state.identity.wait_for((answer or {}).get("seq"))


def _shown(member: dict[str, Any], scope: str, me: str) -> dict[str, Any]:
    """A member as the page shows them: the role they hold here, and those from elsewhere."""
    roles = member.get("roles", [])
    here = next((r["role"] for r in roles if r["scope"] == scope), "")
    above = [level_roles.label(r["role"]) for r in roles if r.get("inherited")]
    below = any(r["scope"] != scope and not r.get("inherited") for r in roles)
    return {
        **member,
        "role": here.removeprefix("kb."),
        "above": [label for label in above if label],
        "below": below,
        "me": member.get("principal") == me,
    }


async def _render(
    request: Request,
    levels: Levels,
    place: Place,
    error: KbApiError | None = None,
    link: str | None = None,
) -> HTMLResponse:
    scope = level_roles.scope_of(place.space)
    members: list[dict[str, Any]] = []
    invitations: list[dict[str, Any]] = []
    try:
        answer = await _ask(request, "GET", _members_path(place)) or {}
        members = [
            _shown(m, scope, levels.me.sub)
            for m in answer.get("members", [])
            if m.get("principal_kind") == "user"
        ]
        params = {"scope": scope, "below": "false"}
        answer = await _ask(request, "GET", "/invitations", params=params) or {}
        invitations = [
            {**i, "label": level_roles.label(str(i.get("role", "")))}
            for i in answer.get("invitations", [])
        ]
    except ApiError as exc:
        error = error or _refusal(exc)
    # Those with a role here first, by name.
    members.sort(key=lambda m: (not m["role"], str(m["name"] or m["email"]).casefold()))
    context = {
        "place": place,
        "members": members,
        "invitations": invitations,
        "roles": level_roles.roles_of(place.kind),
        "may_change_own": place.id_admin,
        "can_become_curator": place.id_admin
        and place.kind == "organisation"
        and not any(m["me"] and m["role"] == "org_curator" for m in members),
        "link": link,
        "done": _DONE.get(request.query_params.get("done", "")),
    }
    if context["done"] is None:
        del context["done"]  # then it may be one of the spaces' pages
    return page(request, "members.html", context, error=error)


def _refusal(exc: ApiError) -> KbApiError:
    return KbApiError(exc.status or 503, exc.code, explain(exc))


@router.get("", response_class=HTMLResponse)
async def members_page(request: Request, levels: LevelsDep, space_id: str) -> HTMLResponse:
    return await _render(request, levels, await _place(levels, space_id))


def _known_role(place: Place, role: str) -> str:
    if role not in [r for r, _, _ in level_roles.roles_of(place.kind)]:
        raise KbApiError(422, "bad_role", "Choose a role.")
    return f"kb.{role}"


@router.post("/invite")
async def invite(
    request: Request,
    levels: LevelsDep,
    space_id: str,
    email: Annotated[str, Form()] = "",
    role: Annotated[str, Form()] = "",
    as_link: Annotated[str, Form()] = "",
) -> Response:
    place = await _place(levels, space_id)
    try:
        body = {
            "email": email.strip(),
            "role": _known_role(place, role),
            "scope": level_roles.scope_of(place.space),
            "deliver": "link" if as_link else "email",
            "labels": {"role": level_roles.label(role), "scope": place.title},
        }
        answer = await _ask(request, "POST", "/invitations", json=body) or {}
    except (ApiError, KbApiError) as exc:
        told = _refusal(exc) if isinstance(exc, ApiError) else exc
        return await _render(request, levels, place, told)
    if answer.get("link"):
        return await _render(request, levels, place, link=str(answer["link"]))
    return back(f"/{place.id}/members", "invited")


def _target(place: Place, levels: Levels, principal: str) -> str:
    """Whose role is to change: a person, and not oneself unless one can always undo it."""
    if not ID.fullmatch(principal) or not principal.startswith("usr_"):
        raise not_found()
    if principal == levels.me.sub and not place.id_admin:
        raise KbApiError(409, "yourself", "Another curator has to change your role.")
    return principal


@router.post("/{principal}/role")
async def change_role(
    request: Request,
    levels: LevelsDep,
    space_id: str,
    principal: str,
    role: Annotated[str, Form()] = "",
) -> Response:
    place = await _place(levels, space_id)
    try:
        path = _members_path(place, _target(place, levels, principal))
        answer = await _ask(request, "PUT", path, json={"role": _known_role(place, role)})
    except (ApiError, KbApiError) as exc:
        told = _refusal(exc) if isinstance(exc, ApiError) else exc
        return await _render(request, levels, place, told)
    await _wait(request, answer)
    return back(f"/{place.id}/members", "changed")


@router.post("/become-curator")
async def become_curator(request: Request, levels: LevelsDep, space_id: str) -> Response:
    """An administrator of pacod-id, who may name an organisation's curators, names themselves."""
    place = await _place(levels, space_id)
    if not place.id_admin or place.kind != "organisation":
        raise not_allowed()
    path = _members_path(place, levels.me.sub)
    try:
        answer = await _ask(request, "PUT", path, json={"role": "kb.org_curator"})
    except ApiError as exc:
        return await _render(request, levels, place, _refusal(exc))
    await _wait(request, answer)
    return back(f"/{place.id}/members", "curator")


@router.post("/{principal}/remove")
async def remove_member(
    request: Request, levels: LevelsDep, space_id: str, principal: str
) -> Response:
    """Take a person's role here; out of an organisation, those in its workspaces too."""
    place = await _place(levels, space_id)
    try:
        path = _members_path(place, _target(place, levels, principal))
        answer = await _ask(request, "DELETE", path, params={"below": "true"})
    except (ApiError, KbApiError) as exc:
        told = _refusal(exc) if isinstance(exc, ApiError) else exc
        return await _render(request, levels, place, told)
    await _wait(request, answer)
    return back(f"/{place.id}/members", "gone")


@router.post("/invitations/{invitation}/{what}")
async def change_invitation(
    request: Request, levels: LevelsDep, space_id: str, invitation: str, what: str
) -> Response:
    place = await _place(levels, space_id)
    if not ID.fullmatch(invitation) or what not in ("revoke", "resend"):
        raise not_found()
    path = f"/invitations/{invitation}"
    try:
        if what == "revoke":
            await _ask(request, "DELETE", path)
        else:
            await _ask(request, "POST", f"{path}/resend", json={})
    except ApiError as exc:
        return await _render(request, levels, place, _refusal(exc))
    return back(f"/{place.id}/members", "revoked" if what == "revoke" else "resent")
