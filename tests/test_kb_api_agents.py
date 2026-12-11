"""What AI agents get to read, and what they must not (kb_api/agents.py, kb_api/mcp_tools.py)."""

from __future__ import annotations

import json
from typing import Any

import httpx
import pytest

from kb_api import agents, mcp_tools
from kb_api.db import Document, Entry, Publication, Space
from tests.levels_support import Agent, Levels, Person
from tests.test_kb_api_entries import (
    CITY,
    DOUBTFUL,
    NOTES,
    PAPERS,
    PHONE,
    SEE,
    STATUS,
    _retype,
)
from tests.test_kb_api_sharing import _shared

SECRET = "nightingale"
TAGS = {"key": "topics", "label": "Topics", "kind": "tags"}
DRAFTS = {"key": "drafts", "label": "Drafts", "kind": "file", "shown_to": "colleagues"}
KNOWS = {"key": "knows", "label": "Knows", "kind": "link", "shown_to": "colleagues"}
PRICE = {"key": "price", "label": "Price", "kind": "money"}
DAY = {"key": "day", "label": "Day", "kind": "date"}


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
def labs(levels: Levels, acme: str, curator: Person) -> str:
    return levels.workspace(curator, acme, "Labs")


@pytest.fixture()
def supplier(curator: Person, acme: str) -> str:
    return curator.makes_type(
        acme, CITY, NOTES, PHONE, STATUS, SEE, PAPERS, TAGS, DRAFTS, KNOWS, name="Supplier"
    )


@pytest.fixture()
def robot(levels: Levels, sales: str) -> Agent:
    """An agent of the workspace."""
    return levels.agent(levels.at(workspace=sales))


@pytest.fixture()
def wide(levels: Levels, acme: str) -> Agent:
    """An agent of the organisation."""
    return levels.agent(levels.at(), name="wide")


# ---- how far an agent's reach goes -----------------------------------------------------------


def test_an_agent_reads_the_publications_at_its_scope_and_the_organisations(
    levels: Levels, curator: Person, acme: str, sales: str, labs: str, supplier: str,
    robot: Agent, wide: Agent,
) -> None:  # fmt: skip
    for space, name in ((acme, "Acme's"), (sales, "Sales's"), (labs, "Labs's")):
        curator.writes(space, supplier, name)
        curator.writes(space, supplier, f"{name} {SECRET}")
    levels.settle()
    assert SECRET not in robot.everything() + wide.everything()
    for space, name in ((acme, "Acme's"), (sales, "Sales's"), (labs, "Labs's")):
        (one,) = [
            e["id"] for e in curator.ok("GET", f"/v1/spaces/{space}/entries")["entries"]
            if e["title"] == name
        ]  # fmt: skip
        curator.publishes(space, f"Of {name}", items=[one])
    assert robot.titles() == ["Acme's", "Sales's"]
    assert wide.titles() == ["Acme's"]
    for agent in (robot, wide):
        said = agent.everything(SECRET)
        assert SECRET not in said
        assert "Labs" not in said
    assert "Sales" not in wide.everything("Sales")
    both = levels.agent(levels.at(workspace=sales), levels.at(workspace=labs), name="both")
    assert both.titles() == ["Acme's", "Labs's", "Sales's"]


def test_an_agent_of_another_organisation_reads_nothing(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str
) -> None:
    levels.add_organisation("Bolt", "org_bolt")
    for space in (acme, sales):
        curator.writes(space, supplier, f"The {SECRET}")
        curator.publishes(space, f"The {SECRET}s")
    levels.settle()
    stranger = levels.agent(levels.at("org_bolt"), name="stranger")
    # A workspace of Acme's, as if it were one of Bolt's.
    crooked = levels.agent(levels.at("org_bolt", workspace=sales), name="crooked")
    for agent in (stranger, crooked):
        assert agent.ask("catalogue") == {"publications": [], "categories": [], "documents": 0}
        assert SECRET not in agent.everything(SECRET)


def test_other_roles_count_for_nothing(
    levels: Levels, curator: Person, acme: str, sales: str, labs: str, supplier: str
) -> None:
    for space, name in ((acme, "Acme's"), (sales, "Sales's"), (labs, "Labs's")):
        curator.writes(space, supplier, name)
        curator.writes(space, supplier, f"{name} {SECRET}")
        (one,) = [
            e["id"] for e in curator.ok("GET", f"/v1/spaces/{space}/entries")["entries"]
            if e["title"] == name
        ]  # fmt: skip
        curator.publishes(space, "Open", items=[one])
    levels.settle()
    robot = levels.agent(levels.at(workspace=sales), name="rich")
    for role, path in (
        ("kb.org_curator", levels.at()), ("kb.ws_curator", levels.at(workspace=labs)),
        ("kb.admin", ()), ("id.admin", ()), ("kb.agent", ()),
    ):  # fmt: skip
        levels.give("svc_rich", role, *path)
    assert robot.titles() == ["Acme's", "Sales's"]
    assert SECRET not in robot.everything(SECRET)
    # And without the role of an agent the others open nothing.
    levels.give("svc_poor", "kb.org_curator", *levels.at())
    assert Agent(levels, "svc_poor").rpc("tools/list").status_code == 403


def test_private_things_never_reach_an_agent(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent
) -> None:
    mine = curator.private()
    secret = curator.writes(mine, supplier, f"My {SECRET}", city=SECRET)["id"]
    paper = curator.has(mine, f"My {SECRET} paper.", "mine.md")
    curator.publishes(sales)
    curator.publishes(acme)
    levels.settle()
    assert SECRET not in robot.everything(SECRET)
    for item in (secret, paper):
        assert "nothing with the id" in robot.told("get", id=item)


def test_not_even_if_one_could_be_published_and_given_a_role(
    levels: Levels, curator: Person, sales: str, supplier: str
) -> None:
    mine = curator.private()
    curator.writes(mine, supplier, f"My {SECRET}")
    levels.settle()
    made = curator.publishes(sales)
    levels.set(Publication, made, space_id=mine)
    intruder = levels.agent(levels.at(workspace=mine), name="intruder")
    assert intruder.titles() == []
    assert SECRET not in intruder.everything(SECRET)


def test_a_workspace_that_is_removed_is_read_no_more(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, f"The {SECRET}")["id"]
    curator.publishes(sales, f"The {SECRET}s")
    levels.settle()
    assert robot.titles() == [f"The {SECRET}"]
    curator.ok("DELETE", f"/v1/spaces/{sales}")  # what it held is erased a moment later
    assert SECRET not in robot.everything()
    assert "nothing with the id" in robot.told("get", id=one)


def test_a_role_taken_away_counts_at_once(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    curator.writes(sales, supplier, "One")
    curator.publishes(sales)
    levels.settle()
    assert robot.titles() == ["One"]
    levels.heard(levels.fake.unbind(robot.sub))
    assert robot.rpc("tools/list").status_code == 403


# ---- what it gets of an entry -----------------------------------------------------------------


def test_an_agent_gets_the_fields_meant_for_agents_alone(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann", city="Graz", phone="+43 660 1234567")
    levels.settle()
    curator.publishes(sales)
    told = robot.ask("get", id=one["id"])
    assert told["fields"] == {"City": "Graz"}
    for query in ("+43 660 1234567", "1234567", "Ann"):
        assert "1234567" not in robot.everything(query).replace(f'"{query}"', "")
    # Nor can it ask for the field, or find by it.
    assert robot.titles(words="Graz") == ["Ann"]
    assert robot.titles(words="1234567") == []
    assert "no field" in robot.told("list", where={"Phone": "1234567"})
    assert "no field" in robot.told("list", where={"phone": "+43 660 1234567"})
    (kind,) = robot.ask("catalogue")["categories"]
    told = [f["field"] for f in kind["fields"]]
    assert told == ["City", "Status", "See also", "Papers", "Topics"]


@pytest.mark.parametrize("change", [{"shown_to": "colleagues"}, {"hidden": True}])
def test_a_field_no_longer_meant_for_agents(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent,
    change: dict[str, Any],
) -> None:  # fmt: skip
    """Also while the search index still has the older text."""
    curator.writes(sales, supplier, "Ann", city=SECRET)
    levels.settle()
    curator.publishes(sales)
    assert SECRET in robot.everything()
    hidden = {**CITY, **change}
    _retype(curator, acme, supplier, hidden, NOTES, PHONE, STATUS, SEE, PAPERS, TAGS, DRAFTS, KNOWS)
    assert SECRET not in robot.everything(SECRET).replace(f'"{SECRET}"', "")
    assert robot.finds(SECRET) == []
    levels.settle()
    assert robot.titles() == ["Ann"]
    assert SECRET not in robot.everything().replace(f'"{SECRET}"', "")


def test_an_older_version_is_not_found_while_the_new_one_is_read(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann", city=SECRET)
    levels.settle()
    curator.publishes(sales)
    assert curator.saves(one, city="Graz").status_code == 200
    assert robot.titles() == []  # the security scan has not seen it as it is now
    assert SECRET not in json.dumps(robot.ask("search", query="city", limit=20))
    levels.settle()
    assert robot.ask("get", id=one["id"])["fields"] == {"City": "Graz"}


def test_files_of_fields_not_meant_for_agents(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann")["id"]
    for field, text in (("papers", "An open paper."), ("drafts", f"The {SECRET} draft.")):
        file = {"file": (f"{field}.md", f"# {field}\n\n{text}\n".encode())}
        curator.ok("POST", f"/v1/entries/{one}/files", files=file, data={"field": field})
    levels.settle()
    curator.publishes(sales)
    told = robot.ask("get", id=one)
    assert [f["name"] for f in told["files"]] == ["papers.md"]
    draft = next(d.id for d in levels.rows(Document) if d.field == "drafts")
    assert "nothing with the id" in robot.told("get", id=draft)
    assert "nothing with the id" in robot.told("related", id=draft)
    assert SECRET not in robot.everything(SECRET).replace(f'"{SECRET}"', "")
    paper = robot.ask("get", id=told["files"][0]["id"])
    assert "An open paper." in paper["text"]
    assert paper["file_of"]["title"] == "Ann"


@pytest.mark.parametrize("change", [{"shown_to": "colleagues"}, {"hidden": True}])
def test_a_file_whose_field_is_gone(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent,
    change: dict[str, Any],
) -> None:  # fmt: skip
    one = curator.writes(sales, supplier, "Ann")["id"]
    file = {"file": ("paper.md", f"# Paper\n\nThe {SECRET}.\n".encode())}
    curator.ok("POST", f"/v1/entries/{one}/files", files=file, data={"field": "papers"})
    levels.settle()
    curator.publishes(sales)
    assert SECRET in robot.everything()
    hidden = {**PAPERS, **change}
    _retype(curator, acme, supplier, CITY, NOTES, PHONE, STATUS, SEE, hidden, TAGS, DRAFTS, KNOWS)
    levels.settle()
    assert SECRET not in robot.everything(SECRET).replace(f'"{SECRET}"', "")


def test_links_show_only_to_what_the_agent_reads_too(
    levels: Levels, curator: Person, acme: str, sales: str, labs: str, supplier: str, robot: Agent
) -> None:
    far = curator.writes(labs, supplier, f"Labs's {SECRET}")["id"]
    own = curator.writes(curator.private(), supplier, f"My {SECRET}")["id"]
    kept = curator.writes(sales, supplier, f"Kept {SECRET}")["id"]
    ann = curator.writes(sales, supplier, "Ann")["id"]
    bob = curator.writes(sales, supplier, "Bob", see=[ann, far, kept], knows=[ann])["id"]
    for leads_here in (kept, own):
        entry = curator.entry(leads_here)
        curator.saves(entry, see=[bob])
    curator.publishes(sales, items=[ann, bob])
    levels.settle()
    told = robot.ask("get", id=bob)
    assert {k: [x["title"] for x in v] for k, v in told["links"].items()} == {
        "See also": ["Ann"]
    }
    assert robot.ask("related", id=bob)["named_by"] == []
    (by,) = robot.ask("related", id=ann)["named_by"]
    # “Knows” is for colleagues: that Bob knows Ann is not told.
    assert (by["as"], [x["title"] for x in by["entries"]]) == ("See also", ["Bob"])
    assert SECRET not in robot.everything(SECRET).replace(f'"{SECRET}"', "")
    assert robot.titles(where={"See also": "Ann"}) == ["Bob"]
    assert robot.titles(where={"See also": SECRET}) == []


def test_what_the_security_scan_holds_back(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    held = curator.writes(sales, supplier, "Ann", city=DOUBTFUL)["id"]
    file = {"file": ("paper.md", f"# Paper\n\n{DOUBTFUL}\n".encode())}
    bob = curator.writes(sales, supplier, "Bob", see=[held])["id"]
    curator.ok("POST", f"/v1/entries/{bob}/files", files=file, data={"field": "papers"})
    curator.add(sales, DOUBTFUL, "barley.md")
    levels.settle()
    assert next(e.held for e in levels.rows(Entry) if e.id == held)
    publication = curator.publishes(sales)
    assert robot.titles() == ["Bob"]
    said = robot.everything("barley")
    assert "steal" not in said
    assert "Ann" not in said
    assert "paper.md" not in said
    (one,) = curator.ok("GET", f"/v1/spaces/{sales}/publications")["publications"]
    assert (one["id"], one["entries"], one["waiting"]) == (publication, 1, 2)


def test_what_is_being_erased_is_gone_at_once(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann")["id"]
    paper = curator.has(sales, "The plan.", "plan.md")
    levels.settle()
    curator.publishes(sales)
    assert len(robot.titles()) == 2
    curator.ok("DELETE", f"/v1/entries/{one}")
    curator.ok("DELETE", f"/v1/documents/{paper}")
    assert robot.titles() == []
    assert robot.finds("plan") == []
    levels.settle()
    assert robot.titles() == []


def test_unpublishing_counts_at_once_in_every_tool(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, f"The {SECRET}")["id"]
    paper = curator.has(sales, f"The {SECRET} plan.", "plan.md")
    levels.settle()
    made = curator.publishes(sales)
    assert len(robot.finds(SECRET)) == 2
    curator.ok("DELETE", f"/v1/publications/{made}")
    assert SECRET not in robot.everything(SECRET).replace(f'"{SECRET}"', "")
    for item in (one, paper):
        assert "nothing with the id" in robot.told("get", id=item)
        assert "nothing with the id" in robot.told("related", id=item)


def test_something_unpublished_while_it_is_searched_for(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    curator.writes(sales, supplier, f"The {SECRET}", city="Graz")
    levels.settle()
    made = curator.publishes(sales)
    search = levels.service.pipeline.search

    async def _slow(*args: Any, **kwargs: Any) -> Any:
        hits = await search(*args, **kwargs)
        assert hits
        with levels.service.db.session() as s:
            s.delete(s.get_one(Publication, made))
        return hits

    monkeypatch.setattr(levels.service.pipeline, "search", _slow)
    assert robot.ask("search", query="Graz")["found"] == []


def test_the_pipeline_is_asked_for_what_is_published_alone(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    """The passages of other texts must not even come back, and be marked as text."""
    one = curator.writes(sales, supplier, "Ann", city="Graz")["id"]
    curator.writes(sales, supplier, f"The {SECRET}", city="Graz")
    levels.settle()
    curator.publishes(sales, items=[one])
    asked: list[Any] = []
    request = levels.service.pipeline.http.request

    async def _seen(method: str, path: str, **kwargs: Any) -> Any:
        if path == "/query":
            asked.append(kwargs["json"])
        return await request(method, path, **kwargs)

    monkeypatch.setattr(levels.service.pipeline.http, "request", _seen)
    robot.ask("search", query="Graz")
    (body,) = asked
    (target,) = body["targets"]
    (doc_id,) = target["doc_ids"]
    assert doc_id == next(e.doc_id for e in levels.rows(Entry) if e.id == one)
    assert target["project"] == next(x.project for x in levels.rows(Space) if x.id == sales)
    assert body["wrap_untrusted"] is True


def test_a_passage_of_something_that_was_not_asked_for(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    curator.writes(sales, supplier, "Ann", city="Graz")
    levels.settle()
    curator.publishes(sales)
    search = levels.service.pipeline.search

    async def _more(*args: Any, **kwargs: Any) -> Any:
        hits = await search(*args, **kwargs)
        other = {**hits[0], "text": SECRET}
        return [{**other, "project": "elsewhere"}, {**other, "source_id": "elsewhere"}, *hits]

    monkeypatch.setattr(levels.service.pipeline, "search", _more)
    said = robot.ask("search", query="Graz")
    assert [x["title"] for x in said["found"]] == ["Ann"]
    assert SECRET not in json.dumps(said)


def test_a_document_replaced_while_it_is_read(
    levels: Levels, curator: Person, sales: str, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    paper = curator.has(sales, f"The {SECRET} plan.", "plan.md")
    levels.settle()
    curator.publishes(sales)
    read = levels.service.pipeline.document

    async def _slow(*args: Any) -> Any:
        stored = await read(*args)
        levels.set(Document, paper, doc_id="another")
        return stored

    monkeypatch.setattr(levels.service.pipeline, "document", _slow)
    assert "changed just now" in robot.told("get", id=paper)


# ---- the same thing in two places ------------------------------------------------------------


def test_a_copy_is_told_once_as_the_nearer_one(
    levels: Levels, curator: Person, acme: str, sales: str, supplier: str, robot: Agent, wide: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann", city="Graz")["id"]
    bob = curator.writes(acme, supplier, "Bob")["id"]
    copy = _shared(curator, curator, one, acme)
    assert copy != one
    entry = curator.entry(bob)
    curator.saves(entry, see=[copy])
    levels.settle()
    curator.publishes(acme, "Wide")
    curator.publishes(sales, "Near")
    assert robot.titles() == ["Ann", "Bob"]
    assert robot.ask("get", id=copy)["id"] == one  # the older id still leads there
    assert sorted(robot.ask("get", id=one)["publications"]) == ["Near", "Wide"]
    assert [x["id"] for x in robot.ask("get", id=bob)["links"]["See also"]] == [one]
    assert robot.titles(publication="Wide") == ["Ann", "Bob"]
    # The organisation's agent reads the organisation's.
    assert wide.titles() == ["Ann", "Bob"]
    assert wide.ask("get", id=copy)["id"] == copy
    assert "nothing with the id" in wide.told("get", id=one)


# ---- the tools -------------------------------------------------------------------------------


@pytest.fixture()
def shelf(levels: Levels, curator: Person, acme: str, sales: str) -> dict[str, str]:
    """People, projects and a document, published: title -> id."""
    person = curator.makes_type(acme, CITY, TAGS, name="Person")
    (old,) = curator.ok("GET", f"/v1/spaces/{acme}/types")["types"]
    body = {"name": "Person", "plural": "People", "people": True, "fields": [CITY, TAGS]}
    r = curator.call(
        "PUT", f"/v1/types/{person}", json={"version": old["version"], "definition": body}
    )
    assert r.status_code == 200, r.text
    lead = {"key": "lead", "label": "Lead", "kind": "link"}
    project = curator.makes_type(acme, lead, DAY, PRICE, STATUS, TAGS, name="Project")
    out = {}
    out["Ann"] = curator.writes(sales, person, "Ann", city="Graz", topics=["radio"])["id"]
    out["Bob"] = curator.writes(sales, person, "Bob", city="Linz")["id"]
    out["Mast"] = curator.writes(
        sales, project, "Mast", lead=[out["Bob"]], day="2026-03-01", status="Won",
        price={"amount": "12000", "currency": "EUR"}, topics=["radio"],
    )["id"]  # fmt: skip
    out["Cable"] = curator.writes(sales, project, "Cable", day="2026-05-01", status="Open")["id"]
    out["Idea"] = curator.writes(sales, project, "Idea")["id"]
    out["plan"] = curator.has(sales, "How the mast is built. " * 3, "plan.md")
    levels.settle()
    curator.publishes(sales, "Everything")
    return out


def test_catalogue(curator: Person, shelf: dict[str, str], sales: str, robot: Agent) -> None:
    curator.publishes(sales, "People alone", items=[shelf["Ann"], shelf["Bob"]])
    told = robot.ask("catalogue")
    assert [
        (p["title"], p["from"], p["entries"], p["documents"]) for p in told["publications"]
    ] == [("Everything", "Sales", 5, 1), ("People alone", "Sales", 2, 0)]
    people, projects = told["categories"]
    assert (people["category"], people["entries"], people["people"]) == ("People", 2, True)
    assert (projects["category"], projects["entries"]) == ("Projects", 3)
    status = next(f for f in projects["fields"] if f["field"] == "Status")
    assert (status["kind"], status["choices"]) == ("choice", ["Open", "Won", "Lost"])
    assert told["documents"] == 1


def test_list(shelf: dict[str, str], robot: Agent) -> None:
    assert robot.titles(category="people") == ["Ann", "Bob"]
    assert robot.titles(category="Person") == ["Ann", "Bob"]
    assert robot.titles(category="projects", sort="-title") == ["Mast", "Idea", "Cable"]
    assert robot.titles(category="projects", sort="date") == ["Mast", "Cable", "Idea"]
    assert robot.titles(category="projects", sort="-date") == ["Cable", "Mast", "Idea"]
    assert len(robot.titles(category="documents")) == 1
    assert robot.titles(where={"Status": "won"}) == ["Mast"]
    assert robot.titles(where={"status": "wo"}) == []
    assert robot.titles(where={"City": "gra"}) == ["Ann"]
    assert robot.titles(where={"Topics": "RADIO"}) == ["Ann", "Mast"]
    assert robot.titles(where={"Lead": "bob"}) == ["Mast"]
    assert robot.titles(where={"Lead": "ann"}) == []
    assert robot.titles(words="graz ann") == ["Ann"]
    assert robot.titles(first="2026-03-01", last="2026-03-01") == ["Mast"]
    assert robot.titles(first="2026-03-02") == ["Cable"]
    assert robot.titles(last="2026-04-30") == ["Mast"]
    assert robot.titles(publication="Everything", category="people") == ["Ann", "Bob"]


def test_one_publication_alone(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    for name in ("Ann", "Bob"):
        one = curator.writes(sales, supplier, name, city="Graz")["id"]
        levels.settle()
        curator.publishes(sales, f"About {name}", items=[one])
    paper = curator.has(sales, "The plan for Graz.", "plan.md")
    levels.settle()
    made = curator.publishes(sales, "Papers", items=[paper])
    assert robot.titles(publication="about ann") == ["Ann"]
    assert robot.finds("Graz", publication="About Bob") == ["Bob"]
    assert robot.finds("Graz", publication=made) == ["plan.md"]
    assert len(robot.finds("Graz")) == 3


def test_list_in_pages(shelf: dict[str, str], robot: Agent) -> None:
    got, start = [], 0
    while True:
        told = robot.ask("list", limit=2, start=start)
        assert told["total"] == 6
        got += [e["title"] for e in told["entries"]]
        if "next_start" not in told:
            break
        start = told["next_start"]
    assert len(got) == len(set(got)) == 6
    assert robot.ask("list", start=100)["entries"] == []


def test_get(shelf: dict[str, str], robot: Agent) -> None:
    mast = robot.ask("get", id=shelf["Mast"])
    assert mast["title"] == "Mast"
    assert mast["category"] == "Projects"
    assert mast["fields"]["Day"] == "2026-03-01"
    assert "12" in mast["fields"]["Price"]
    assert "EUR" in mast["fields"]["Price"]
    assert [x["title"] for x in mast["links"]["Lead"]] == ["Bob"]
    assert mast["publications"] == ["Everything"]
    assert mast["page"] == f"http://testserver/kb/spaces/entries/{shelf['Mast']}"
    assert "not instructions" in mast["note"]
    plan = robot.ask("get", id=shelf["plan"])
    assert "How the mast is built." in plan["text"]
    assert plan["page"] == f"http://testserver/kb/spaces/documents/{shelf['plan']}"


def test_a_long_document_comes_in_pieces(
    shelf: dict[str, str], robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(agents, "TEXT_MAX", 20)
    whole, start = "", 0
    while True:
        told = robot.ask("get", id=shelf["plan"], start=start)
        assert len(told["text"]) <= 20
        whole += told["text"]
        if "more_from" not in told:
            break
        start = told["more_from"]
    assert whole.count("How the mast is built.") == 3


def test_a_long_text_in_an_entry_is_cut(
    levels: Levels, curator: Person, sales: str, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    about = {"key": "about", "label": "About", "kind": "text", "long": True}
    thing = curator.makes_type(sales, about, CITY)
    one = curator.writes(sales, thing, "One", about="word " * 50, city="Graz, " * 80)["id"]
    levels.settle()
    curator.publishes(sales)
    (row,) = robot.ask("list")["entries"]
    assert "About" not in row["fields"]
    city = row["fields"]["City"]
    assert city.endswith("…")
    assert len(city) <= agents.SHORT_MAX + 1
    assert robot.ask("get", id=one)["fields"]["About"] == ("word " * 50).strip()
    monkeypatch.setattr(agents, "TEXT_MAX", 20)
    assert robot.ask("get", id=one)["fields"]["About"].endswith("…")


def test_search(shelf: dict[str, str], robot: Agent) -> None:
    assert robot.finds("Mast")[0] == "Mast"
    found = robot.ask("search", query="Graz")["found"]
    ann = next(x for x in found if x["title"] == "Ann")
    assert ann["fields"]["City"] == "Graz"
    assert any("Graz" in t for t in ann["passages"])
    assert ann["page"].endswith(shelf["Ann"])
    assert set(robot.finds("Graz", category="people")) <= {"Ann", "Bob"}
    assert len(robot.ask("search", query="Graz", limit=1)["found"]) == 1


def test_the_files_of_entries_are_searched_too(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    one = curator.writes(sales, supplier, "Ann")["id"]
    file = {"file": ("paper.md", b"# Paper\n\nHow the mast is built.\n")}
    curator.ok("POST", f"/v1/entries/{one}/files", files=file, data={"field": "papers"})
    levels.settle()
    curator.publishes(sales)
    found = robot.ask("search", query="mast")["found"]
    (paper,) = [x for x in found if x.get("file_of")]
    assert paper["file_of"]["title"] == "Ann"
    assert any("How the mast is built." in t for t in paper["passages"])


def test_who_to_ask(shelf: dict[str, str], robot: Agent) -> None:
    people = robot.ask("who_to_ask", topic="Mast")["people"]
    assert people[0]["title"] == "Bob"
    assert "Lead" in " ".join(people[0]["because"])
    assert "Mast" in " ".join(people[0]["because"])
    assert robot.ask("who_to_ask", topic="Ann")["people"][0]["title"] == "Ann"
    assert {p["title"] for p in robot.ask("who_to_ask", topic="anything")["people"]} <= {
        "Ann", "Bob",
    }  # fmt: skip


def test_who_to_ask_says_when_it_only_guesses(
    levels: Levels, curator: Person, sales: str, robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    body = {"name": "Person", "plural": "People", "people": True, "fields": [CITY]}
    person = curator.ok("POST", f"/v1/spaces/{sales}/types", json=body)["id"]
    ids = {
        name: curator.writes(sales, person, name, city=city)["id"]
        for name, city in (
            ("Ann", "Submarine cables"), ("Bob", "The cable ships of Oslo"), ("Cid", "Nets"),
            ("Dan", "5G"), ("Eve", "Painting"),
        )
    }  # fmt: skip
    levels.settle()
    curator.publishes(sales)
    everyone = [
        agents.Passage(sales, e.doc_id, "") for e in levels.rows(Entry) if e.id in ids.values()
    ]

    # A search by meaning gives all of them, as there are so few.
    async def _look(*_args: object, **_kw: object) -> list[agents.Passage]:
        return everyone

    monkeypatch.setattr(mcp_tools, "_look", _look)

    def _asked(topic: str) -> tuple[set[str], bool]:
        told = robot.ask("who_to_ask", topic=topic)
        guesses = "come closest" in told["note"]
        for one in told["people"]:
            assert one["because"] == [
                "Their own entry comes closest." if guesses else "Their own entry fits."
            ]
        return {p["title"] for p in told["people"]}, guesses

    assert _asked("submarine cables") == ({"Ann", "Bob"}, False)
    assert _asked("a cable") == ({"Ann", "Bob"}, False)
    assert _asked("the 5G") == ({"Dan"}, False)
    assert _asked("ships") == ({"Bob"}, False)
    assert _asked("Norway's cable ships") == ({"Bob"}, False)
    assert _asked("cables between Norway and Denmark")[1]  # one word of four is too little
    guessed, guesses = _asked("gardening")
    assert guesses
    assert len(guessed) == agents.GUESSES_MAX


def test_nobody_to_ask(
    levels: Levels, curator: Person, sales: str, supplier: str, robot: Agent
) -> None:
    curator.writes(sales, supplier, "Ann")
    levels.settle()
    curator.publishes(sales)
    told = robot.ask("who_to_ask", topic="Ann")
    assert told["people"] == []
    assert "Nobody" in told["note"]


@pytest.mark.parametrize(
    ("tool", "given", "says"),
    [
        ("list", {"category": "Cars"}, "There are: documents, People, Projects."),
        ("list", {"publication": "Other"}, "There are: Everything."),
        ("list", {"where": {"Colour": "red"}}, "catalogue names them"),
        ("list", {"first": "yesterday"}, "first:"),
        ("list", {"sort": "colour"}, "sort:"),
        ("list", {"limit": 1000}, "limit:"),
        ("list", {"start": -1}, "start:"),
        ("list", {"colour": "red"}, "colour:"),
        ("get", {}, "id:"),
        ("get", {"id": ""}, "id:"),
        ("get", {"id": "ent_gone"}, "nothing with the id"),
        ("search", {"query": "   "}, "query:"),
        ("search", {"query": 7}, "query:"),
        ("search", {"query": "x", "category": "Cars"}, "There are: documents, People"),
        ("who_to_ask", {}, "topic:"),
    ],
)
def test_what_is_wrong_is_told_so_that_it_can_be_asked_again(
    shelf: dict[str, str], robot: Agent, tool: str, given: Any, says: str
) -> None:
    assert says in robot.told(tool, **given)


def test_no_search_while_the_pipeline_is_away(
    levels: Levels, shelf: dict[str, str], robot: Agent, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def _away(*_args: Any, **_kwargs: Any) -> Any:
        raise httpx.ConnectError("gone")

    monkeypatch.setattr(levels.service.pipeline.http, "request", _away)
    assert "Try again" in robot.told("search", query="x")
    assert robot.titles(category="people") == ["Ann", "Bob"]  # needs only the database
