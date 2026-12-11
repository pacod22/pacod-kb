"""``POST /web/check`` of the pipeline: what a page says now (pipeline/api_routes/web.py)."""

from __future__ import annotations

from typing import Any

import pytest

from pipeline import api  # noqa: F401 - first: the routes import each other through it
from pipeline.api_routes import web
from tests.pipeline_support import Kb

PAGE = b"""<html><title>News of the day</title><body><article><h1>News</h1>
<p>The first standard for radio was agreed on today.</p>
<p>Another paragraph that is in it as well.</p></article></body></html>"""


@pytest.fixture()
def fetched(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    seen: dict[str, Any] = {"page": PAGE}

    def _fetch(url: str, *, public_only: bool = False) -> bytes:
        seen.update(url=url, public_only=public_only)
        page: bytes = seen["page"]
        return page

    monkeypatch.setattr("pipeline.parsers.web._browser_fetch", _fetch)
    return seen


def _check(kb: Kb, url: str) -> Any:
    return kb.post("/web/check", {"url": url})


def test_a_page(kb: Kb, fetched: dict[str, Any]) -> None:
    r = _check(kb, "https://example.com/news")
    assert r.status_code == 200, r.text
    assert r.json()["title"] == "News of the day"
    paragraphs = r.json()["paragraphs"]
    assert "The first standard for radio was agreed on today." in paragraphs
    assert "Another paragraph that is in it as well." in paragraphs
    assert fetched["public_only"] is True
    assert kb.get("/documents").json()["documents"] == []


@pytest.mark.parametrize(
    "url",
    [
        "http://localhost/", "http://127.0.0.1:8000/health", "http://[::1]/",
        "http://169.254.169.254/latest", "file:///etc/passwd", "ftp://example.com/", "nonsense",
    ],
)  # fmt: skip
def test_only_public_addresses(
    kb: Kb, monkeypatch: pytest.MonkeyPatch, url: str
) -> None:
    monkeypatch.setenv("WEB_FETCH_ALLOW_PRIVATE", "true")
    assert _check(kb, url).status_code == 422


def test_nothing_else_is_fetched(
    kb: Kb, fetched: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    """The special cases of ingestion go to addresses of their own."""

    def _never(*_args: Any, **_kwargs: Any) -> Any:
        raise AssertionError("fetched")

    monkeypatch.setattr("pipeline.parsers.web._http_get", _never)
    assert _check(kb, "https://legislation.apis.bg/doc/12345").status_code == 200


@pytest.mark.parametrize("page", [b"%PDF-1.7 ...", b"PK\x03\x04\x00\x00", b"", b"<html></html>"])
def test_what_is_no_page(kb: Kb, fetched: dict[str, Any], page: bytes) -> None:
    fetched["page"] = page
    r = _check(kb, "https://example.com/file")
    assert (r.status_code, r.json()["paragraphs"]) == (200, [])


def test_not_more_than_is_needed(
    kb: Kb, fetched: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(web, "PARAGRAPHS_MAX", 2)
    monkeypatch.setattr(web, "PARAGRAPH_MAX", 10)
    paragraphs = _check(kb, "https://example.com/").json()["paragraphs"]
    assert len(paragraphs) == 2
    assert all(len(p) <= 10 for p in paragraphs)
