"""The Python kb-ui's routes and who may use each, for the SvelteKit UI that replaces it (ui/).

ui/src/lib/gates.ts decides who may use the new UI's paths, and its test holds it to this list:
what web/'s FastAPI dependencies say (web/auth.py's require_person, require_write and
require_role). ui/PARITY.md lists the same routes by the phase that ports them.

    uv run python -m scripts.web_routes    write ui/src/lib/web-routes.json (make web-routes)

tests/test_web_routes_file.py fails when the file is not what web/ says. web/ goes at the switch
(the port's Phase 7); the file stays, as the record of what it allowed.

Each route's ``gate``, what its router and its own dependencies ask:

- ``open``: anyone (signing in, the health check);
- ``person``: anyone with access to kb, a role in an organisation or a workspace being enough;
- ``write``: a kb role; for a change (any method but GET, save the read-only searches), editor;
- ``write-admin``: as ``write``, and the route itself asks for admin;
- ``admin``: kb's administrators.

and ``needs``, what the new UI's gate asks before any route runs, by area: ``open``, ``person``,
``viewer``, ``editor`` or ``admin``. A ``write-admin`` route needs only its area's (``viewer`` or
``editor``) there, and asks for admin itself.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
FILE = ROOT / "ui" / "src" / "lib" / "web-routes.json"


def _needs(dependant: Any, found: set[str]) -> set[str]:
    """What the route's dependencies, and theirs, ask of the person."""
    from web import auth

    for dep in dependant.dependencies:
        call = dep.call
        if call is auth.require_person:
            found.add("person")
        elif call is auth.require_user:
            found.add("role")
        elif call is auth.require_write:
            found.add("write")
        elif getattr(call, "__qualname__", "") == "require_role.<locals>._dep":
            (cell,) = [c for c in call.__closure__ or () if isinstance(c.cell_contents, str)]
            found.add(cell.cell_contents)
        _needs(dep, found)
    return found


def _need(gate: str, method: str, path: str) -> str:
    from web.auth import _READ_ONLY_POST_ROUTES, _SAFE_METHODS

    if gate in ("open", "person", "admin"):
        return gate
    reads = method in _SAFE_METHODS or path in _READ_ONLY_POST_ROUTES
    return "viewer" if reads else "editor"


_GATES = {
    frozenset(): "open",
    frozenset({"person"}): "person",
    frozenset({"role", "write"}): "write",
    frozenset({"role", "write", "admin"}): "write-admin",
    frozenset({"role", "admin"}): "admin",
}


def routes() -> list[dict[str, str]]:
    """Each route and method, in the order the app matches them."""
    from fastapi.routing import iter_route_contexts

    from web.app import app

    rows = []
    for route in iter_route_contexts(app.routes):
        if route.endpoint is None:  # the static files' mount
            continue
        module = route.endpoint.__module__
        if module.startswith("fastapi."):  # its own /docs and /openapi.json
            continue
        effective: Any = route._effective_route  # an APIRoute's, with its router's
        needs = frozenset(_needs(effective.dependant, set()))
        if needs not in _GATES:
            raise ValueError(f"{route.path}: no gate for {sorted(needs)}")
        router = module.removeprefix("web.routers.").removeprefix("web.")
        gate, path = _GATES[needs], str(route.path)
        for method in sorted((route.methods or set()) - {"HEAD"}):
            need = _need(gate, method, path)
            rows.append(
                {"method": method, "path": path, "router": router, "gate": gate, "needs": need}
            )
    return rows


def text() -> str:
    """One route a line, so that a change shows as one."""
    lines = ",\n".join(f"  {json.dumps(row, ensure_ascii=False)}" for row in routes())
    return f"[\n{lines}\n]\n"


def main() -> None:
    before = FILE.read_text(encoding="utf-8") if FILE.exists() else None
    after = text()
    if before != after:
        FILE.write_text(after, encoding="utf-8")
    print(f"{FILE.relative_to(ROOT)}: {'unchanged' if before == after else 'written'}")


if __name__ == "__main__":
    main()
