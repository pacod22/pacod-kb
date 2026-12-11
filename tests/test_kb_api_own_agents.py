"""A person's private space, for the AI agents that work for them (kb_api/own_agents.py), and the
gateway's statements of whom one works for (kb_api/statements.py)."""

from __future__ import annotations

import base64
import json
import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

from kb_api import statements
from kb_api.db import Audit, Publication, Space
from tests.levels_support import PG_URL, Agent, Levels, Person
from tests.test_kb_api_entries import CITY, NOTES, PAPERS, PHONE, SEE, _code
from tests.test_kb_api_sharing import _shared

pytestmark = pytest.mark.parametrize(
    "kb",
    [
        "filesystem",
        pytest.param(
            "postgres",
            marks=pytest.mark.skipif(not PG_URL, reason="KB_TEST_PG_URL is not set"),
        ),
    ],
    indirect=True,
)

SECRET = "nightingale"
MODERN = "2026-07-28"
NOT_THERE = (404, "not_found")


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(acme, CITY, NOTES, PHONE, SEE, PAPERS, name="Supplier")


@pytest.fixture()
def ada(levels: Levels, sales: str) -> Person:
    return levels.person("ada", "kb.ws_editor", *levels.at(workspace=sales))


@pytest.fixture()
def bob(levels: Levels, sales: str) -> Person:
    return levels.person("bob", "kb.ws_editor", *levels.at(workspace=sales))


@pytest.fixture()
def robot(levels: Levels, sales: str) -> Agent:
    """An agent of the workspace."""
    return levels.agent(levels.at(workspace=sales))


def _switch(person: Person, on: bool = True, space: str = "") -> None:
    space = space or person.private()
    assert person.ok("PUT", f"/v1/spaces/{space}/agents", json={"on": on}) == {}


# ---- the switch ------------------------------------------------------------------------------


def test_an_agent_reads_a_private_space_once_its_owner_lets_it(
    levels: Levels, curator: Person, sales: str, supplier: str, ada: Person, bob: Person,
    robot: Agent,
) -> None:  # fmt: skip
    curator.writes(sales, supplier, "Known to all")
    curator.publishes(sales, "Open to all")
    for person in (ada, bob):
        person.writes(person.private(), supplier, f"{SECRET} of {person.sub}")
        person.has(person.private(), f"The {SECRET}s of {person.sub} sing.", f"{person.sub}.md")
    levels.settle()
    agents = (robot, robot.working_for(ada), robot.working_for(bob))
    for agent in agents:
        assert agent.titles() == ["Known to all"]
        assert SECRET not in agent.everything(SECRET)

    _switch(ada)
    nobodys, adas, bobs = agents
    for agent in (nobodys, bobs):
        assert agent.titles() == ["Known to all"]
        assert SECRET not in agent.everything(SECRET)
    assert adas.titles() == ["Known to all", f"{SECRET} of usr_ada", "usr_ada.md"]
    said = adas.everything(SECRET)
    assert "The nightingales of usr_ada sing." in said
    assert "usr_bob" not in said

    _switch(bob)
    assert "usr_ada" not in bobs.everything(SECRET)
    assert "usr_bob" not in adas.everything(SECRET)
    assert SECRET not in nobodys.everything(SECRET)

    _switch(ada, on=False)
    assert adas.titles() == ["Known to all"]
    assert SECRET not in adas.everything(SECRET)
    assert bobs.titles() == ["Known to all", f"{SECRET} of usr_bob", "usr_bob.md"]


def test_ids_of_private_things_open_nothing(
    levels: Levels, sales: str, supplier: str, ada: Person, bob: Person, robot: Agent
) -> None:
    entry = ada.writes(ada.private(), supplier, SECRET)["id"]
    doc = ada.has(ada.private(), f"The {SECRET}.")
    levels.settle()
    _switch(ada)
    for item in (entry, doc):
        assert robot.working_for(ada).ask("get", id=item)["private"] is True
        for agent in (robot, robot.working_for(bob)):
            for tool in ("get", "related"):
                assert agent.told(tool, id=item) == f"There is nothing with the id “{item}”."
    for agent in (robot, robot.working_for(bob)):
        assert "There is no publication" in agent.told("list", publication=ada.private())
        assert "There is no category" in agent.told("list", category="Suppliers")


def test_many_people_at_once_are_not_mixed_up(
    levels: Levels, sales: str, supplier: str, robot: Agent
) -> None:
    people = [
        levels.person(f"p{n}", "kb.ws_viewer", *levels.at(workspace=sales)) for n in range(4)
    ]
    for person in people:
        person.writes(person.private(), supplier, f"Of {person.sub}")
        _switch(person)
    levels.settle()
    asked = [None, *people] * 5

    def _one(person: Person | None) -> list[str]:
        return (robot if person is None else robot.working_for(person)).titles()

    with ThreadPoolExecutor(8) as pool:
        found = list(pool.map(_one, asked))
    assert found == [[] if person is None else [f"Of {person.sub}"] for person in asked]


def test_only_its_owner_switches_it(
    levels: Levels, curator: Person, acme: str, sales: str, ada: Person, bob: Person
) -> None:
    mine = ada.private()
    root = levels.person("root", "id.admin")
    for person in (curator, bob, root):
        assert _code(person.get(f"/v1/spaces/{mine}/agents")) == NOT_THERE
        r = person.call("PUT", f"/v1/spaces/{mine}/agents", json={"on": True})
        assert _code(r) == NOT_THERE
        assert "for_agents" not in json.dumps(
            [o["private"] for o in person.tree()["organisations"] if o["private"]
             and o["private"]["id"] == mine]
        )  # fmt: skip
    # Nor is there such a thing anywhere else.
    for space in (acme, sales):
        assert _code(curator.get(f"/v1/spaces/{space}/agents")) == NOT_THERE
        r = curator.call("PUT", f"/v1/spaces/{space}/agents", json={"on": True})
        assert _code(r) == NOT_THERE
    assert not any(x.for_agents for x in levels.rows(Space))


def test_what_the_owner_is_shown(
    levels: Levels, supplier: str, ada: Person, sales: str
) -> None:
    mine = ada.private()
    empty = ada.ok("GET", f"/v1/spaces/{mine}/agents")
    assert (empty["on"], empty["possible"], empty["entries"]) == (False, True, 0)
    ada.writes(mine, supplier, "Ann")
    ada.has(mine, "A note.")
    levels.settle()
    _switch(ada)
    shown = ada.ok("GET", f"/v1/spaces/{mine}/agents")
    assert (shown["on"], shown["entries"], shown["documents"]) == (True, 1, 1)
    (kind,) = shown["types"]
    assert kind["kept_back"] == ["Notes", "Phone"]
    (org,) = ada.tree()["organisations"]
    assert org["private"]["for_agents"] is True
    assert ada.ok("GET", f"/v1/spaces/{mine}")["for_agents"] is True


def test_the_audit_log_says_when_it_was_switched(
    levels: Levels, ada: Person, sales: str
) -> None:
    mine = ada.private()
    for on in (True, True, False, False, True):
        _switch(ada, on)
    said = [(a.actor, a.action) for a in levels.rows(Audit) if a.space_id == mine]
    assert said == [
        ("usr_ada", "space.agents_on"),
        ("usr_ada", "space.agents_off"),
        ("usr_ada", "space.agents_on"),
    ]
    # And no publication came of it.
    assert levels.rows(Publication) == []
    assert ada.ok("GET", f"/v1/spaces/{mine}/publications")["publications"] == []


# ---- what an agent gets ----------------------------------------------------------------------


def test_fields_for_people_stay_with_them(
    levels: Levels, supplier: str, ada: Person, sales: str, robot: Agent
) -> None:
    mine = ada.private()
    ann = ada.writes(mine, supplier, "Ann", city="Oslo", notes=f"A {SECRET}", phone="555 0199")
    levels.settle()
    _switch(ada)
    agent = robot.working_for(ada)
    assert agent.ask("get", id=ann["id"])["fields"] == {"City": "Oslo"}
    said = agent.everything(SECRET)
    assert SECRET not in said
    assert "0199" not in said
    assert "Notes" not in said
    assert agent.ask("list", words=SECRET)["total"] == 0
    assert "There is no field" in agent.told("list", where={"Phone": "555"})


def test_what_is_private_is_marked(
    levels: Levels, curator: Person, sales: str, supplier: str, ada: Person, robot: Agent
) -> None:
    plan = curator.writes(sales, supplier, "Plan")
    curator.publishes(sales)
    ann = ada.writes(ada.private(), supplier, "Ann", see=[plan["id"]])
    levels.settle()
    agent = robot.working_for(ada)
    for tool, given in (("list", {}), ("search", {"query": "Plan"})):
        assert "private" not in json.dumps(agent.ask(tool, **given))
    _switch(ada)

    (own, open_) = agent.ask("catalogue")["publications"]
    assert own["private"] is True
    assert "private" not in open_
    listed = agent.ask("list")
    assert "What is marked private only the person you work for can see" in listed["note"]
    assert [(e["title"], e.get("private")) for e in listed["entries"]] == [
        ("Ann", True), ("Plan", None),
    ]  # fmt: skip
    assert agent.titles(publication=own["id"]) == ["Ann"]
    assert agent.titles(publication=open_["id"]) == ["Plan"]
    found = agent.ask("search", query="Ann")["found"]
    assert found[0]["private"] is True
    (leads,) = agent.ask("get", id=ann["id"])["links"]["See also"]
    assert (leads["title"], leads.get("private")) == ("Plan", None)
    (named,) = agent.ask("related", id=plan["id"])["named_by"]
    assert [(e["title"], e["private"]) for e in named["entries"]] == [("Ann", True)]
    # Nobody else hears that it leads there.
    assert robot.ask("related", id=plan["id"])["named_by"] == []
    assert "marked private" not in robot.ask("list")["note"]


def test_a_private_original_is_told_instead_of_its_copy(
    levels: Levels, curator: Person, sales: str, supplier: str, ada: Person, bob: Person,
    robot: Agent,
) -> None:  # fmt: skip
    mine = ada.writes(ada.private(), supplier, "Ann", city="Oslo")
    _shared(ada, curator, mine["id"], sales)
    curator.publishes(sales)
    ada.saves(mine, city="Rome")
    levels.settle()
    (copy,) = robot.ask("list")["entries"]
    assert copy["fields"] == {"City": "Oslo"}
    agent = robot.working_for(ada)
    assert agent.ask("list")["entries"] == [copy]
    _switch(ada)
    (own,) = agent.ask("list")["entries"]
    assert (own["id"], own["fields"], own["private"]) == (mine["id"], {"City": "Rome"}, True)
    assert agent.ask("get", id=copy["id"])["id"] == mine["id"]
    for other in (robot, robot.working_for(bob)):
        assert other.ask("list")["entries"] == [copy]


def test_what_is_held_back_stays_so(
    levels: Levels, supplier: str, ada: Person, sales: str, robot: Agent
) -> None:
    from kb_api.db import Entry

    entry = ada.writes(ada.private(), supplier, SECRET)["id"]
    _switch(ada)
    agent = robot.working_for(ada)
    assert agent.titles() == []  # not looked through yet
    levels.settle()
    assert agent.titles() == [SECRET]
    levels.set(Entry, entry, held=True)
    assert agent.titles() == []


# ---- whose, and where ------------------------------------------------------------------------


def test_each_organisation_has_its_own_switch(
    levels: Levels, supplier: str, ada: Person, sales: str, robot: Agent
) -> None:
    levels.add_organisation("Bolt", "org_bolt")
    boss = levels.person("boss", "kb.org_curator", *levels.at("org_bolt"))
    levels.give(ada.sub, "kb.org_member", *levels.at("org_bolt"))
    firm = boss.makes_type([
        o["id"] for o in boss.tree()["organisations"] if o["organisation_id"] == "org_bolt"
    ][0], CITY, name="Firm")  # fmt: skip
    here, there = ada.private(), ada.private("org_bolt")
    ada.writes(here, supplier, "At Acme")
    ada.writes(there, firm, "At Bolt")
    levels.settle()
    bolt = levels.agent(levels.at("org_bolt"), name="bolt")
    both = levels.agent(levels.at(workspace=sales), levels.at("org_bolt"), name="both")
    _switch(ada, space=there)
    assert robot.working_for(ada).titles() == []
    assert bolt.working_for(ada).titles() == ["At Bolt"]
    assert both.working_for(ada).titles() == ["At Bolt"]
    _switch(ada, space=here)
    assert robot.working_for(ada).titles() == ["At Acme"]
    assert bolt.working_for(ada).titles() == ["At Bolt"]
    assert both.working_for(ada).titles() == ["At Acme", "At Bolt"]


def test_someone_who_left_is_worked_for_no_more(
    levels: Levels, supplier: str, ada: Person, sales: str, robot: Agent
) -> None:
    ada.writes(ada.private(), supplier, SECRET)
    levels.settle()
    _switch(ada)
    agent = robot.working_for(ada)
    assert agent.titles() == [SECRET]
    levels.heard(levels.fake.unbind(ada.sub))  # before the space is locked
    assert agent.titles() == []
    levels.settle()
    (space,) = [x for x in levels.rows(Space) if x.kind == "private" and x.owner == ada.sub]
    assert space.status == "locked"
    assert agent.titles() == []
    # Coming back, they decide anew.
    levels.give(ada.sub, "kb.ws_editor", *levels.at(workspace=sales))
    levels.settle()
    assert ada.ok("GET", f"/v1/spaces/{ada.private()}/agents")["on"] is False
    assert agent.titles() == []


def test_someone_whose_account_is_disabled_is_refused(
    levels: Levels, ada: Person, sales: str, robot: Agent
) -> None:
    agent = robot.working_for(ada)
    assert agent.rpc("tools/list").status_code == 200
    levels.heard(levels.fake.disable(ada.sub))
    assert agent.rpc("tools/list").status_code == 403
    assert robot.rpc("tools/list").status_code == 200


def test_a_stranger_gets_what_is_published(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    curator.writes(sales, supplier, "Known to all")
    curator.publishes(sales)
    levels.settle()
    stranger = levels.person("stranger")
    assert robot.working_for(stranger).titles() == ["Known to all"]


# ---- statements ------------------------------------------------------------------------------


@pytest.fixture()
def adas(levels: Levels, supplier: str, ada: Person, sales: str, robot: Agent) -> Agent:
    """The agent working for Ada, who has something to tell it."""
    ada.writes(ada.private(), supplier, SECRET)
    levels.settle()
    _switch(ada)
    agent = robot.working_for(ada)
    assert agent.titles() == [SECRET]
    return agent


def _with(agent: Agent, statement: str | bytes) -> httpx.Response:
    given = {"name": "list", "arguments": {}}
    sent: dict[str, Any] = {"x-gw-user-statement": statement}
    return agent.rpc("tools/call", given, **sent)


def _refused(agent: Agent, statement: str | bytes) -> None:
    r = _with(agent, statement)
    assert r.status_code == 403, r.text
    assert SECRET not in r.text
    assert r.json()["error"]["message"] == "It cannot be told whom this is asked for."


def test_both_revisions_of_the_protocol_know_whom_it_is_for(levels: Levels, adas: Agent) -> None:
    modern = {
        "name": "list", "arguments": {},
        "_meta": {"io.modelcontextprotocol/protocolVersion": MODERN},
    }  # fmt: skip
    r = adas.rpc(
        "tools/call", modern,
        **{"MCP-Protocol-Version": MODERN, "Mcp-Method": "tools/call", "Mcp-Name": "list"},
    )  # fmt: skip
    assert SECRET in r.text
    r = adas.rpc("tools/call", {"name": "list"}, **{"MCP-Protocol-Version": "2025-11-25"})
    assert SECRET in r.text


WRONG: dict[str, dict[str, Any]] = {
    "another server's": {"aud": "http://other:8000/mcp"},
    "no server's": {"aud": None},
    "every server's": {"aud": ["http://other:8000/mcp"]},
    "somebody else's": {"iss": "pacod-id"},
    "nobody's": {"iss": None},
    "over": {"exp": 1_700_000_000},
    "of a minute ago": {"iat": -71, "exp": -11},
    "for ever": {"exp": None},
    "of no time": {"iat": None},
    "of tomorrow": {"iat": 86_400, "exp": 86_460},
    "about nobody": {"sub": None},
    "about a blank": {"sub": ""},
    "about a number": {"sub": 7},
    "with no token": {"ath": None},
    "with a blank token": {"ath": ""},
    "with another token": {"ath": base64.urlsafe_b64encode(b"x" * 32).decode().rstrip("=")},
}


@pytest.mark.parametrize("name", sorted(WRONG))
def test_a_statement_that_does_not_fit(levels: Levels, adas: Agent, name: str) -> None:
    fits = levels.gateway.claims(adas.person, adas.token)
    changed = dict(WRONG[name])
    for key in ("iat", "exp"):
        if isinstance(changed.get(key), int) and changed[key] < 1_000_000:
            changed[key] += fits["iat"]
    header = {"typ": "pacod-gw-user+jwt", "kid": levels.gateway.kid}
    claims = {k: v for k, v in {**fits, **changed}.items() if v is not None}
    _refused(adas, jwt.api_jws.encode(
        json.dumps(claims).encode(), levels.gateway.key, "EdDSA", headers=header
    ))  # fmt: skip


def test_a_statement_made_for_another_organisations_calls(
    levels: Levels, adas: Agent
) -> None:
    """One that shares the gateway, and got hold of what was said to kb with Acme's token."""
    levels.add_organisation("Bolt", "org_bolt")
    bolt = levels.agent(levels.at("org_bolt"), levels.at(), name="bolt")
    assert bolt.titles() == []
    _refused(bolt, levels.gateway.says(adas.person, adas.token))


@pytest.mark.parametrize("typ", [None, "JWT", "at+jwt"])
def test_another_kind_of_token(levels: Levels, adas: Agent, typ: str | None) -> None:
    gateway = levels.gateway
    claims = gateway.claims(adas.person, adas.token)
    header = {"typ": typ, "kid": gateway.kid}
    _refused(adas, jwt.encode(claims, gateway.key, algorithm="EdDSA", headers=header))


@pytest.mark.parametrize("statement", ["", " ", "x", "a.b.c", "é", "x" * 5000])
def test_no_statement_at_all(levels: Levels, adas: Agent, statement: str) -> None:
    _refused(adas, statement.encode("latin-1"))


def test_signatures_that_do_not_count(levels: Levels, adas: Agent) -> None:
    gateway = levels.gateway
    claims = gateway.claims(adas.person, adas.token)
    header = {"typ": "pacod-gw-user+jwt", "kid": gateway.kid}
    forged = jwt.encode(claims, Ed25519PrivateKey.generate(), algorithm="EdDSA", headers=header)
    _refused(adas, forged)
    _refused(adas, jwt.encode(claims, None, algorithm="none", headers=header))
    # The public key, taken for a shared secret.
    public = gateway.key.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)
    _refused(adas, jwt.encode(claims, public, algorithm="HS256", headers=header))
    # What it says, changed after it was signed.
    head, _, signature = gateway.says("usr_bob", adas.token).split(".")
    said = jwt.utils.base64url_encode(json.dumps(claims).encode()).decode()
    _refused(adas, f"{head}.{said}.{signature}")


def test_an_access_token_is_no_statement(levels: Levels, adas: Agent, ada: Person) -> None:
    _refused(adas, levels.fake.access_token(ada.sub, ada.sid))


def test_a_statement_needs_the_agents_token_too(levels: Levels, adas: Agent) -> None:
    statement = levels.gateway.says(adas.person, "")
    r = levels.client.post(
        "/mcp",
        json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
        headers={"x-gw-user-statement": statement},
    )
    assert r.status_code == 401


def test_the_gateways_key_changes(
    levels: Levels, adas: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    gateway = levels.gateway
    assert gateway.asked == 1
    gateway.key, gateway.kid = Ed25519PrivateKey.generate(), "gw-2"
    _refused(adas, gateway.says(adas.person, adas.token))  # read just now
    assert gateway.asked == 1
    monkeypatch.setattr(statements, "_AGAIN_SECS", 0.0)
    assert adas.titles() == [SECRET]
    assert gateway.asked == 2
    assert adas.titles() == [SECRET]
    assert gateway.asked == 2


def test_a_key_that_was_taken_away_is_forgotten(
    levels: Levels, adas: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    gateway = levels.gateway
    old = gateway.says(adas.person, adas.token)
    gateway.key, gateway.kid = Ed25519PrivateKey.generate(), "gw-2"
    assert SECRET in _with(adas, old).text
    monkeypatch.setattr(statements, "_AGAIN_SECS", 0.0)
    monkeypatch.setattr(statements, "_KEPT_SECS", 0.0)
    _refused(adas, old)


def test_the_gateway_does_not_answer(
    levels: Levels, ada: Person, sales: str, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    levels.gateway.up = False
    agent = robot.working_for(ada)
    for _ in range(2):
        r = agent.rpc("tools/list")
        assert r.status_code == 503
        assert "cannot be reached" in r.json()["error"]["message"]
    assert levels.gateway.asked == 1
    assert robot.rpc("tools/list").status_code == 200  # which needs no key
    levels.gateway.up = True
    monkeypatch.setattr(statements, "_AGAIN_SECS", 0.0)
    assert agent.rpc("tools/list").status_code == 200
    # A key that is known goes on being good.
    levels.gateway.up = False
    monkeypatch.setattr(statements, "_KEPT_SECS", 0.0)
    assert agent.rpc("tools/list").status_code == 200


@pytest.mark.parametrize(
    "answer",
    [[], {}, {"keys": None}, {"keys": [7, {}, {"kty": "RSA", "kid": "gw-1"}]},
     {"keys": [{"kty": "OKP", "crv": "Ed25519", "kid": "gw-1", "x": "??"}]}],
)  # fmt: skip
def test_the_gateway_answers_nonsense(levels: Levels, answer: Any) -> None:
    assert statements._usable(answer) == {}


def test_without_a_gateway_statements_are_not_listened_to(
    levels: Levels, adas: Agent, ada: Person, robot: Agent
) -> None:
    levels.service.identity.statements = None
    assert adas.titles() == []
    assert ada.ok("GET", f"/v1/spaces/{ada.private()}/agents")["possible"] is False


def test_the_log_says_who_it_was_for_and_not_what(
    levels: Levels, adas: Agent, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO)
    adas.ask("search", query=SECRET)
    (line,) = [r for r in caplog.records if r.getMessage() == "An agent used a tool"]
    assert (line.agent, line.person) == (adas.sub, "usr_ada")  # type: ignore[attr-defined]
    _refused(adas, levels.gateway.says(adas.person, adas.token, aud="x"))
    said = "\n".join(r.getMessage() for r in caplog.records if r.name.startswith("kb_api"))
    assert SECRET not in said
    assert adas.token not in said
