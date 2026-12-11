"""Days on screen: months and timelines (web/days.py)."""

from __future__ import annotations

from datetime import date
from typing import get_args

import pytest

from kb_api.fields import Definition, View
from web import days, entry_fields

TODAY = date(2026, 5, 20)


def _dated(*spans: tuple[str, str, str]) -> list[days.Dated]:
    return [
        ({"title": title}, date.fromisoformat(first), date.fromisoformat(last))
        for title, first, last in spans
    ]


@pytest.mark.parametrize(
    ("text", "month"),
    [
        ("2026-03", "2026-03"), ("0800-12", "0800-12"), ("", "2026-05"), ("2026", "2026-05"),
        ("2026-13", "2026-05"), ("2026-3", "2026-05"), ("x", "2026-05"), ("2026-03-04", "2026-05"),
        ("9999-12", "2026-05"), ("0001-01", "2026-05"), ("-026-03", "2026-05"),
    ],
)  # fmt: skip
def test_which_month(text: str, month: str) -> None:
    assert days.key_of(days.month_of(text, TODAY)) == month


def test_a_month_has_whole_weeks_around_it() -> None:
    assert days.grid(date(2026, 5, 1)) == (date(2026, 4, 27), date(2026, 5, 31))
    # A month of exactly four weeks from Monday to Sunday has no other day.
    assert days.grid(date(2027, 2, 1)) == (date(2027, 2, 1), date(2027, 2, 28))
    for month in (days.month_of("0002-01", TODAY), days.month_of("9998-12", TODAY)):
        first, last = days.grid(month)
        assert first.weekday() == 0 and last.weekday() == 6 and first <= month <= last
        for other in (days.beside(month, -1), days.beside(month, 1)):
            assert abs((other - month).days) in (30, 31)


def test_the_days_of_a_month() -> None:
    made = days.weeks(
        date(2026, 5, 1),
        _dated(
            ("over", "2026-04-20", "2026-05-01"), ("Late", "2026-05-05", "2026-05-05"),
            ("early", "2026-05-05", "2026-05-06"), ("out", "2026-06-01", "2026-06-02"),
            # Two weeks and a day, and longer: not on every one of them.
            ("two weeks", "2026-05-10", "2026-05-23"), ("long", "2026-05-10", "2026-05-24"),
            ("ages", "1990-01-01", "9999-12-31"),
        ),
        TODAY,
    )  # fmt: skip
    assert len(made) == 5 and all(len(week) == 7 for week in made)
    by_day = {d.day.isoformat(): [e["title"] for e in d.entries] for week in made for d in week}
    assert by_day["2026-04-27"] == by_day["2026-05-01"] == ["over"]
    assert by_day["2026-05-05"] == ["early", "Late"] and by_day["2026-05-06"] == ["early"]
    assert by_day["2026-05-10"] == ["long", "two weeks"] and by_day["2026-05-24"] == ["long"]
    assert by_day["2026-05-11"] == by_day["2026-05-23"] == ["two weeks"]
    assert [d.day for week in made for d in week if d.today] == [TODAY]
    assert [d.day.day for d in made[0] if not d.inside] == [27, 28, 29, 30]


def test_what_goes_on_for_long() -> None:
    spans = _dated(
        ("ends on the 1st", "2026-01-01", "2026-05-01"), ("ended", "2026-01-01", "2026-04-30"),
        ("begins on the 31st", "2026-05-31", "2026-08-01"), ("later", "2026-06-01", "2026-08-01"),
        ("short", "2026-05-10", "2026-05-11"),
    )  # fmt: skip
    found = [one[0]["title"] for one in days.going_on(date(2026, 5, 1), spans)]
    assert found == ["ends on the 1st", "begins on the 31st"]


def test_bars() -> None:
    assert days.bars([], TODAY) is None
    made = days.bars(
        _dated(("b", "2026-04-16", "2026-04-30"), ("a", "2026-04-01", "2026-05-31")), TODAY
    )
    assert made is not None
    # 61 days from April to May; the last day of each counts as a whole one.
    assert [(b.entry["title"], b.left, b.width) for b in made.rows] == [
        ("a", 0, 100), ("b", round(15 / 61 * 100, 3), round(15 / 61 * 100, 3)),
    ]  # fmt: skip
    assert made.ticks == [("Apr 2026", 0), ("May", round(30 / 61 * 100, 3))]
    assert made.today == round(49 / 61 * 100, 3)
    past = days.bars(_dated(("a", "2020-01-31", "2020-01-31")), TODAY)
    assert past is not None and past.today is None
    assert (past.rows[0].left, past.rows[0].width) == pytest.approx((96.774, 3.226))


@pytest.mark.parametrize(
    ("first", "last", "labels"),
    [
        ("2026-01-05", "2026-12-05", ["Jan 2026", "Feb", "Dec"]),
        ("2025-12-05", "2027-01-05", ["Jan 2026", "Apr", "Jan 2027"]),
        ("2021-02-01", "2026-01-01", ["Jan 2022", "Jul", "Jan 2026"]),
        ("2000-03-01", "2011-01-01", ["2001", "2011"]),
        ("1900-01-01", "1950-01-01", ["1900", "1905", "1950"]),
        ("1000-01-01", "2020-01-01", ["1000", "1100", "2000"]),
    ],
)
def test_where_a_scale_is_labelled(first: str, last: str, labels: list[str]) -> None:
    made = days.bars(_dated(("x", first, last)), TODAY)
    assert made is not None
    found = [label for label, _ in made.ticks]
    assert set(labels) <= set(found) and 2 <= len(found) <= 14
    assert [left for _, left in made.ticks] == sorted(left for _, left in made.ticks)


def test_until_the_end_of_days() -> None:
    """The end of 9999 says "until further notice": the others must stay to be seen."""
    made = days.bars(
        _dated(("open", "2026-01-01", "9999-12-31"), ("year", "2026-01-01", "2026-12-31")), TODAY
    )
    assert made is not None
    ((_, left, width), (_, _, other)) = [(b.entry["title"], b.left, b.width) for b in made.rows]
    assert left == 0 and width == 100 and other > 8
    assert made.rows[0].last == date(9999, 12, 31)  # in words it is what it is
    assert days.bars(_dated(("never", "9999-01-01", "9999-12-31")), TODAY) is None
    for first in ("9998-12-31", "0001-01-01"):
        assert days.bars(_dated(("edge", first, "9999-12-31")), TODAY) is not None


def test_days_in_words() -> None:
    def _said(first: str, last: str) -> str:
        return days.said(date.fromisoformat(first), date.fromisoformat(last))

    assert _said("2026-03-03", "2026-03-03") == "3 Mar 2026"
    assert _said("2026-03-03", "2026-03-05") == "3–5 Mar 2026"
    assert _said("2026-03-03", "2026-04-05") == "3 Mar – 5 Apr 2026"
    assert _said("2026-12-30", "2027-01-02") == "30 Dec 2026 – 2 Jan 2027"


def test_kb_api_and_the_screens_agree() -> None:
    """Which views there are, and what an entry's days are."""
    assert set(entry_fields.VIEWS) == set(get_args(View))
    fields = [{"key": key, "label": key, "kind": "date"} for key in ("asked", "from", "to")]
    of = Definition.model_validate(
        {"name": "J", "plural": "Js", "fields": fields, "starts": "from", "ends": "to"}
    )
    said = of.model_dump()
    for values in (
        {}, {"from": "2026-01-02"}, {"to": "2026-01-02"}, {"asked": "2026-01-02"},
        {"from": "2026-01-02", "to": "2026-01-05"}, {"from": "2026-01-05", "to": "2026-01-02"},
    ):  # fmt: skip
        span = entry_fields.span(said, "workspace", values)
        there = None if span is None else (span[0].isoformat(), span[1].isoformat())
        assert there == of.span("workspace", values), values
