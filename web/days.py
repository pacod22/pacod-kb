"""Days on screen: the month of a calendar, and timelines."""

from __future__ import annotations

import calendar
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

MONTHS = tuple(calendar.month_name)
WEEKDAYS = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")

Entry = dict[str, Any]
# An entry with its first and its last day.
Dated = tuple[Entry, date, date]
# So that a day, or a month, can still be added to what is shown.
LAST_YEAR = date.max.year
LAST_DAY = date(LAST_YEAR - 1, 12, 31)
# What goes on for longer would fill a calendar: there it is on its first and its last day alone.
LONG = 14
# A bar that ends later than this many days after everything else runs out of the picture.
OPEN = 10 * 365
# How many months apart the marks of a scale can be.
STEPS = (1, 3, 6, 12, 24, 60, 120, 240, 600, 1200, 6000, 12000)


def month_of(text: str, today: date) -> date:
    """The first day of the month that *text* names, like 2026-03; else of today's."""
    try:
        year, _, number = text.partition("-")
        if len(year) == 4 and len(number) == 2 and 1 < int(year) < LAST_YEAR:
            return date(int(year), int(number), 1)
    except ValueError:
        pass
    return today.replace(day=1)


def name_of(month: date) -> str:
    return f"{MONTHS[month.month]} {month.year}"


def beside(month: date, months: int) -> date:
    """The first day of the month so many *months* on."""
    number = month.year * 12 + month.month - 1 + months
    year = min(max(number // 12, 1), LAST_YEAR)
    return date(year, number % 12 + 1, 1)


def key_of(month: date) -> str:
    return f"{month.year:04}-{month.month:02}"


# ---- a calendar's month ----------------------------------------------------------------------


@dataclass
class Day:
    day: date
    inside: bool  # of the month itself, not of one beside it
    today: bool
    entries: list[Entry] = field(default_factory=list)


def grid(month: date) -> tuple[date, date]:
    """The first and the last day the calendar of a month shows: whole weeks."""
    first = month - timedelta(days=month.weekday())
    last = beside(month, 1) - timedelta(days=1)
    return first, last + timedelta(days=6 - last.weekday())


def weeks(month: date, dated: Iterable[Dated], today: date) -> list[list[Day]]:
    """The month by its weeks, each from Monday; every day with what is on it.

    What goes on for long is on its first and its last day alone (see going_on)."""
    first, last = grid(month)
    count = (last - first).days + 1
    days = [first + timedelta(days=n) for n in range(count)]
    shown = {d: Day(d, d.month == month.month, d == today) for d in days}
    for entry, begins, ends in sorted(dated, key=_in_order):
        if is_long(begins, ends):
            on = [d for d in (begins, ends) if d in shown]
        else:
            on = [d for d in days if begins <= d <= ends]
        for day in on:
            shown[day].entries.append(entry)
    return [[shown[d] for d in days[n : n + 7]] for n in range(0, count, 7)]


def is_long(begins: date, ends: date) -> bool:
    return (ends - begins).days >= LONG


def going_on(month: date, dated: Iterable[Dated]) -> list[Dated]:
    """What goes on for long and is under way in the month, at some time."""
    after = beside(month, 1)
    return [
        one
        for one in sorted(dated, key=_in_order)
        if is_long(one[1], one[2]) and one[1] < after and one[2] >= month
    ]


def _in_order(one: Dated) -> tuple[date, str]:
    return one[1], str(one[0]["title"]).casefold()


# ---- timelines -------------------------------------------------------------------------------


def by_month(dated: Iterable[Dated]) -> list[tuple[str, list[Dated]]]:
    """The entries month by month, the latest first."""
    found: dict[date, list[Dated]] = {}
    for one in sorted(dated, key=_in_order):
        found.setdefault(one[1].replace(day=1), []).append(one)
    return [(name_of(m), found[m][::-1]) for m in sorted(found, reverse=True)]


@dataclass
class Bar:
    entry: Entry
    first: date
    last: date
    left: float  # both in per cent of the whole width
    width: float


@dataclass
class Bars:
    ticks: list[tuple[str, float]]
    rows: list[Bar]
    today: float | None


def bars(dated: list[Dated], today: date) -> Bars | None:
    """The entries as bars on one scale, the earliest first; None when there is none."""
    dated = [d for d in dated if d[1] <= LAST_DAY]
    if not dated:
        return None
    first = min(d[1] for d in dated).replace(day=1)
    # "Until further notice" is often written as the end of the year 9999.
    far = min(max(today, *(d[1] for d in dated)), LAST_DAY - timedelta(days=OPEN))
    far += timedelta(days=OPEN)
    last = beside(min(far, max(d[2] for d in dated)), 1)  # the day after the last month
    whole = (last - first).days

    def _at(days: int) -> float:
        return round(min(days / whole, 1) * 100, 3)

    rows = []
    for entry, begins, ends in sorted(dated, key=_in_order):
        left, right = _at((begins - first).days), _at((ends - first).days + 1)
        rows.append(Bar(entry, begins, ends, left, round(right - left, 3)))
    ticks = [(label, _at((day - first).days)) for label, day in _ticks(first, last)]
    return Bars(ticks, rows, _at((today - first).days) if first <= today < last else None)


def _ticks(first: date, last: date) -> Iterator[tuple[str, date]]:
    """Where a scale is labelled: months, quarters or years, at most a dozen or so."""
    months = (last.year - first.year) * 12 + last.month - first.month
    step = next((n for n in STEPS if months <= 12 * n), STEPS[-1])
    day = first
    while day < last:
        if step >= 12 and day.month == 1 or (step < 12 and (day.month - 1) % step == 0):
            if step < 12 or day.year % (step // 12) == 0:
                year = f" {day.year}" if day.month == 1 or day == first else ""
                label = f"{MONTHS[day.month][:3]}{year}" if step < 12 else str(day.year)
                yield label, day
        day = beside(day, 1)


# ---- in words --------------------------------------------------------------------------------


def said(first: date, last: date) -> str:
    """A span of days, as short as it can be said: 3–5 Mar 2026."""
    if first == last:
        return f"{first.day} {MONTHS[first.month][:3]} {first.year}"
    begins = f"{first.day}"
    if (first.year, first.month) != (last.year, last.month):
        begins += f" {MONTHS[first.month][:3]}"
    if first.year != last.year:
        begins += f" {first.year}"
    dash = "–" if begins.isdigit() else " – "
    return f"{begins}{dash}{last.day} {MONTHS[last.month][:3]} {last.year}"
