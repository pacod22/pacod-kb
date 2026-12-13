"""Many entries at once, from rows of plain text: a table that someone exported elsewhere.

What the cells say is read more freely than what is typed into a form: dates and numbers as
other programs write them, the titles of other entries for links. A cell that cannot be read is
left out, and said to be; a row is left out when what an entry needs is missing.
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass, field
from typing import Any, Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import entries
from kb_api.access import Access
from kb_api.db import Entry, Space
from kb_api.errors import Refused
from kb_api.fields import BadValue, FieldDef, definition, fold, read, tidy
from kb_api.spaces import visible
from kb_api.types import usable

ROWS_MAX = 2000

# What to do with a row whose entry is there already: leave the entry as it is, or give it
# what the row says.
Existing = Literal["skip", "update"]


@dataclass(frozen=True)
class Row:
    title: str
    cells: dict[str, str]  # by the field's key


@dataclass
class Outcome:
    """What became of a row: ``add``, ``change``, ``same`` (nothing to change), ``skip`` (there
    already) or ``wrong``; and what of it was left out, field -> why ("title": of the title)."""

    what: str
    title: str
    left_out: dict[str, str] = field(default_factory=dict)


def take_in(
    s: Session, access: Access, space_id: str, type_id: str, rows: list[Row], existing: Existing
) -> list[Outcome]:
    space = visible(s, access, space_id, "write")
    of = definition(usable(s, space, type_id).definition)
    here = {f.key: f for f in of.here(space.kind) if f.kind != "file"}
    if unknown := {key for row in rows for key in row.cells} - set(here):
        raise Refused(422, "bad_field", f"There is no field “{min(unknown)}” here.")
    cells = _Cells(s, access, space, here.values(), rows)
    there = There(s, space, type_id, here.values())
    out = []
    for row in rows:
        title = tidy(row.title)
        values, left_out = cells.read(row)
        entry = there.find(title, values)
        if entry is not None and existing == "skip":
            out.append(Outcome("skip", title))
            continue
        filled = entries.Filled(title, values)
        try:
            with s.begin_nested():  # a row that is refused leaves nothing behind
                if entry is None:
                    entry, what = entries.add(s, access, space_id, type_id, filled), "add"
                else:
                    before = entry.version
                    entry = entries.change(s, access, entry.id, before, filled)
                    what = "same" if entry.version == before else "change"
        except Refused as exc:
            if exc.status != 422:
                raise
            what, wrong = "wrong", exc.fields or {"title": exc.message}
            left_out = {**wrong, **left_out}
        else:
            if what == "add":
                there.put(entry.id, title, values)
                cells.put(entry)
        out.append(Outcome(what, title, left_out))
    return out


# ---- which entry a row is about --------------------------------------------------------------


class There:
    """The entries of the type that are there already."""

    def __init__(
        self, s: Session, space: Space, type_id: str, here: Iterable[FieldDef]
    ) -> None:
        self.s = s
        self.emails = [f.key for f in here if f.kind == "email"][:1]
        self.titled: dict[str, list[tuple[str, str]]] = defaultdict(list)  # title -> id, email
        query = select(Entry).where(
            Entry.space_id == space.id, Entry.type_id == type_id, Entry.status == "active"
        )
        for entry in s.scalars(query.order_by(Entry.created_at, Entry.id)):
            self.put(entry.id, entry.title, json.loads(entry.data))

    def _email(self, values: dict[str, Any]) -> str:
        return fold(next((str(values[k]) for k in self.emails if k in values), ""))

    def put(self, entry_id: str, title: str, values: dict[str, Any]) -> None:
        self.titled[fold(title)].append((entry_id, self._email(values)))

    def find(self, title: str, values: dict[str, Any]) -> Entry | None:
        """One with the same title; not if both have an email address, and not the same one:
        people can share a name."""
        email = self._email(values)
        found = self.titled.get(fold(title), []) if title else []
        # Of several, the one that surely is it.
        for entry_id, other in sorted(found, key=lambda x: x[1] != email):
            if not email or not other or email == other:
                return self.s.get(Entry, entry_id)
        return None


# ---- what a cell says ------------------------------------------------------------------------

_WORDS = {"yes": True, "y": True, "true": True, "x": True, "1": True,
          "no": False, "n": False, "false": False, "0": False}  # fmt: skip
_SIGNS = {"€": "EUR", "$": "USD", "£": "GBP"}
_MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
_SITE = re.compile(r"[\w-]+(\.[\w-]+)+([/?#]\S*)?")
_SLASHED = re.compile(r"(\d{1,2})([/-])(\d{1,2})\2(\d{4})")
# The time of day after a date.
_CLOCK = re.compile(r"[T ]+\d{1,2}:\d{2}.*$")


Titled = dict[str, list[Entry]]  # entries by their folded title


def linkable(s: Session, reader: entries.Reader) -> Titled:
    """The entries the person can see, by their folded title: what links can lead to."""
    titled: Titled = defaultdict(list)
    query = select(Entry).where(Entry.space_id.in_(reader.spaces), Entry.status == "active")
    for entry in s.scalars(query):
        titled[fold(entry.title)].append(entry)
    return titled


class _Cells:
    """Reads cells. Some can only be told from the others in their column: whether 3/4/2026 is
    in April or in March."""

    def __init__(
        self, s: Session, access: Access, space: Space, here: Iterable[FieldDef],
        rows: list[Row], titled: Titled | None = None,
    ) -> None:  # fmt: skip
        """*titled*: the entries links can lead to, shared with the cells of other types."""
        self.fields = {f.key: f for f in here}
        self.space = space
        self.reader = entries.Reader(s, access)
        self.day_first: dict[str, bool | None] = {
            f.key: _day_first(row.cells.get(f.key, "") for row in rows)
            for f in self.fields.values()
            if f.kind == "date"
        }
        # What links can lead to, by its title.
        self.titled: Titled = titled if titled is not None else defaultdict(list)
        used = {key for row in rows for key, cell in row.cells.items() if cell.strip()}
        if titled is None and any(
            f.kind == "link" and f.key in used for f in self.fields.values()
        ):
            self.titled.update(linkable(s, self.reader))

    def put(self, entry: Entry) -> None:
        """An entry that links can lead to from now on."""
        self.titled[fold(entry.title)].append(entry)

    def read(self, row: Row) -> tuple[dict[str, Any], dict[str, str]]:
        """The values of a row, and why some are left out."""
        values: dict[str, Any] = {}
        left_out: dict[str, str] = {}
        for key, cell in row.cells.items():
            if not cell.strip():
                continue
            one = self.fields[key]
            try:
                value = self._links(one, cell) if one.kind == "link" else self._value(one, cell)
            except BadValue as exc:
                left_out[key] = f"“{_short(cell)}”: {exc}"
                continue
            if value is not None:
                values[key] = value
        return values, left_out

    def _value(self, one: FieldDef, cell: str) -> Any:
        text = tidy(cell).removeprefix("'")  # a spreadsheet's way to say that it is text
        given: Any = cell if one.long else text
        if one.kind == "number":
            given = _number(text)
        elif one.kind == "date":
            given = _date(text, self.day_first[one.key])
        elif one.kind == "choice":
            given = next((c for c in one.choices if fold(c) == fold(text)), text)
        elif one.kind == "yes_no":
            given = _WORDS.get(fold(text))
            if given is None:
                raise BadValue("This is yes or no.")
        elif one.kind == "web" and _SITE.fullmatch(text):
            given = f"https://{text}"
        elif one.kind == "email":
            given = text.removeprefix("mailto:")
        elif one.kind == "money":
            given = _money(text)
        elif one.kind == "tags":
            given = re.sub(r"[;\n]", ",", cell)
        return read(one, given)

    def _links(self, one: FieldDef, cell: str) -> list[str]:
        """Titles of other entries, with semicolons or on lines of their own."""
        ids = []
        whole = self._leads_to(one, cell)
        for title in [cell] if whole else re.split(r"[;\n]", cell):
            if not tidy(title):
                continue
            found = self._leads_to(one, title)
            if not found:
                raise BadValue(f"There is no “{_short(title)}” for this to lead to.")
            # The same name in several spaces: the one right here, if there is just one.
            near = [e for e in found if e.space_id == self.space.id] or found
            if len(near) > 1:
                raise BadValue(f"There is more than one “{_short(title)}”.")
            ids.append(near[0].id)
        return ids

    def _leads_to(self, one: FieldDef, title: str) -> list[Entry]:
        found = self.titled.get(fold(title), [])
        return [e for e in found if not one.to or self.reader.type(e.type_id).key in one.to]


Cells = _Cells  # for kb_api/extracting.py, which reads what a document says as cells


def _short(text: str) -> str:
    text = tidy(text)
    return text if len(text) <= 60 else text[:59] + "…"


_TWO_WAYS = "This can be read in two ways. Write it like {}."


def _number(text: str, *, places: int = 3) -> str:
    """With or without marks between the thousands, as 1,250.50 and 1.250,50 and 1 250,50.

    *places*: how many digits there can be after the point."""
    digits = re.sub(r"[\s'’]", "", text)
    if places > 2 and re.fullmatch(r"[+-]?[1-9]\d{0,2}[.,]\d{3}", digits):
        raise BadValue(_TWO_WAYS.format("1250 or 1250.0"))
    for thousands, point in ((",", "."), (".", ",")):
        grouped = rf"[+-]?[1-9]\d{{0,2}}(\{thousands}\d{{3}})+(\{point}\d+)?"
        if re.fullmatch(grouped, digits):
            return digits.replace(thousands, "").replace(point, ".")
    if re.fullmatch(r"[+-]?\d+,\d+", digits):
        return digits.replace(",", ".")
    return digits


def _money(text: str) -> dict[str, str]:
    currency = "".join(_SIGNS[c] for c in text if c in _SIGNS) or "".join(
        re.findall(r"[^\W\d_]+", text)
    )
    if not currency or not re.search(r"\d", text):
        raise BadValue("This is an amount and a currency, like 1250 EUR.")
    amount = re.sub(r"[^\d.,'’\s+-]", "", text)
    return {"amount": _number(amount, places=2), "currency": currency}


def _day_first(cells: Iterable[str]) -> bool | None:
    """Whether a column writes the day before the month, with slashes; None: it does not say."""
    said = set()
    for cell in cells:
        if match := _SLASHED.match(tidy(cell)):
            first, second = int(match[1]), int(match[3])
            if first > 12 or second > 12:
                said.add(first > 12)
    return said.pop() if len(said) == 1 else None


def _date(text: str, day_first: bool | None) -> str:
    text = _CLOCK.sub("", text)
    if match := re.fullmatch(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", text):
        year, month, day = match[1], match[2], match[3]
    elif match := re.fullmatch(r"(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})", text):
        day, month, year = match[1], match[2], match[3]
    elif match := _SLASHED.fullmatch(text):
        day, month, year = match[1], match[3], match[4]
        if int(day) > 12 or int(month) > 12:
            day_first = int(day) > 12
        elif day_first is None and int(day) != int(month):
            raise BadValue(_TWO_WAYS.format("2026-03-31"))
        if not day_first:
            day, month = month, day
    else:
        words = re.findall(r"\d+|[a-z]+", fold(text))
        numbers = [w for w in words if w.isdigit()]
        named = [w[:3] for w in words if w[:3] in _MONTHS]
        if len(words) != 3 or len(numbers) != 2 or len(named) != 1 or len(numbers[1]) != 4:
            return text  # kb_api/fields.py says what is wrong with it
        (day, year), month = numbers, str(_MONTHS.index(named[0]) + 1)
    return f"{year}-{month:0>2}-{day:0>2}"
