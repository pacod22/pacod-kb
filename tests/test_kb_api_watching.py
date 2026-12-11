"""Web pages that entries lead to, looked at for news (kb_api/watching.py)."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api import watching
from kb_api.db import Entry, Space, WatchedPage
from tests.levels_support import Levels, Person
from tests.test_kb_api_entries import CITY, _code, _retype

LINK = {"key": "link", "label": "Link", "kind": "web", "watched": True}
OTHER = {"key": "other", "label": "Other", "kind": "web"}
MINE = {"key": "mine", "label": "Mine", "kind": "web", "watched": True, "shown_to": "owner"}
PAGE = "https://news.example.com/radio"
OLD = ["The first standard for radio was agreed on today.", "Another paragraph that is old."]


class Web:
    """The web, as the pipeline fetches it."""

    def __init__(self) -> None:
        self.pages: dict[str, bytes] = {}
        self.asked: list[str] = []
        self.public_only: set[bool] = set()

    def says(self, *paragraphs: str, url: str = PAGE) -> None:
        body = "".join(f"<p>{p}</p>" for p in paragraphs)
        html = f"<html><title>News</title><body><article>{body}</article></body></html>"
        self.pages[url] = html.encode()

    def fetch(self, url: str, *, public_only: bool = False) -> bytes:
        self.asked.append(url)
        self.public_only.add(public_only)
        if url not in self.pages:
            raise ValueError(f"HTTP 404 fetching {url}")
        return self.pages[url]


@pytest.fixture()
def web(monkeypatch: pytest.MonkeyPatch) -> Web:
    web = Web()
    web.says(*OLD)
    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", web.fetch)
    return web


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
def trend(curator: Person, acme: str) -> str:
    return curator.makes_type(acme, LINK, OTHER, CITY, MINE, name="Trend")


def _look(levels: Levels, *, later: bool = True) -> None:
    """A round; *later*: a day after the one before it."""
    if later:
        for page in levels.rows(WatchedPage):
            if page.looked_at:
                with levels.service.db.session() as s:
                    row = s.get_one(WatchedPage, (page.entry_id, page.field))
                    row.looked_at = "2020-01-01T00:00:00+00:00"
    watcher = watching.Watcher(levels.service.db, levels.service.pipeline)
    assert levels.client.portal is not None
    levels.client.portal.call(watcher.round)


def _pages(person: Person, entry_id: str) -> list[dict[str, Any]]:
    pages: list[dict[str, Any]] = person.entry(entry_id)["watched"]
    return pages


def _news(person: Person, entry_id: str) -> list[str]:
    (page,) = _pages(person, entry_id)
    news: list[str] = page["news"]
    return news


def test_what_is_new_on_a_page(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    assert _pages(curator, one) == []
    _look(levels)
    (page,) = _pages(curator, one)
    assert (page["field"], page["label"], page["url"]) == ("link", "Link", PAGE)
    assert page["looked_at"]
    assert (page["news"], page["news_at"], page["error"]) == ([], "", "")

    _look(levels)
    assert _news(curator, one) == []  # nothing has changed
    web.says("Something <b>new</b> has come to * light here.", *OLD)
    _look(levels)
    assert _news(curator, one) == ["Something new has come to light here."]
    since = _pages(curator, one)[0]["news_at"]
    assert since
    # It stays until it is seen, and more comes to it.
    web.says("Yet another thing is now known.", OLD[0])
    _look(levels)
    assert _news(curator, one) == [
        "Yet another thing is now known.", "Something new has come to light here.",
    ]  # fmt: skip
    assert _pages(curator, one)[0]["news_at"] == since
    assert web.public_only == {True}


def test_what_comes_back_is_no_news(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    web.says(OLD[0])
    _look(levels)
    web.says(*OLD)
    _look(levels)
    assert _news(curator, one) == []


@pytest.mark.parametrize(
    ("before", "after", "news"),
    [
        ("Updated on 3 March 2026 at 10:15 by Ann", "Updated on 4 March 2026 at 9:20 by Ann", 0),
        ("There are 12 comments so far", "There are 13 comments so far", 0),
        ("The   same words AS before, here", "The same words, as before here", 0),
        ("Nothing to see", "Something else", 0),  # too short
        ("One line of some words", "Quite another line of words", 1),
        ("A long paragraph tells us that in the year 2026 there were 12 of these things in use.",
         "A long paragraph tells us that in the year 2026 there were 99 of these things in use.",
         1),
    ],
)  # fmt: skip
def test_what_counts_as_news(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web, before: str, after: str,
    news: int,
) -> None:  # fmt: skip
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    web.says(*OLD, before)
    _look(levels)
    web.says(*OLD, after)
    _look(levels)
    assert len(_news(curator, one)) == news


def test_once_a_day_and_each_page_once(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    for title in ("One", "Two"):
        curator.writes(acme, trend, title, link=PAGE)
    _look(levels)
    assert web.asked == [PAGE]
    _look(levels, later=False)
    assert web.asked == [PAGE]
    _look(levels)
    assert web.asked == [PAGE, PAGE]


def test_not_too_many_at_once(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    monkeypatch.setattr(watching, "AT_ONCE", 2)
    for n in range(5):
        curator.writes(acme, trend, f"T{n}", link=f"{PAGE}/{n}")
    for at_most in (2, 4, 5, 5):
        _look(levels, later=False)
        assert len(web.asked) == len(set(web.asked)) == at_most


def test_only_watched_fields_of_entries_that_are_there(
    levels: Levels, curator: Person, member: Person, acme: str, trend: str, web: Web
) -> None:
    own = member.private()
    kept = member.writes(own, trend, "Mine", mine="https://mine.example.com/")["id"]
    plain = curator.writes(acme, trend, "Plain", other="https://other.example.com/")["id"]
    gone = curator.writes(acme, trend, "Gone", link="https://gone.example.com/")["id"]
    curator.writes(acme, trend, "None")
    _look(levels)
    assert sorted(web.asked) == ["https://gone.example.com/", "https://mine.example.com/"]
    assert [p["field"] for p in _pages(member, kept)] == ["mine"]
    assert _pages(curator, plain) == []
    curator.ok("DELETE", f"/v1/entries/{gone}")
    levels.set(Space, own, status="locked")
    web.asked.clear()
    _look(levels)
    assert web.asked == []
    assert levels.rows(WatchedPage) == []
    levels.settle()
    assert gone not in {e.id for e in levels.rows(Entry)}


def test_a_field_that_is_not_watched_any_more(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    _retype(curator, acme, trend, {**LINK, "watched": False}, OTHER, CITY, MINE)
    assert _pages(curator, one) == []
    _look(levels)
    assert levels.rows(WatchedPage) == []


def test_another_address_begins_anew(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    web.says("Something new has come to light here.")
    _look(levels)
    assert len(_news(curator, one)) == 1
    web.says("Quite different things are to be read.", url="https://b.example.com/")
    assert len(curator.ok("GET", "/v1/watched")["entries"]) == 1
    assert curator.saves(curator.entry(one), link="https://b.example.com/").status_code == 200
    assert _pages(curator, one) == []  # what was on the other page is news no more
    assert curator.ok("GET", "/v1/watched")["entries"] == []
    _look(levels)
    (page,) = _pages(curator, one)
    assert (page["url"], page["news"]) == ("https://b.example.com/", [])


def test_a_page_that_cannot_be_read(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    page = web.pages.pop(PAGE)
    _look(levels)
    (told,) = _pages(curator, one)
    assert told["error"] == watching.NOT_READ
    assert "404" not in told["error"]
    web.pages[PAGE] = b"%PDF-1.7"
    _look(levels)
    assert _pages(curator, one)[0]["error"] == watching.NO_TEXT
    # What was there before is still no news when it is back.
    web.pages[PAGE] = page
    _look(levels)
    (told,) = _pages(curator, one)
    assert (told["error"], told["news"]) == ("", [])


def test_while_the_pipeline_is_away(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    import httpx

    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]

    async def _away(*_args: Any, **_kwargs: Any) -> Any:
        raise httpx.ConnectError("gone")

    with monkeypatch.context() as m:
        m.setattr(levels.service.pipeline.http, "request", _away)
        _look(levels)
        (page,) = _pages(curator, one)
        assert (page["looked_at"], page["error"]) == ("", "")
    _look(levels, later=False)
    assert _pages(curator, one)[0]["looked_at"]


def test_seeing_the_news(
    levels: Levels, curator: Person, member: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    web.says("Something new has come to light here.")
    _look(levels)
    (told,) = curator.ok("GET", "/v1/watched")["entries"]
    assert (told["id"], told["news"]) == (one, 1)
    # Who may only read it sees it on the page, but is not asked to do anything.
    assert len(_news(member, one)) == 1
    assert member.ok("GET", "/v1/watched")["entries"] == []
    (page,) = _pages(curator, one)
    path, body = f"/v1/entries/{one}/seen", {"field": "link", "looked_at": page["looked_at"]}
    assert _code(member.post(path, body)) == (403, "not_allowed")
    stranger = levels.person("stranger", "kb.org_member", *levels.at("org_bolt"))
    assert stranger.post(path, body).status_code == 404
    assert _code(curator.post(path, {**body, "field": "city"}))[0] == 404
    # More came meanwhile.
    assert _code(curator.post(path, {**body, "looked_at": "2020"})) == (409, "changed")
    assert curator.post(path, body).status_code == 200
    assert _news(curator, one) == []
    assert curator.ok("GET", "/v1/watched")["entries"] == []
    _look(levels)
    assert _news(curator, one) == []


def test_not_everything_is_kept(
    levels: Levels, curator: Person, acme: str, trend: str, web: Web
) -> None:
    one = curator.writes(acme, trend, "Radio", link=PAGE)["id"]
    _look(levels)
    words = "word " * 200
    web.says(*(f"This is the paragraph with the letter {chr(97 + n)}. {words}" for n in range(26)))
    _look(levels)
    news = _news(curator, one)
    assert len(news) == watching.NEWS_MAX
    assert all(len(p) <= watching.NEWS_LENGTH + 1 for p in news)
