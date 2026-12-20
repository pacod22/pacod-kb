"""The dashboard's switches apply to the dropzone and watch, not only to API ingests."""

from __future__ import annotations

from collections.abc import Iterator
from typing import Any

import pytest

from pipeline import api


@pytest.fixture()
def runtime() -> Iterator[dict[str, Any]]:
    saved = dict(api._runtime)
    api._runtime.clear()
    try:
        yield api._runtime
    finally:
        api._runtime.clear()
        api._runtime.update(saved)


def test_options_follow_the_dashboard_switches(runtime: dict[str, Any]) -> None:
    runtime.update(llm_converter_enabled=False, content_security_enabled=False)
    off = api._ingest_options()
    assert (off.llm_convert, off.trusted) == (False, True)

    runtime.update(llm_converter_enabled=True, content_security_enabled=True)
    on = api._ingest_options()
    assert (on.llm_convert, on.trusted) == (True, False)
    # An explicit per-request choice still wins.
    assert api._ingest_options(llm_convert=False).llm_convert is False


@pytest.mark.parametrize(
    ("raw", "expected"),
    [("auto", None), ("", None), ("true", True), ("yes", True), ("on", True), ("false", False),
     ("no", False)],
)
def test_upload_conversion_choice(raw: str, expected: bool | None) -> None:
    from pipeline.api_routes.ingest import _tri_state

    assert _tri_state(raw) is expected


def test_upload_conversion_choice_refuses_nonsense() -> None:
    from fastapi import HTTPException

    from pipeline.api_routes.ingest import _tri_state

    with pytest.raises(HTTPException):
        _tri_state("maybe")
