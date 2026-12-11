"""A fake pacod-id for the UI's tests, behind httpx.MockTransport, with real RS256 keys.

Adapted from pacod-id's own ``python/tests/test_client.py`` (``FakeId``). The UI's real
``Identity`` — its verifier, feed follower and clients — runs against it unchanged: the tests
install ``httpx.MockTransport(fake.handle)`` as ``app.state.id_transport``.

What it does, as pacod-id does (docs/api.md):

* ``/oidc/token``: ``authorization_code`` (PKCE S256, exact redirect URI, one use),
  ``refresh_token`` (rotation; the replaced token returns the same successor for 30 s, an
  older one is reuse: every grant of the account ends), ``client_credentials`` and token
  exchange for the admin API (``audience=pacod-id``, a 60-second ``adm_`` token);
* ``/oidc/jwks``, ``/oidc/revoke``;
* the internal API: catalogue PUT, snapshot, long-polled changes, session revocation,
  deletion confirmations, introspection of service accounts' tokens;
* the admin API through a product: a scope's members and invitations, by kb's grant rules.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import itertools
import json
import time
from collections import Counter
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote

import httpx
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from pacod_id.authz import Binding, Catalog, Manifest, Subject

ISSUER = "http://id.test"
INTERNAL_URL = "http://id-internal.test"
UI_ORIGIN = "http://testserver"
UI_CLIENT = ("pacod-kb-ui", "ui-client-secret-0123456789abcdef0123456789")
SERVICE_CLIENT = ("pacod-kb-service", "service-client-secret-0123456789abcdef0123")
REDIRECT_URI = f"{UI_ORIGIN}/kb/auth/callback"
GRACE_SECS = 30.0
_KB_YAML = Path(__file__).parent.parent / "web" / "authz" / "kb.yaml"
# pacod-id decides by the manifest kb pushes; the fake by the same file.
_RULES = Catalog([Manifest.from_yaml(_KB_YAML.read_text(encoding="utf-8"))])


def _error(status: int, code: str, message: str = "", *, oauth: bool = False) -> httpx.Response:
    if oauth:
        return httpx.Response(status, json={"error": code, "error_description": message})
    return httpx.Response(
        status, json={"error": {"type": code, "message": message, "details": {"code": code}}}
    )


class FakeId:
    def __init__(self) -> None:
        self.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.kid = "k1"
        self.seq = 1
        self.bindings: list[dict[str, Any]] = []
        self.events: list[dict[str, Any]] = []
        self.disabled: set[str] = set()
        self.deleted: set[str] = set()
        self.revoked_sids: set[str] = set()
        self.accounts: dict[str, dict[str, str]] = {}
        self.codes: dict[str, dict[str, Any]] = {}
        self.grants: dict[str, dict[str, Any]] = {}  # live refresh token -> grant
        self.spent: dict[str, tuple[str, float, dict[str, Any]]] = {}  # replaced -> successor
        self.invitations: list[dict[str, Any]] = []
        self.tokens: dict[str, str] = {}  # service accounts' live tokens -> the account
        # Organisations and kb's workspaces, by scope ("organisation:…", "kb.workspace:…").
        self.scopes: dict[str, dict[str, Any]] = {}
        self.unreachable = False  # answer nothing at all
        self.catalog: dict[str, Any] | None = None
        self.catalog_failures = 0  # refuse this many catalogue pushes first
        self.token_failures = 0  # answer this many token-endpoint calls with 503 first
        self.reuse_detected = 0
        self.sessions_revoked: list[str] = []
        self.deletions_done: list[str] = []
        self.calls: Counter[str] = Counter()  # "POST /oidc/token:refresh_token" -> count
        self.access_ttl = 300
        self.feed_wait = 0.05
        self._ids = itertools.count(1)

    # ---- for tests ------------------------------------------------------------------------

    def account(self, sub: str, email: str, name: str = "") -> None:
        self.accounts[sub] = {"email": email, "name": name or email.split("@")[0]}

    def _event(self, **event: Any) -> int:
        self.seq += 1
        self.events.append({**event, "seq": self.seq})
        return self.seq

    def bind(self, sub: str, role: str, path: tuple[str, ...] = ("platform",)) -> int:
        binding = {
            "id": f"bnd_{next(self._ids)}",
            "principal": sub,
            "role": role,
            "path": list(path),
        }
        self.bindings.append(binding)
        return self._event(kind="binding.added", principal_kind="user", source="manual", **binding)

    def service_token(self, sub: str) -> str:
        """A token of the service account *sub*."""
        token = f"pidt_{sub}{next(self._ids)}"
        self.tokens[token] = sub
        return token

    def revoke_token(self, token: str) -> int:
        sub = self.tokens.pop(token)
        return self._event(kind="credential.revoked", sub=sub)

    def unbind(self, sub: str) -> int:
        seq = self.seq
        for b in [b for b in self.bindings if b["principal"] == sub]:
            self.bindings.remove(b)
            seq = self._event(kind="binding.removed", principal_kind="user", source="manual", **b)
        return seq

    def organisation(
        self, oid: str, name: str, slug: str = "", products: tuple[str, ...] = (), **more: Any
    ) -> None:
        self.scopes[f"organisation:{oid}"] = {
            "type": "organisation",
            "id": oid,
            "slug": slug or oid,
            "display_name": name,
            "status": "active",
            "system": False,
            "products": list(products),
            "path": ["platform", f"organisation:{oid}"],
            **more,
        }

    def forget(self, sub: str) -> None:
        """Take a person's roles without an event, as one kb never heard of."""
        self.bindings = [b for b in self.bindings if b["principal"] != sub]

    def disable(self, sub: str) -> int:
        self.disabled.add(sub)
        return self._event(kind="principal.disabled", sub=sub)

    def delete(self, sub: str) -> int:
        self.deleted.add(sub)
        self.bindings = [b for b in self.bindings if b["principal"] != sub]
        return self._event(kind="principal.deleted", sub=sub, principal_kind="user")

    def end_session(self, sid: str) -> int:
        self.revoked_sids.add(sid)
        for token, grant in list(self.grants.items()):
            if grant["sid"] == sid:
                del self.grants[token]
        return self._event(kind="session.revoked", sid=sid)

    def issue_code(
        self, sub: str, challenge: str, redirect_uri: str = REDIRECT_URI, sid: str | None = None
    ) -> str:
        code = f"code_{next(self._ids)}"
        self.codes[code] = {
            "sub": sub,
            "sid": sid or f"sid_{next(self._ids)}",
            "challenge": challenge,
            "redirect_uri": redirect_uri,
        }
        return code

    def access_token(
        self,
        sub: str,
        sid: str,
        *,
        aud: str = "pacod-kb",
        iss: str = ISSUER,
        typ: str = "at+jwt",
        expires_in: int | None = None,
        client_id: str = UI_CLIENT[0],
    ) -> str:
        now = int(time.time())
        acct = self.accounts.get(sub, {})
        claims: dict[str, Any] = {
            "iss": iss,
            "sub": sub,
            "aud": aud,
            "client_id": client_id,
            "iat": now,
            "exp": now + (self.access_ttl if expires_in is None else expires_in),
            "jti": f"jti_{next(self._ids)}",
            "sid": sid,
            "pid_kind": "user",
            "scope": "openid email profile",
            "email": acct.get("email", f"{sub}@example.test"),
            "name": acct.get("name", sub),
        }
        headers = {"typ": typ, "kid": self.kid}
        return jwt.encode(claims, self.key, algorithm="RS256", headers=headers)

    def jwks(self) -> dict[str, Any]:
        jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(self.key.public_key()))
        jwk.update({"kid": self.kid, "alg": "RS256", "use": "sig"})
        return {"keys": [jwk]}

    # ---- the transport ----------------------------------------------------------------------

    async def handle(self, request: httpx.Request) -> httpx.Response:
        if self.unreachable:
            raise httpx.ConnectError("refused")
        path = request.url.path
        if path == "/oidc/jwks":
            return httpx.Response(200, json=self.jwks())
        if path == "/oidc/token":
            return await self._token(request)
        if path == "/oidc/revoke":
            form = self._form(request)
            self.grants.pop(form.get("token", ""), None)
            return httpx.Response(200)
        if path.startswith("/internal/"):
            if not request.headers.get("authorization", "").startswith("Bearer svc_"):
                return _error(401, "invalid_token")
            return await self._internal(request, path)
        if path.startswith("/admin/v1/"):
            return self._admin(request, path)
        return _error(404, "not_found")

    @staticmethod
    def _form(request: httpx.Request) -> dict[str, str]:
        return {k: v[0] for k, v in parse_qs(request.content.decode()).items()}

    @staticmethod
    def _client(request: httpx.Request) -> tuple[str, str]:
        auth = request.headers.get("authorization", "")
        if not auth.startswith("Basic "):
            return "", ""
        cid, _, secret = base64.b64decode(auth[6:]).decode().partition(":")
        return unquote(cid), unquote(secret)

    def _tokens(self, grant: dict[str, Any]) -> dict[str, Any]:
        refresh = f"pidr_{next(self._ids)}"
        self.grants[refresh] = grant
        return {
            "access_token": self.access_token(grant["sub"], grant["sid"]),
            "token_type": "Bearer",
            "expires_in": self.access_ttl,
            "refresh_token": refresh,
            "id_token": "not-checked-by-kb",
            "scope": "openid email profile",
        }

    async def _token(self, request: httpx.Request) -> httpx.Response:
        form = self._form(request)
        grant_type = form.get("grant_type", "")
        self.calls[f"token:{grant_type}"] += 1
        if self.token_failures > 0:
            self.token_failures -= 1
            return httpx.Response(503, json={"error": "temporarily_unavailable"})
        client = self._client(request)
        if client not in (UI_CLIENT, SERVICE_CLIENT):
            return _error(401, "invalid_client", oauth=True)
        if grant_type == "authorization_code":
            code = self.codes.pop(form.get("code", ""), None)
            if code is None or client != UI_CLIENT:
                return _error(400, "invalid_grant", oauth=True)
            digest = hashlib.sha256(form.get("code_verifier", "").encode()).digest()
            challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
            if challenge != code["challenge"] or form.get("redirect_uri") != code["redirect_uri"]:
                return _error(400, "invalid_grant", oauth=True)
            return httpx.Response(200, json=self._tokens({"sub": code["sub"], "sid": code["sid"]}))
        if grant_type == "refresh_token":
            await asyncio.sleep(0.02)  # long enough for concurrent refreshes to overlap
            token = form.get("refresh_token", "")
            grant = self.grants.pop(token, None)
            if grant is not None:
                answer = self._tokens(grant)
                self.spent[token] = (answer["refresh_token"], time.monotonic(), answer)
                return httpx.Response(200, json=answer)
            if token in self.spent:
                successor, rotated, answer = self.spent[token]
                if time.monotonic() - rotated <= GRACE_SECS and successor in self.grants:
                    return httpx.Response(200, json=answer)
                # Reuse: every grant of the account ends.
                self.reuse_detected += 1
                sub = self.grants.get(successor, {}).get("sub")
                for g in list(self.grants.values()):
                    if g["sub"] == sub:
                        self.end_session(g["sid"])
                return _error(400, "invalid_grant", oauth=True)
            return _error(400, "invalid_grant", oauth=True)
        if grant_type == "client_credentials" and client == SERVICE_CLIENT:
            return httpx.Response(
                200, json={"access_token": f"svc_{next(self._ids)}", "expires_in": 300}
            )
        if grant_type.endswith("token-exchange") and client == SERVICE_CLIENT:
            try:
                claims = jwt.decode(
                    form.get("subject_token", ""),
                    self.key.public_key(),
                    algorithms=["RS256"],
                    audience="pacod-kb",
                    issuer=ISSUER,
                )
            except jwt.PyJWTError:
                return _error(400, "invalid_grant", oauth=True)
            if claims["sid"] in self.revoked_sids:
                return _error(400, "invalid_grant", oauth=True)
            return httpx.Response(
                200,
                json={
                    "access_token": f"adm_{claims['sub']}_{next(self._ids)}",
                    "issued_token_type": "urn:ietf:params:oauth:token-type:access_token",
                    "token_type": "Bearer",
                },
            )
        return _error(400, "unsupported_grant_type", oauth=True)

    async def _internal(self, request: httpx.Request, path: str) -> httpx.Response:
        if path == "/internal/v1/catalog/kb" and request.method == "PUT":
            if self.catalog_failures > 0:
                self.catalog_failures -= 1
                return _error(503, "unavailable")
            self.catalog = json.loads(request.content)["manifest"]
            return httpx.Response(200, json={"version": 1, "changed": True})
        if path == "/internal/v1/authz/snapshot":
            return httpx.Response(
                200,
                json={
                    "seq": self.seq,
                    "bindings": [
                        dict(b, principal_kind="user", source="manual") for b in self.bindings
                    ],
                    "disabled": sorted(self.disabled),
                    "deleted": sorted(self.deleted - set(self.deletions_done)),
                    "revoked_sids": [{"sid": s} for s in sorted(self.revoked_sids)],
                    "scopes": list(self.scopes.values()),
                },
            )
        if path.startswith(("/internal/v1/organisations/", "/internal/v1/scopes/")):
            return self._scope(request, path)
        if path == "/internal/v1/introspect":
            self.calls["introspect"] += 1
            sub = self.tokens.get(self._form(request).get("token", ""))
            if sub is None or sub in self.disabled or sub in self.deleted:
                return httpx.Response(200, json={"active": False})
            kind = "service" if sub.startswith("svc_") else "user"
            return httpx.Response(200, json={"active": True, "sub": sub, "pid_kind": kind})
        if path == "/internal/v1/authz/changes":
            await asyncio.sleep(self.feed_wait)
            after = int(request.url.params.get("after", "0"))
            return httpx.Response(
                200, json={"seq": self.seq, "events": [e for e in self.events if e["seq"] > after]}
            )
        if path.startswith("/internal/v1/sessions/") and path.endswith("/revoke"):
            sid = unquote(path.split("/")[4])
            self.sessions_revoked.append(sid)
            self.end_session(sid)
            return httpx.Response(204)
        if path.startswith("/internal/v1/deletions/") and path.endswith("/done"):
            self.deletions_done.append(unquote(path.split("/")[4]))
            return httpx.Response(204)
        return _error(404, "not_found")

    def _scope(self, request: httpx.Request, path: str) -> httpx.Response:
        """Organisations and kb's workspaces (docs/api.md 4.4)."""
        self.calls[f"{request.method} {path}"] += 1
        parts = path.split("/")  # ['', 'internal', 'v1', 'organisations'|'scopes', …]
        if parts[3] == "organisations":
            scope = f"organisation:{unquote(parts[4])}"
        elif self.catalog is None:
            return _error(409, "catalog_missing")
        else:
            scope = f"{parts[4]}:{unquote(parts[5])}"
        if request.method == "DELETE":
            for name in [n for n, x in self.scopes.items() if scope in x["path"]]:
                if parts[3] == "organisations" and name == scope:
                    # Without naming itself a product takes it from all of them.
                    leaves = request.url.params.get("product")
                    products = self.scopes[name]["products"]
                    self.scopes[name]["products"] = [x for x in products if x != leaves and leaves]
                    if self.scopes[name]["products"]:
                        continue  # another product keeps it
                del self.scopes[name]
            # kb's roles there and below go.
            for b in [b for b in self.bindings if scope in b["path"]]:
                self.bindings.remove(b)
                self._event(kind="binding.removed", principal_kind="user", source="manual", **b)
            return httpx.Response(200, json={"seq": self.seq})
        body = json.loads(request.content)
        name = body.get("display_name", "")
        if parts[3] == "organisations":
            oid = scope.partition(":")[2]
            slug = body.get("slug", oid)
            if any(x.get("slug") == slug and n != scope for n, x in self.scopes.items()):
                return _error(409, "slug_taken")
            had = self.scopes.get(scope, {}).get("products", [])
            self.organisation(oid, name, slug, tuple({*had, "kb"}))
        else:
            if body["parent"] not in self.scopes:
                return _error(409, "scope_unknown")
            self.scopes[scope] = {
                "type": parts[4],
                "id": unquote(parts[5]),
                "parent": body["parent"],
                "display_name": name,
                "system": False,
                "path": [*self.scopes[body["parent"]]["path"], scope],
            }
        self._event(kind="scope.upserted", **self.scopes[scope])
        return httpx.Response(200, json={"seq": self.seq})

    # ---- the admin API, through the kb product -----------------------------------------------

    def _subject(self, sub: str) -> Subject:
        mine = [b for b in self.bindings if b["principal"] == sub]
        return Subject("user", tuple(Binding(b["role"], tuple(b["path"])) for b in mine))

    def _is_id_admin(self, sub: str) -> bool:
        return Binding("id.admin", ("platform",)) in self._subject(sub).bindings

    def _administers(self, sub: str, path: tuple[str, ...]) -> bool:
        return self._is_id_admin(sub) or _RULES.allowed(
            self._subject(sub), "kb.members.manage", path
        )

    def _refuses(self, sub: str, role: str, path: tuple[str, ...]) -> httpx.Response | None:
        """Why *sub* may not give or take *role* at *path*; None when they may."""
        problem = _RULES.can_grant(self._subject(sub), role, path)
        if problem is None or (problem == "not_permitted" and self._is_id_admin(sub)):
            return None
        if problem == "not_permitted":
            return _error(403, "not_allowed")
        return _error(422, problem)

    def _path_of(self, scope: str) -> tuple[str, ...] | None:
        if scope == "platform":
            return ("platform",)
        return tuple(self.scopes[scope]["path"]) if scope in self.scopes else None

    def _admin(self, request: httpx.Request, path: str) -> httpx.Response:
        auth = request.headers.get("authorization", "")
        if not auth.startswith("Bearer adm_"):
            return _error(401, "invalid_token")
        actor = auth[len("Bearer adm_") :].rsplit("_", 1)[0]
        self.calls[f"admin:{request.method} {path}"] += 1
        parts = [unquote(x) for x in path.split("/")[3:]]
        if parts[0] == "scopes" and parts[3:4] == ["members"]:
            scope = "platform" if parts[1] == "platform" else f"{parts[1]}:{parts[2]}"
            at = self._path_of(scope)
            if at is None:
                return _error(409, "scope_unknown")
            if len(parts) == 4 and request.method == "GET":
                return self._list_members(actor, scope, at)
            return self._change_member(request, actor, at, parts[4])
        if parts[0] == "invitations":
            return self._invitations(request, actor, parts[1:])
        return _error(404, "not_found")

    def _list_members(self, actor: str, scope: str, at: tuple[str, ...]) -> httpx.Response:
        # Whoever holds a role of kb's at the scope or above it sees its members.
        holds = any(
            b.role.startswith("kb.") and at[: len(b.path)] == b.path
            for b in self._subject(actor).bindings
        )
        if not holds and not self._administers(actor, at):
            return _error(403, "not_allowed")
        return httpx.Response(200, json={"scope": scope, "members": self._members(at)})

    def _change_member(
        self, request: httpx.Request, actor: str, at: tuple[str, ...], principal: str
    ) -> httpx.Response:
        below = request.method == "DELETE" and request.url.params.get("below") != "false"
        held = [
            b
            for b in self.bindings
            if b["principal"] == principal
            and b["role"].startswith("kb.")
            and (tuple(b["path"]) == at or (below and tuple(b["path"][: len(at)]) == at))
        ]
        role = None
        if request.method == "PUT":
            role = json.loads(request.content).get("role")
            if principal not in self.accounts:
                return _error(404, "principal_unknown")
        elif not held:
            return _error(404, "not_a_member")
        change = [(b["role"], tuple(b["path"])) for b in held]
        change += [(role, at)] if role else []
        for name, where in change:
            refused = self._refuses(actor, name, where)
            if refused is not None:
                return refused
        if at == ("platform",) and self._last_admin_would_go(principal, role):
            return _error(409, "last_holder")
        if role and [b["role"] for b in held] == [role]:
            return httpx.Response(200, json={"seq": None})
        seq = None
        for b in held:
            self.bindings.remove(b)
            seq = self._event(kind="binding.removed", principal_kind="user", source="manual", **b)
        if role:
            seq = self.bind(principal, role, at)
        return httpx.Response(200, json={"seq": seq})

    def _invitations(
        self, request: httpx.Request, actor: str, parts: list[str]
    ) -> httpx.Response:
        if not parts and request.method == "GET":
            scope = request.url.params.get("scope", "")
            at = self._path_of(scope)
            if at is None or not self._administers(actor, at):
                return _error(403, "not_allowed")
            below = request.url.params.get("below") != "false"
            shown = []
            for i in self.invitations:
                there = self._path_of(i["scope"]) or ()
                if there == at or (below and there[: len(at)] == at):
                    shown.append(i)
            return httpx.Response(200, json={"invitations": shown})
        if not parts and request.method == "POST":
            body = json.loads(request.content)
            at = self._path_of(body["scope"])
            if at is None:
                return _error(409, "scope_unknown")
            refused = self._refuses(actor, body["role"], at)
            if refused is not None:
                return refused
            if "@" not in body.get("email", ""):
                return _error(422, "bad_email")
            pending = [(i["email"], i["scope"]) for i in self.invitations]
            if (body["email"], body["scope"]) in pending:
                return _error(409, "invitation_exists")
            inv = {
                "id": f"inv_{next(self._ids)}",
                "email": body["email"],
                "role": body["role"],
                "scope": body["scope"],
                "emailed": body.get("deliver", "email") == "email",
                "expired": False,
            }
            self.invitations.append(inv)
            answer = dict(inv)
            if not inv["emailed"]:
                answer["link"] = f"{ISSUER}/invite?token=tok_{inv['id']}"
            return httpx.Response(201, json=answer)
        match = [i for i in self.invitations if i["id"] == parts[0]]
        at = self._path_of(match[0]["scope"]) if match else None
        if at is None or self._refuses(actor, match[0]["role"], at) is not None:
            return _error(404, "not_found")
        if request.method == "DELETE":
            self.invitations.remove(match[0])
            return httpx.Response(204)
        if parts[1:] == ["resend"]:
            return httpx.Response(200, json=match[0])
        return _error(404, "not_found")

    def _members(self, at: tuple[str, ...]) -> list[dict[str, Any]]:
        """Who holds a role of kb's at the scope or below it, or above it but for the platform."""
        here: dict[str, list[dict[str, Any]]] = {}
        for b in self.bindings:
            path = tuple(b["path"])
            inherited = len(path) < len(at) and at[: len(path)] == path
            if not b["role"].startswith("kb.") or (inherited and path == ("platform",)):
                continue
            if inherited or path[: len(at)] == at:
                here.setdefault(b["principal"], []).append(
                    {
                        "binding": b["id"],
                        "role": b["role"],
                        "scope": path[-1],
                        "inherited": inherited,
                    }
                )
        return [
            {
                "principal": sub,
                "principal_kind": "user" if sub.startswith("usr_") else "service",
                "email": self.accounts.get(sub, {}).get("email", ""),
                "name": self.accounts.get(sub, {}).get("name", ""),
                "status": "disabled" if sub in self.disabled else "active",
                "roles": here[sub],
            }
            for sub in sorted(here)
        ]

    def _last_admin_would_go(self, principal: str, new_role: str | None) -> bool:
        admins = {b["principal"] for b in self.bindings if b["role"] == "kb.admin"}
        return admins == {principal} and new_role != "kb.admin"
