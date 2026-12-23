"""Every route of kb-api against every kind of person (kb_api/access.py).

RULES says for each route which action it takes on which space. A new route fails
test_every_route_has_a_rule until it is given one.
"""

from __future__ import annotations

import json
from typing import Any

import pytest
from fastapi.routing import iter_route_contexts

from kb_api.app import app
from kb_api.db import Space
from tests.levels_support import ORG, Levels, Person

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

SECRET = "nightingale"

# Who may do what where. Everyone else: the space does not exist (404) to those who may not
# read it, and those who may read it are told no (403).
MAY: dict[str, dict[str, set[str]]] = {
    "organisation": {
        "read": {"member", "colleague", "curator"},
        "write": {"curator"},
        "define": {"curator"},
        "curate": {"curator"},
    },
    "workspace": {
        "read": {"curator", "ws_viewer", "ws_editor", "ws_curator"},
        "write": {"curator", "ws_editor", "ws_curator"},
        "define": {"curator", "ws_curator"},
        "curate": {"curator", "ws_curator"},
        "remove": {"curator"},
    },
    # The owner is "member"; the colleague, who reads the organisation too, is not.
    "private": {
        "read": {"member"},
        "write": {"member"},
        "define": {"member"},
        "curate": set(),
        "remove": set(),
    },
}
PEOPLE = {
    # name: the roles they hold, each with the scope it is held at
    "nobody": [],
    "kb_viewer": [("kb.viewer", "platform")],
    "kb_editor": [("kb.editor", "platform")],
    "kb_admin": [("kb.admin", "platform")],
    "id_admin": [("id.admin", "platform")],
    "everything": [("kb.admin", "platform"), ("id.admin", "platform")],
    "agent": [("kb.agent", "organisation"), ("kb.agent", "workspace")],
    "member": [("kb.org_member", "organisation")],
    "colleague": [("kb.org_member", "organisation")],
    "curator": [("kb.org_curator", "organisation")],
    "ws_viewer": [("kb.ws_viewer", "workspace")],
    "ws_editor": [("kb.ws_editor", "workspace")],
    "ws_curator": [("kb.ws_curator", "workspace")],
    "outsider": [("kb.org_curator", "elsewhere")],
    # Roles at scopes they are not for.
    "odd": [
        ("kb.admin", "organisation"), ("kb.org_curator", "platform"), ("id.admin", "elsewhere"),
    ],
}

# route: (the action it takes, the status of success); "open" needs a sign-in only,
# "id_admin" pacod-id's administrators, "kb_admin" kb's, "admins" either; None: no person at
# all. "own": it decides in a way of its own, and has a test of its own below.
RULES: dict[str, tuple[str | None, int]] = {
    "GET /health": (None, 200),
    # Who they are and what kb lets them do (test_kb_api_session.py).
    "GET /v1/session": ("open", 200),
    # Who holds kb's roles: pacod-id decides, as the person (test_kb_api_members.py).
    "GET /v1/members": ("own", 200),
    "POST /v1/members/invitations": ("own", 201),
    "PUT /v1/members/{principal}": ("own", 200),
    "DELETE /v1/members/{principal}": ("own", 200),
    "DELETE /v1/members/invitations/{invitation}": ("own", 200),
    "POST /v1/members/invitations/{invitation}/resend": ("own", 200),
    "GET /v1/spaces/{space_id}/members": ("own", 200),
    "POST /v1/spaces/{space_id}/members/invitations": ("own", 201),
    "PUT /v1/spaces/{space_id}/members/{principal}": ("own", 200),
    "DELETE /v1/spaces/{space_id}/members/{principal}": ("own", 200),
    "DELETE /v1/spaces/{space_id}/members/invitations/{invitation}": ("own", 200),
    "POST /v1/spaces/{space_id}/members/invitations/{invitation}/resend": ("own", 200),
    "GET /v1/spaces": ("open", 200),
    "POST /v1/search": ("open", 200),
    "GET /v1/organisations": ("id_admin", 200),
    "POST /v1/organisations": ("id_admin", 201),
    "GET /v1/spaces/{space_id}": ("read", 200),
    "PATCH /v1/spaces/{space_id}": ("curate", 200),
    # Its curators' alone, an organisation's too (test_kb_api_policy.py).
    "PATCH /v1/spaces/{space_id}/policy": ("policy", 200),
    "DELETE /v1/spaces/{space_id}": ("remove", 202),
    "POST /v1/spaces/{space_id}/workspaces": ("workspaces", 201),
    "GET /v1/spaces/{space_id}/documents": ("read", 200),
    "POST /v1/spaces/{space_id}/documents": ("write", 202),
    "POST /v1/spaces/{space_id}/pages": ("write", 202),
    "GET /v1/documents/{document_id}": ("read", 200),
    "GET /v1/documents/{document_id}/{kind}": ("read", 200),
    "DELETE /v1/documents/{document_id}": ("write", 202),
    "POST /v1/documents/{document_id}/extract": ("write", 202),
    # The world's documents were read: none is read again (409, not_failed).
    "POST /v1/documents/{document_id}/again": ("write", 409),
    "POST /v1/spaces/{space_id}/documents/again": ("write", 202),
    "POST /v1/spaces/{space_id}/documents/erase": ("write", 202),
    "GET /v1/documents/{document_id}/suggestions": ("read", 200),
    # Whoever may change the space the document is in: test_who_sees_and_decides_what_waits.
    "POST /v1/suggestions/{suggestion_id}/{decision}": ("own", 200),
    "GET /v1/spaces/{space_id}/types": ("read", 200),
    "POST /v1/spaces/{space_id}/types": ("define", 201),
    "GET /v1/types": ("admins", 200),
    "POST /v1/types": ("id_admin", 201),
    "PUT /v1/types/{type_id}": ("define", 200),
    "DELETE /v1/types/{type_id}": ("define", 200),
    "GET /v1/spaces/{space_id}/entries": ("read", 200),
    "POST /v1/spaces/{space_id}/entries": ("write", 201),
    "POST /v1/spaces/{space_id}/import": ("write", 200),
    "GET /v1/spaces/{space_id}/export": ("define", 200),
    "POST /v1/spaces/{space_id}/import/space": ("define", 200),
    "GET /v1/entries": ("open", 200),
    "GET /v1/entries/{entry_id}": ("read", 200),
    "GET /v1/entries/{entry_id}/history": ("read", 200),
    "PUT /v1/entries/{entry_id}": ("write", 200),
    "DELETE /v1/entries/{entry_id}": ("write", 202),
    "POST /v1/spaces/{space_id}/entries/erase": ("write", 202),
    "POST /v1/entries/{entry_id}/files": ("write", 202),
    "POST /v1/entries/{entry_id}/erase-everywhere": ("own", 202),
    "POST /v1/proposals": ("own", 201),
    "GET /v1/proposals": ("own", 200),
    "GET /v1/proposals/{proposal_id}": ("own", 200),
    "DELETE /v1/proposals/{proposal_id}": ("own", 200),
    "GET /v1/proposals/{proposal_id}/files/{document_id}": ("own", 200),
    "POST /v1/proposals/{proposal_id}/approve": ("own", 200),
    "POST /v1/proposals/{proposal_id}/decline": ("own", 200),
    "GET /v1/spaces/{space_id}/leavers": ("own", 200),
    "GET /v1/leavers/{space_id}": ("own", 200),
    "POST /v1/leavers/{space_id}/recover": ("own", 200),
    "GET /v1/calendar": ("own", 200),
    "GET /v1/graph": ("own", 200),
    "GET /v1/overview": ("own", 200),
    "GET /v1/watched": ("own", 200),
    "POST /v1/entries/{entry_id}/seen": ("own", 200),
    "GET /v1/spaces/{space_id}/publications": ("read", 200),
    "POST /v1/spaces/{space_id}/publications": ("publish", 201),
    "POST /v1/spaces/{space_id}/publications/preview": ("publish", 200),
    "GET /v1/publications/{publication_id}": ("read", 200),
    "PUT /v1/publications/{publication_id}": ("publish", 200),
    "POST /v1/publications/{publication_id}/items": ("publish", 200),
    "DELETE /v1/publications/{publication_id}": ("publish", 200),
    # A private space's, and its owner's alone (test_kb_api_own_agents.py).
    "GET /v1/spaces/{space_id}/agents": ("own", 200),
    "PUT /v1/spaces/{space_id}/agents": ("own", 200),
    # No person's: AI agents' alone (test_kb_api_mcp.py).
    "GET /mcp": ("own", 405),
    "DELETE /mcp": ("own", 405),
    "POST /mcp": ("own", 200),
    "GET /v1/notices": ("own", 200),
    "DELETE /v1/notices": ("own", 200),
    # The log of what AI and agents asked and were answered: kb's administrators'.
    "GET /v1/activity": ("kb_admin", 200),
    # Every space's documents, by name: test_kb_admins_list_every_spaces_documents.
    "GET /v1/documents": ("kb_admin", 200),
    "GET /v1/activity/{run_id}": ("kb_admin", 404),
    "GET /v1/activity/{run_id}/steps/{step_id}": ("kb_admin", 404),
    # The spaces' Qdrant collections, read only (test_kb_api_vector_collections.py).
    "GET /v1/collections": ("kb_admin", 200),
    "GET /v1/collections/{collection}": ("kb_admin", 200),
    "GET /v1/collections/{collection}/points": ("kb_admin", 200),
    "GET /v1/collections/{collection}/points/{point_id}": ("kb_admin", 404),
    "POST /v1/collections/{collection}/search": ("kb_admin", 200),
    "GET /v1/collections/{collection}/export": ("kb_admin", 200),
    # No person's: the operator's tools' alone, by kb-api's operator key (test_kb_api_operator.py).
    "GET /v1/operator/spaces": (None, 200),
    "GET /v1/operator/spaces/{space_id}/documents": (None, 200),
    "POST /v1/operator/spaces/{space_id}/documents": (None, 202),
    "POST /v1/operator/spaces/{space_id}/pages": (None, 202),
    "GET /v1/operator/documents/{document_id}": (None, 200),
    "DELETE /v1/operator/documents/{document_id}": (None, 202),
}
_DOCS = {"/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"}


def test_every_route_has_a_rule(kb: Any) -> None:
    routes = {
        f"{method} {r.path}"
        for r in iter_route_contexts(app.routes)
        if r.path not in _DOCS
        for method in (r.methods or [])
    }
    assert routes == set(RULES)


class World:
    """Two organisations; in Acme a workspace; in each space, the member's own too, a document,
    a type of entry and an entry of it."""

    def __init__(self, levels: Levels) -> None:
        self.levels = levels
        self.space = {"organisation": levels.add_organisation()}
        levels.add_organisation("Bolt", "org_bolt")
        levels.person("curator", "kb.org_curator", *levels.at())
        curator = Person(levels, "usr_curator")
        path = f"/v1/spaces/{self.space['organisation']}/workspaces"
        self.space["workspace"] = curator.ok("POST", path, json={"name": "Sales"})["id"]
        scopes = {
            "platform": (),
            "organisation": levels.at(),
            "workspace": levels.at(workspace=self.space["workspace"]),
            "elsewhere": levels.at("org_bolt"),
        }
        self.people = {}
        for name, roles in PEOPLE.items():
            person = self.people[name] = levels.person(name)
            for role, scope in roles:
                if (name, role) != ("curator", "kb.org_curator"):
                    levels.give(person.sub, role, *scopes[scope])
        member = self.people["member"]
        self.space["private"] = member.private()
        self.document = {
            kind: (member if kind == "private" else curator).has(
                space, f"The {SECRET} of the {kind}.", f"{kind}.md"
            )
            for kind, space in self.space.items()
        }
        self.type, self.entry = {}, {}
        for kind, space in self.space.items():
            owner = member if kind == "private" else curator
            made = owner.makes_type(space, *FIELDS, name=f"{SECRET} {kind}")
            text = f"The {SECRET} of the {kind}."
            self.type[kind] = made
            self.entry[kind] = owner.writes(space, made, text, note=text)["id"]
        # Nobody's own space has one.
        self.publication = {"private": "pub_none"}
        for kind in ("organisation", "workspace"):
            title = f"The {SECRET}s of the {kind}"
            self.publication[kind] = curator.publishes(self.space[kind], title)
        levels.settle()
        rows = {x.id: x for x in levels.rows()}
        self.collection = {kind: rows[space].collection for kind, space in self.space.items()}


FIELDS = [
    {"key": "note", "label": "Note", "kind": "text"},
    {"key": "papers", "label": "Papers", "kind": "file"},
]


def _ask(world: World, person: Person, route: str, level: str) -> Any:
    method, path = route.split(" ", 1)
    path = path.format(
        space_id=world.space[level], document_id=world.document[level], kind="original",
        type_id=world.type[level], entry_id=world.entry[level],
        publication_id=world.publication[level], run_id="run_none", step_id=1,
        collection=world.collection[level], point_id="00000000-0000-0000-0000-000000000000",
    )  # fmt: skip
    if route.endswith("/documents") and method == "POST":
        return person.add(world.space[level], "New.", name=f"{person.sub}.md")
    if route.endswith("/files"):
        file = {"file": (f"{person.sub}.md", b"# New")}
        return person.call(method, path, files=file, data={"field": "papers"})
    body: dict[str, Any] | None = None
    if method in ("POST", "PATCH"):
        body = {"name": f"Name by {person.sub}", "query": SECRET}
        body["slug"] = person.sub.replace("usr_", "new-")
        if route.endswith("/pages"):
            body = {"url": f"https://example.com/{person.sub}"}
        if "entries" in path:
            body = {"type": world.type[level], "title": "New", "values": {"note": "x"}}
        if route.endswith("/entries/erase"):
            body = {"entries": [world.entry[level]]}
        if route.endswith("/documents/erase"):
            body = {"documents": [world.document[level]]}
        if route.endswith("/import"):
            body = {"type": world.type[level], "rows": [{"title": "One more"}]}
        if route.endswith("/import/space"):
            body = {"file": {"format": "pacod-kb space", "version": 1, "types": [], "entries": []}}
        if "types" in path:
            body = {"name": "New", "plural": "News", "fields": FIELDS}
        if route.endswith("/policy"):
            body = {"keep_history": True}
    if method == "PUT":
        body = {"version": 1, "title": "New", "values": {"note": "x"}}
        body["definition"] = {"name": "New", "plural": "News", "fields": FIELDS}
    if "publications" in path and method != "GET":
        body = {"title": f"By {person.sub}", "rule": {"whole": True}, "version": 1}
        if route.endswith("/preview"):
            body = {"rule": {"whole": True}}
        if route.endswith("/items"):
            body = {"id": world.entry[level], "how": "out"}
    return person.call(method, path, json=body)


def _expected(route: str, name: str, level: str) -> int:
    action, success = RULES[route]
    readers = MAY[level]["read"]
    id_admin = name in ("id_admin", "everything")
    if action in (None, "open"):
        return success
    if action == "id_admin":
        return success if id_admin else 403
    if action == "kb_admin":
        return success if name in ("kb_admin", "everything") else 403
    if action == "admins":
        return success if id_admin or name == "kb_admin" else 403
    if level == "organisation" and id_admin and action == "curate":
        return success  # an organisation's name is every product's
    if level == "organisation" and id_admin and action == "remove":
        return 409  # it is not empty
    if name not in readers or ("{publication_id}" in route and level == "private"):
        return 404
    if action in ("publish", "policy"):
        return success if name in MAY[level]["curate"] else 403
    if action == "workspaces":
        return success if level == "organisation" and name in MAY[level]["curate"] else 403
    if level == "organisation" and action in ("curate", "remove"):
        return 403
    return success if name in MAY[level][action] else 403


# What changes the world comes last, what removes it at the very end.
_ORDER = sorted(
    (r for r, (action, _) in RULES.items() if action not in (None, "open", "own")),
    key=lambda r: ("POST", "GET", "PATCH", "PUT", "DELETE").index(r.split(" ")[0]),
)


@pytest.fixture()
def world(levels: Levels, monkeypatch: pytest.MonkeyPatch) -> World:
    page = b"<html><title>Page</title><body><p>A web page.</p></body></html>"
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", lambda _url, **_: page)
    return World(levels)


@pytest.mark.parametrize("route", _ORDER)
def test_route(world: World, route: str) -> None:
    method = route.split(" ", 1)[0]
    once = RULES[route][0] in ("id_admin", "kb_admin", "admins")
    for level in ("organisation",) if once else tuple(MAY):
        # Those who are refused first: a removal would hide that they are.
        for name in sorted(PEOPLE, key=lambda n: _expected(route, n, level) < 300):
            expected = _expected(route, name, level)
            r = _ask(world, world.people[name], route, level)
            assert r.status_code == expected, (route, level, name, r.status_code, r.text)
            if expected >= 400:
                assert SECRET not in r.text, (route, level, name)
                assert "error" in r.json(), r.text
            if method in ("DELETE", "POST", "PUT") and expected < 300:
                if level != "organisation":
                    break  # it is done: the next one would find it gone, there or changed


def test_signed_out(world: World) -> None:
    """Every route but the health check wants a person's live token."""
    fake, client = world.levels.fake, world.levels.client
    member = world.people["member"]
    refused = {
        "none": ({}, 401),
        "nonsense": ({"Authorization": "Bearer nonsense"}, 401),
        "not bearer": ({"Authorization": "Basic YTpi"}, 401),
        "another product's": (_bearer(fake, member, aud="pacod-gw"), 401),
        "another issuer's": (_bearer(fake, member, iss="http://evil.test"), 401),
        "expired": (_bearer(fake, member, expires_in=-120), 401),
        "not an access token": (_bearer(fake, member, typ="JWT"), 401),
    }
    for route, (action, _success) in RULES.items():
        method, path = route.split(" ", 1)
        if action is None or path == "/mcp":
            continue
        for what, (headers, status) in refused.items():
            r = client.request(method, path, headers=headers, json={})
            assert r.status_code == status, (route, what, r.text)
            assert r.json()["error"]["code"] == "signed_out"


def _bearer(fake: Any, person: Person, **claims: Any) -> dict[str, str]:
    return {"Authorization": f"Bearer {fake.access_token(person.sub, person.sid, **claims)}"}


def test_an_ended_session_and_a_disabled_account(world: World) -> None:
    member, curator = world.people["member"], world.people["curator"]
    assert member.get("/v1/spaces").status_code == 200
    world.levels.heard(world.levels.fake.end_session(member.sid))
    assert member.get("/v1/spaces").status_code == 401
    world.levels.heard(world.levels.fake.disable(curator.sub))
    assert curator.get("/v1/spaces").status_code == 401


def test_a_service_is_no_person(world: World) -> None:
    import time

    import jwt

    fake = world.levels.fake
    claims = {
        "iss": "http://id.test", "sub": "svc_1", "aud": "pacod-kb", "iat": int(time.time()),
        "exp": int(time.time()) + 60, "pid_kind": "service",
    }
    headers = {"typ": "at+jwt", "kid": fake.kid}
    token = jwt.encode(claims, fake.key, algorithm="RS256", headers=headers)
    r = world.levels.client.get("/v1/spaces", headers={"Authorization": f"Bearer {token}"})
    assert (r.status_code, r.json()["error"]["code"]) == (403, "people_only")


def test_without_a_fresh_copy_of_the_roles_nobody_is_let_in(
    world: World, monkeypatch: pytest.MonkeyPatch
) -> None:
    cache = world.levels.service.identity.cache
    monkeypatch.setattr(type(cache), "feed_age", property(lambda _self: 61.0))
    assert world.people["member"].get("/v1/spaces").status_code == 503
    monkeypatch.setattr(type(cache), "feed_age", property(lambda _self: None))
    assert world.people["member"].get("/v1/spaces").status_code == 503
    assert world.levels.client.get("/health").json()["identity"] == "stale"


def test_everyone_sees_and_finds_only_their_own(world: World) -> None:
    """The tree and the search: the two routes that name no space."""
    for name, person in world.people.items():
        tree = person.tree()
        seen = set()
        for organisation in tree["organisations"]:
            parts = [organisation, *organisation["workspaces"]]
            parts += [organisation["private"]] if organisation["private"] else []
            seen |= {p["id"] for p in parts if p["may"]["read"]}
        expected = {
            space for level, space in world.space.items() if name in MAY[level]["read"]
        }
        assert seen & set(world.space.values()) == expected, name
        found = person.found(SECRET)
        for level in MAY:
            assert (f"of the {level}" in found) is (name in MAY[level]["read"]), (name, level)
        for path in ("/v1/entries", "/v1/search"):
            if path == "/v1/search":
                r = person.post(path, {"query": SECRET, "top_k": 50})
            else:
                r = person.get(path, q=SECRET)
            titles = {e["title"] for e in r.json()["entries"]}
            assert titles == {
                f"The {SECRET} of the {level}." for level in MAY if name in MAY[level]["read"]
            }, (name, path)
        seen = {x["space"] for x in person.ok("GET", "/v1/overview")["spaces"]}
        assert seen & set(world.space.values()) == expected, name
        for path in (f"/v1/graph?entry={x}" for x in world.entry.values()):
            r = person.call("GET", path)
            assert (SECRET in r.text) is (r.status_code == 200), (name, path)
        # Named outright, a space they may not read is not found.
        for level, space in world.space.items():
            r = person.post("/v1/search", {"query": SECRET, "spaces": [space]})
            status = 200 if name in MAY[level]["read"] else 404
            assert r.status_code == status, (name, level)
            for path in ("/v1/graph?", "/v1/calendar?first=2026-01-01&last=2026-12-31&"):
                r = person.call("GET", f"{path}space={space}")
                assert r.status_code == status, (name, level)
            r = person.call("GET", f"/v1/graph?entry={world.entry[level]}")
            assert r.status_code == status, (name, level)


def test_only_members_learn_that_an_organisation_is_there(world: World) -> None:
    sees_acme = {
        name
        for name, person in world.people.items()
        if ORG in [o["organisation_id"] for o in person.tree()["organisations"]]
    }
    assert sees_acme == {
        "member", "colleague", "curator", "ws_viewer", "ws_editor", "ws_curator",
        "id_admin", "everything",
    }
    # pacod-id's administrators add organisations: they see the names, and nothing in them.
    (acme,) = [
        o for o in world.people["id_admin"].tree()["organisations"] if o["organisation_id"] == ORG
    ]
    assert acme["workspaces"] == [] and acme["private"] is None and acme["documents"] is None
    assert not any(acme["may"].values())


def test_a_locked_or_vanishing_space_is_closed_to_everyone(world: World) -> None:
    for status in ("locked", "erasing"):
        with world.levels.service.db.session() as s:
            for space in s.query(Space).filter(Space.kind != "organisation"):
                space.status = status
        for name, person in world.people.items():
            for level in ("workspace", "private"):
                r = person.get(f"/v1/spaces/{world.space[level]}")
                assert r.status_code == 404, (status, name, level)
                r = person.get(f"/v1/documents/{world.document[level]}")
                assert r.status_code == 404, (status, name, level)
                r = person.get(f"/v1/entries/{world.entry[level]}")
                assert r.status_code == 404, (status, name, level)
                assert f"of the {level}" not in person.found(SECRET), (status, name)
                for r in (person.get("/v1/entries"), person.post("/v1/search", {"query": SECRET})):
                    assert f"of the {level}" not in r.text, (status, name)


def test_kb_admins_list_every_spaces_documents(world: World) -> None:
    """Other people's private spaces' too, by name and how they stand: nothing of what they
    hold, and opening one is refused as before. No file of an entry, nothing of a locked
    space."""
    curator = Person(world.levels, "usr_curator")
    file = {"file": ("papers.md", b"# Papers")}
    path = f"/v1/entries/{world.entry['workspace']}/files"
    r = curator.call("POST", path, files=file, data={"field": "papers"})
    assert r.status_code == 202, r.text
    # A title read from what it holds is what it holds.
    diary = {"file": ("diary.md", f"# The {SECRET} diary\n\nText.".encode())}
    path = f"/v1/spaces/{world.space['private']}/documents"
    r = world.people["member"].call("POST", path, files=diary)
    assert r.status_code == 202, r.text
    world.levels.settle()
    read = world.people["member"].ok("GET", f"/v1/documents/{r.json()['id']}")
    assert read["title"] == f"The {SECRET} diary"  # as its owner sees it
    for name in ("kb_admin", "everything"):
        admin = world.people[name]
        listed = admin.ok("GET", "/v1/documents")["documents"]
        rows = {d["name"]: d for d in listed}
        assert set(rows) == {"organisation.md", "workspace.md", "private.md", "diary.md"}, name
        for row in listed:  # none is theirs to read
            assert SECRET not in json.dumps(row) and row["title"] == row["name"], (name, row)
        stamps = [d["added_at"] for d in listed]
        assert stamps == sorted(stamps, reverse=True)  # newest first
        own = rows["private.md"]
        assert own["where"] == {
            "id": world.space["private"], "kind": "private", "name": "", "organisation": "Acme",
            "owner": "Member", "mine": False,
        }  # fmt: skip
        assert own["may_read"] is False and own["status"] == "ok"
        assert own["path"] == own["error"] == "" and own["read_for_entries"] is None
        assert admin.get(f"/v1/documents/{own['id']}").status_code == 404
        in_sales = rows["workspace.md"]["where"]
        assert (in_sales["kind"], in_sales["name"], in_sales["organisation"]) == (
            "workspace", "Sales", "Acme",
        )  # fmt: skip
    with world.levels.service.db.session() as s:
        for space in s.query(Space).filter(Space.kind == "private"):
            space.status = "locked"
    listed = world.people["kb_admin"].ok("GET", "/v1/documents")["documents"]
    assert "private.md" not in {d["name"] for d in listed}


# ---- routes that decide in a way of their own --------------------------------------------------


def _refused(r: Any, expected: int, *told: Any) -> None:
    assert r.status_code == expected, (*told, r.status_code, r.text)
    assert SECRET not in r.text, told


@pytest.mark.parametrize("level", ["organisation", "workspace"])
def test_who_may_propose(world: World, level: str) -> None:
    """What they wrote themselves: to a space they may read. What is in a workspace: to its
    organisation, when they may change it there."""
    insiders = {"member", "colleague"} | MAY["workspace"]["read"]
    for name, person in world.people.items():
        own = world.entry["private"] if name == "member" else ""
        if name in insiders - {"member"}:
            space = person.private()
            own = person.writes(space, person.makes_type(space, *FIELDS), "Own")["id"]
        body = {"source": own or world.entry["private"], "space": world.space[level]}
        reaches = own and (level == "organisation" or name in MAY[level]["read"])
        r = person.post("/v1/proposals", body)
        _refused(r, 201 if reaches else 404, name)
        # Nobody proposes what they may not read, wherever it would go.
        if name != "member":
            body = {"source": world.entry["private"], "space": world.space[level]}
            _refused(person.post("/v1/proposals", body), 404, name)
            body["source"] = world.document["private"]
            _refused(person.post("/v1/proposals", body), 404, name)
    for name, person in world.people.items():
        body = {"source": world.entry["workspace"], "space": world.space["organisation"]}
        r = person.post("/v1/proposals", body)
        may = MAY["workspace"]
        _refused(r, 201 if name in may["write"] else 403 if name in may["read"] else 404, name)


@pytest.mark.parametrize("level", ["organisation", "workspace"])
def test_who_may_decide(world: World, level: str) -> None:
    """Only who curates where it would go; neither its author, nor any administrator."""
    author = world.people["member"]
    if level == "workspace":
        world.levels.give(author.sub, "kb.ws_viewer",
                          *world.levels.at(workspace=world.space["workspace"]))
    made = author.ok("POST", "/v1/proposals", json={
        "source": world.document["private"], "space": world.space[level],
        "note": f"The {SECRET}",
    })  # fmt: skip
    path = f"/v1/proposals/{made['proposals'][0]}"
    file = f"{path}/files/{world.document['private']}"
    curators = MAY[level]["curate"]
    for name in sorted(world.people, key=lambda n: n in curators):
        person = world.people[name]
        waits = person.ok("GET", "/v1/proposals")["to_decide"]
        counted = sum(
            space["waiting"]
            for o in person.tree()["organisations"]
            for space in (o, *o["workspaces"])
        )
        if name in curators:
            assert len(waits) == 1 and counted == 1, name
            assert SECRET in person.call("GET", path).text
            assert person.get(file).status_code == 200
            continue
        assert waits == [] and counted == 0, name
        _refused(person.get(path), 404, name)
        _refused(person.get(file), 404, name)
        _refused(person.post(f"{path}/approve", {"revision": 1}), 404, name)
        _refused(person.post(f"{path}/decline", {}), 404, name)
        if person is not author:
            _refused(person.call("DELETE", path), 404, name)
            assert person.ok("GET", "/v1/proposals")["mine"] == []
    r = world.people["curator"].post(f"{path}/approve", {"revision": 1})
    assert r.status_code == 200, r.text
    for name, person in world.people.items():
        _refused(person.get(path), 404, name)
        _refused(person.get(file), 404, name)


def test_who_may_recover_what_someone_left(world: World) -> None:
    """Their organisation's curators alone: not they themselves, nor another organisation's
    curators, nor any administrator."""
    levels, member, private = world.levels, world.people["member"], world.space["private"]
    organisation, workspace = world.space["organisation"], world.space["workspace"]
    ids = [world.entry["private"], world.document["private"]]

    def _asks(person: Person, to: str) -> list[Any]:
        return [
            person.get(f"/v1/leavers/{private}"),
            person.post(f"/v1/leavers/{private}/recover", {"space": to, "ids": ids}),
        ]

    for name, person in world.people.items():  # while its owner is there: nobody
        for r in _asks(person, workspace):
            _refused(r, 404, name)
    levels.fake.unbind(member.sub)
    levels.give(member.sub, "kb.org_curator", *levels.at("org_bolt"))  # gone elsewhere
    levels.settle()
    for name, person in world.people.items():
        expected = 200 if name == "curator" else 403 if name == "colleague" else 404
        r = person.get(f"/v1/spaces/{organisation}/leavers")
        assert r.status_code == expected, (name, r.text)
        told = [o["leavers"] for o in person.tree()["organisations"]
                if o["organisation_id"] == ORG]
        assert told in ([], [1 if name == "curator" else 0]), (name, told)
        for space in (workspace, private):
            r = person.get(f"/v1/spaces/{space}/leavers")
            assert r.status_code in (403, 404), name
        if name != "curator":
            for r in _asks(person, workspace):
                _refused(r, 404, name)
    curator = world.people["curator"]
    (found,) = curator.ok("GET", f"/v1/spaces/{organisation}/leavers")["leavers"]
    assert (found["id"], found["person"]["name"]) == (private, "Member")
    bolts = next(x for x in levels.rows(Space) if x.organisation_id == "org_bolt")
    for nowhere in (private, curator.private(), bolts.id, "spc_no"):
        for r in _asks(curator, nowhere)[1:]:
            _refused(r, 404, nowhere)
    looked, recovered = _asks(curator, workspace)
    assert looked.status_code == 200 and recovered.json() == {"recovered": 2}
    levels.heard(levels.fake.unbind(curator.sub))
    for r in _asks(curator, workspace):
        _refused(r, 404)
