"""What is published, announced on pacod-broker (kb_api/announcing.py)."""

from __future__ import annotations

import json
from typing import Any

import httpx
import pytest

from kb_api.announcing import Announcer, resources
from kb_api.repeating import Repeating
from kb_api.settings import Broker, Settings
from tests.levels_support import ORG, Levels, Person
from tests.test_kb_api_entries import CITY, DOUBTFUL, PHONE
from tests.test_kb_api_shared import F, _space, _upload
from tests.test_kb_api_shared import shared as shared  # noqa: F401 - the fixture

pytestmark = pytest.mark.parametrize("kb", ["filesystem"], indirect=True)

SECRET = "nightingale"
BROKER = Broker("http://broker.test", "pidt_kb", "https://gw.example.com/mcp")


class FakeBroker:
    """pacod-broker, as far as announcing goes."""

    def __init__(self) -> None:
        self.leases: dict[str, dict[str, Any]] = {}
        self.calls: list[str] = []
        self.away = False
        self.answers: list[httpx.Response] = []  # to give first
        self.refuses = ""  # resources with this in their title
        self._number = 0

    def handle(self, request: httpx.Request) -> httpx.Response:
        if self.away:
            raise httpx.ConnectError("gone")
        path = request.url.path
        assert request.headers["authorization"] == "Bearer pidt_kb"
        self.calls.append(f"{request.method} {path.partition('lse_')[0]}")
        if self.answers:
            return self.answers.pop(0)
        if request.method == "PUT" and path == "/v1/announce":
            return self._announce(json.loads(request.content))
        lease = path.split("/")[3]
        if lease not in self.leases:
            return httpx.Response(404, json={"detail": "unknown"})
        if request.method == "DELETE":
            del self.leases[lease]
            return httpx.Response(204)
        return httpx.Response(200, json={"lease_id": lease})

    def _announce(self, body: dict[str, Any]) -> httpx.Response:
        lease = body.get("lease_id")
        if lease is not None and lease not in self.leases:
            return httpx.Response(404, json={"detail": "unknown"})
        errors = [
            f"resources[{n}].title: not this"
            for n, r in enumerate(body["resources"])
            if self.refuses and self.refuses in r["title"]
        ]
        if errors:
            return httpx.Response(422, json={"title": "invalid", "errors": errors})
        if lease is None:
            self._number += 1
            lease = f"lse_{self._number}"
        self.leases[lease] = body
        return httpx.Response(200, json={"lease_id": lease, "ttl_s": body["ttl_s"]})

    @property
    def there(self) -> dict[str, dict[str, Any]]:
        """What one finds there now, by its title."""
        return {r["title"]: r for x in self.leases.values() for r in x["resources"]}


@pytest.fixture()
def broker() -> FakeBroker:
    return FakeBroker()


@pytest.fixture()
def announcer(levels: Levels, broker: FakeBroker) -> Announcer:
    transport = httpx.MockTransport(broker.handle)
    return Announcer(levels.service.db, BROKER, transport=transport)


@pytest.fixture()
def acme(levels: Levels) -> str:
    return levels.add_organisation()


@pytest.fixture()
def curator(levels: Levels, acme: str) -> Person:
    return levels.person("curator", "kb.org_curator", *levels.at())


@pytest.fixture()
def sales(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme)


def _round(levels: Levels, announcer: Announcer) -> None:
    assert levels.client.portal is not None
    levels.client.portal.call(announcer.round)


def test_nothing_is_announced_while_nothing_is_published(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, sales: str
) -> None:
    curator.writes(sales, curator.makes_type(sales, CITY), "One")
    levels.settle()
    _round(levels, announcer)
    assert broker.calls == []


def test_what_is_announced(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
    sales: str,
) -> None:  # fmt: skip
    kind = curator.makes_type(sales, CITY, PHONE, name="Wähler")
    curator.writes(sales, kind, f"The {SECRET}", city=SECRET)
    other = curator.makes_type(sales, CITY, name="Hidden")
    curator.writes(sales, other, "Held", city=DOUBTFUL)
    curator.has(sales, f"The {SECRET}.", f"{SECRET}.md")
    levels.settle()
    body = {"title": "Our terms", "summary": "Words we use.", "rule": {"whole": True}}
    made = curator.ok("POST", f"/v1/spaces/{sales}/publications", json=body)["id"]
    _round(levels, announcer)
    assert set(broker.there) == {"Knowledge of Acme", "Our terms"}
    tools, terms = broker.there["Knowledge of Acme"], broker.there["Our terms"]
    assert (tools["kind"], tools["key"]) == ("mcp_server", f"{ORG}/mcp")
    assert len(tools["capabilities"]["mcp_tools"]) == 6
    assert (terms["kind"], terms["key"], terms["name"]) == ("dataset", f"{ORG}/{made}", made)
    assert terms["summary"] == "Words we use."
    assert "Holds: Documents; Wählers" in terms["description"]
    assert "Sales" in terms["description"]
    assert terms["tags"] == ["knowledge-base", "documents", "wahlers"]
    for resource in (tools, terms):
        assert resource["access"] == {"visibility": f"organisation:{ORG}"}
        (interface,) = resource["interfaces"]
        assert interface["url"] == "https://gw.example.com/mcp"
        assert interface["auth"] == {"scheme": "api_key"}
        assert "does not connect an agent" in resource["description"]
    # Never an entry, nor what agents do not get.
    said = json.dumps(broker.leases, ensure_ascii=False)
    for word in (SECRET, "Hidden", "Held", "Phone"):
        assert word not in said
    # The provider is seen by everyone there: no organisation's name is in it.
    (lease,) = broker.leases.values()
    assert "Acme" not in json.dumps(lease["provider"])
    assert lease["ttl_s"] == 120


def test_each_organisation_sees_its_own(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
    sales: str,
) -> None:  # fmt: skip
    bolt = levels.add_organisation("Bolt", "org_bolt")
    other = levels.person("other", "kb.org_curator", *levels.at("org_bolt"))
    levels.add_organisation("Cole", "org_cole")  # publishes nothing
    curator.publishes(acme, "Wide")
    curator.publishes(sales, "Near")
    other.publishes(bolt, "Bolt's own")
    _round(levels, announcer)
    seen = {t: r["access"]["visibility"] for t, r in broker.there.items()}
    assert seen == {
        "Knowledge of Acme": f"organisation:{ORG}",
        "Wide": f"organisation:{ORG}",
        "Near": f"organisation:{ORG}",
        "Knowledge of Bolt": "organisation:org_bolt",
        "Bolt's own": "organisation:org_bolt",
    }
    keys = [r["key"] for r in broker.there.values()]
    assert len(keys) == len(set(keys))


def test_what_a_shared_space_publishes_is_announced_to_everyone_signed_in(
    shared: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
) -> None:  # fmt: skip
    """Every agent reads it (pacod-main proposals/pacod-kb.md, phase 5), so everyone signed in at
    the broker finds it (``platform``): tools and datasets of its own, beside an organisation's,
    which stay that organisation's; never an entry or a document."""
    admin = shared.person("admin", "kb.admin")
    _upload(shared, f"The {SECRET}.", "bird.md")
    shared.settle()
    space = _space(shared, "alpha")
    kind = admin.makes_type(space.id, *F, name="Rule")
    admin.writes(space.id, kind, "Keep right", note=f"The {SECRET} keeps right.")
    shared.settle()
    made = admin.publishes(space.id, "Common rules")
    _round(shared, announcer)
    assert set(broker.there) == {"Shared knowledge base", "Common rules"}
    wide = curator.publishes(acme, "Wide")
    _round(shared, announcer)
    seen = {t: (r["key"], r["access"]["visibility"]) for t, r in broker.there.items()}
    assert seen == {
        "Knowledge of Acme": (f"{ORG}/mcp", f"organisation:{ORG}"),
        "Wide": (f"{ORG}/{wide}", f"organisation:{ORG}"),
        "Shared knowledge base": ("shared/mcp", "platform"),
        "Common rules": (f"shared/{made}", "platform"),
    }
    tools, rules = broker.there["Shared knowledge base"], broker.there["Common rules"]
    assert tools["kind"] == "mcp_server" and rules["kind"] == "dataset"
    assert len(tools["capabilities"]["mcp_tools"]) == 6
    assert f"From: Shared knowledge base / {space.name}" in rules["description"]
    assert "Holds: Documents; " in rules["description"]
    for resource in (tools, rules):
        assert "Every agent reads it" in resource["description"]
    said = json.dumps(broker.leases, ensure_ascii=False)
    for word in (SECRET, "Keep right", "bird"):
        assert word not in said
    # Refused by the broker: said on the shared space's page Published, the others still there.
    broker.refuses = "Common"
    admin.ok("PUT", f"/v1/publications/{made}", json={
        "title": "Common rules again", "rule": {"whole": True},
        "version": admin.ok("GET", f"/v1/publications/{made}")["version"],
    })  # fmt: skip
    shared.service.announcer = announcer
    _round(shared, announcer)
    assert set(broker.there) == {"Knowledge of Acme", "Wide", "Shared knowledge base"}
    listed = admin.ok("GET", f"/v1/spaces/{space.id}/publications")
    assert listed["announced"] == "announced"
    assert [p["refused"] for p in listed["publications"]] == ["not this"]
    # Withdrawn, it is gone from there, its tools with it.
    assert admin.call("DELETE", f"/v1/publications/{made}").status_code == 200
    _round(shared, announcer)
    assert set(broker.there) == {"Knowledge of Acme", "Wide"}


def test_it_is_announced_again_only_when_something_changed(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str
) -> None:
    made = curator.publishes(acme, "Wide")
    for _ in range(3):
        _round(levels, announcer)
    assert broker.calls == ["PUT /v1/announce", "POST /v1/leases/", "POST /v1/leases/"]
    broker.calls.clear()
    body = {"title": "Wider", "rule": {"whole": True}, "version": 1}
    assert curator.call("PUT", f"/v1/publications/{made}", json=body).status_code == 200
    _round(levels, announcer)
    assert broker.calls == ["PUT /v1/announce"]
    assert len(broker.leases) == 1
    assert "Wider" in broker.there
    # A category more is a change too.
    curator.writes(acme, curator.makes_type(acme, CITY, name="Expert"), "Ann")
    levels.settle()
    _round(levels, announcer)
    assert "experts" in broker.there["Wider"]["tags"]
    curator.ok("DELETE", f"/v1/publications/{made}")
    _round(levels, announcer)
    assert broker.leases == {}
    _round(levels, announcer)
    assert broker.calls[-1] == "DELETE /v1/leases/"


def test_a_workspace_that_is_removed_is_announced_no_more(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
    sales: str,
) -> None:  # fmt: skip
    curator.publishes(acme, "Wide")
    curator.publishes(sales, "Near")
    _round(levels, announcer)
    assert "Near" in broker.there
    curator.ok("DELETE", f"/v1/spaces/{sales}")
    _round(levels, announcer)
    assert set(broker.there) == {"Knowledge of Acme", "Wide"}


def test_a_broker_that_forgot_is_told_again(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str
) -> None:
    made = curator.publishes(acme, "Wide")
    _round(levels, announcer)
    broker.leases.clear()
    _round(levels, announcer)
    assert "Wide" in broker.there
    # Also when there is something new to tell it just then.
    broker.leases.clear()
    body = {"title": "Wider", "rule": {"whole": True}, "version": 1}
    curator.call("PUT", f"/v1/publications/{made}", json=body)
    _round(levels, announcer)
    assert "Wider" in broker.there
    assert announcer.state == "announced"


@pytest.mark.parametrize(
    "answer",
    [
        httpx.Response(202, json={"title": "pending"}),
        httpx.Response(401, json={"title": "no"}),
        httpx.Response(403, json={"title": "no"}),
        httpx.Response(500, text="oh"),
        httpx.Response(422, json={"errors": ["provider.name: not this"]}),
        httpx.Response(422, json=["what"]),
        httpx.Response(200, text="<html>"),
        httpx.Response(200, json={"hello": "there"}),
    ],
)
def test_a_broker_that_does_not_take_it(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
    answer: httpx.Response,
) -> None:  # fmt: skip
    curator.publishes(acme, "Wide")
    broker.answers = [answer]
    _round(levels, announcer)
    assert announcer.state == "waiting"
    _round(levels, announcer)
    assert announcer.state == "announced"
    assert "Wide" in broker.there


def test_a_broker_that_is_away(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str
) -> None:
    curator.publishes(acme, "Wide")
    _round(levels, announcer)
    broker.away = True
    _round(levels, announcer)
    assert announcer.state == "waiting"
    assert levels.client.portal is not None
    levels.client.portal.call(announcer.stop)
    broker.away = False
    _round(levels, announcer)
    assert announcer.state == "announced"
    assert len(broker.leases) == 1  # the same one


def test_one_that_is_refused_does_not_keep_the_others_away(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str,
    sales: str,
) -> None:  # fmt: skip
    broker.refuses = "Bad"
    curator.publishes(acme, "Good")
    bad = curator.publishes(acme, "Bad")
    worse = curator.publishes(sales, "Bad too")
    _round(levels, announcer)
    assert set(broker.there) == {"Knowledge of Acme", "Good"}
    assert announcer.refused == {bad: "not this", worse: "not this"}
    broker.calls.clear()
    _round(levels, announcer)
    assert broker.calls == ["POST /v1/leases/"]  # not again, until something is changed


def test_goodbye(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person, acme: str
) -> None:
    assert levels.client.portal is not None
    levels.client.portal.call(announcer.stop)
    assert broker.calls == []
    curator.publishes(acme, "Wide")
    _round(levels, announcer)
    levels.client.portal.call(announcer.stop)
    assert broker.leases == {}


def test_without_a_broker(levels: Levels, curator: Person, acme: str) -> None:
    curator.publishes(acme, "Wide")
    announcer = Announcer(levels.service.db, None)
    _round(levels, announcer)
    assert announcer.state == "off"
    assert levels.client.portal is not None
    levels.client.portal.call(announcer.stop)
    with levels.service.db.session() as s:
        assert resources(s, None) == []


def test_every_text_fits_the_broker(
    levels: Levels, announcer: Announcer, broker: FakeBroker, curator: Person
) -> None:
    acme = levels.add_organisation("N" * 150, "org_long")
    other = levels.person("other", "kb.org_curator", *levels.at("org_long"))
    for n in range(40):
        kind = other.makes_type(acme, CITY, name=f"Type {n}")
        other.writes(acme, kind, f"E{n}")
    cyrillic = other.makes_type(acme, CITY, name="Хора")
    other.writes(acme, cyrillic, "Е")
    levels.settle()
    other.publishes(acme, "T" * 120)
    _round(levels, announcer)
    for resource in broker.there.values():
        assert 0 < len(resource["title"]) <= 120
        assert 0 < len(resource["summary"]) <= 200
        assert "\n" not in resource["summary"]
        assert len(resource["tags"]) <= 32
        assert all(t and t.isascii() and " " not in t for t in resource["tags"])
    assert "Хораs" in broker.there["T" * 120]["description"]


# ---- on screen, and the settings ---------------------------------------------------------------


def test_the_publications_say_how_they_stand(
    levels: Levels, broker: FakeBroker, announcer: Announcer, curator: Person, acme: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    """What the published page shows: no broker line, "not on the broker yet", "on the broker",
    the broker's refusal."""
    soon: list[bool] = []
    monkeypatch.setattr(Repeating, "soon", lambda _self: soon.append(True))
    curator.publishes(acme, "Bad")
    assert soon == [True]

    def standing() -> dict[str, Any]:
        return curator.ok("GET", f"/v1/spaces/{acme}/publications")

    assert standing()["announced"] == "off"
    levels.service.announcer = announcer
    assert standing()["announced"] == "waiting"
    _round(levels, announcer)
    assert standing()["announced"] == "announced"
    assert [p["refused"] for p in standing()["publications"]] == [""]
    announcer.refused = {announcer_id(curator, acme): "not this"}
    assert [p["refused"] for p in standing()["publications"]] == ["not this"]


def announcer_id(person: Person, space: str) -> str:
    (one,) = person.ok("GET", f"/v1/spaces/{space}/publications")["publications"]
    return str(one["id"])


def test_the_settings(kb: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("PIPELINE_LEVELS_SECRET", "PACOD_ID_ISSUER", "PACOD_ID_SERVICE_SECRET"):
        monkeypatch.setenv(name, "x")
    values = {
        "KB_ANNOUNCE_URL": "http://broker.test/", "KB_ANNOUNCE_TOKEN": "pidt_kb",
        "KB_MCP_URL": "https://gw.example.com/mcp",
    }  # fmt: skip
    for name, value in values.items():
        monkeypatch.setenv(name, value)
    settings = Settings.from_env()
    assert settings is not None
    assert settings.broker == BROKER
    for name in values:
        with monkeypatch.context() as m:
            m.setenv(name, " ")
            incomplete = Settings.from_env()
            assert incomplete is not None
            assert incomplete.broker is None
