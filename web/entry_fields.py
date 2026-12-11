"""The fields of an entry on screen: reading a form into values, and showing values.

A field's control is named ``f.`` and the field's key; an amount of money has two, ``….amount``
and ``….currency``; a link field has one hidden control for each entry it leads to, and a blank
one, so that a form always says which fields it had.
"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Any
from urllib.parse import urlsplit

from starlette.datastructures import FormData

Field = dict[str, Any]

# What the kinds of field are called.
KINDS: dict[str, str] = {
    "text": "Text",
    "number": "Number",
    "date": "Date",
    "choice": "Choice",
    "yes_no": "Yes or no",
    "link": "Link to other entries",
    "web": "Web address",
    "email": "Email",
    "phone": "Phone",
    "money": "Amount of money",
    "tags": "Tags",
    "file": "Files",
}
SHOWN_TO: dict[str, str] = {
    "agents": "Everyone and agents",
    "colleagues": "Everyone, but no agents",
    "owner": "Only the owner of a private space",
}

# The ways a list of entries is shown: what each is called, and its icon.
VIEWS: dict[str, tuple[str, str]] = {
    "table": ("Table", "table"),
    "cards": ("Cards", "layout-grid"),
    "board": ("Board", "square-kanban"),
    "calendar": ("Calendar", "calendar"),
    "timeline": ("Timeline", "chart-gantt"),
    "glossary": ("Glossary", "a-large-small"),
    "graph": ("Links", "waypoints"),
}


def here(fields: Iterable[Field], space_kind: str) -> list[Field]:
    """The fields an entry has in a space of this kind (as kb_api/fields.py says too)."""
    return [
        f
        for f in fields
        if not f["hidden"] and (f["shown_to"] != "owner" or space_kind == "private")
    ]


def columns(of: dict[str, Any], space_kind: str) -> list[Field]:
    """The fields a list of entries shows."""
    fields = [
        f for f in here(of["fields"], space_kind) if not f["long"] and f["kind"] != "file"
    ]
    return [f for f in fields if f["in_lists"]] or fields[:4]


def _dates(of: dict[str, Any], space_kind: str) -> tuple[str, str]:
    """The fields with the first and the last day; blank without one."""
    dates = [f["key"] for f in here(of["fields"], space_kind) if f["kind"] == "date"]
    ends = of["ends"] if of["ends"] in dates else ""
    starts = of["starts"] if of["starts"] in dates else ""
    return starts or next((key for key in dates if key != ends), ""), ends


def starts(of: dict[str, Any], space_kind: str) -> str:
    return _dates(of, space_kind)[0]


def lasts(of: dict[str, Any], space_kind: str) -> bool:
    """Whether its entries have a last day too."""
    return bool(_dates(of, space_kind)[1])


def span(
    of: dict[str, Any], space_kind: str, values: dict[str, Any]
) -> tuple[date, date] | None:
    """The first and the last day of an entry (as kb_api/fields.py says too)."""
    starts, ends = _dates(of, space_kind)
    first, last = values.get(starts), values.get(ends)
    if not first:
        return None
    return date.fromisoformat(first), date.fromisoformat(max(first, last or first))


def columns_by(of: dict[str, Any], space_kind: str) -> Field | None:
    """The field whose choices are the columns of a board."""
    choices = [f for f in here(of["fields"], space_kind) if f["kind"] == "choice"]
    named = [f for f in choices if f["key"] == of["board_by"]]
    return next(iter(named or choices), None)


def main_text(of: dict[str, Any], space_kind: str) -> Field | None:
    """The field that says what an entry is, for a glossary."""
    texts = [f for f in here(of["fields"], space_kind) if f["kind"] == "text"]
    return next((f for f in texts if f["long"]), next(iter(texts), None))


def views(of: dict[str, Any], space_kind: str) -> list[str]:
    """The ways a list of them can be shown, in the order of the type."""
    impossible = set()
    if columns_by(of, space_kind) is None:
        impossible.add("board")
    if not starts(of, space_kind):
        impossible |= {"calendar", "timeline"}
    found = [v for v in of["views"] if v in VIEWS and v not in impossible]
    return found if set(found) - {"graph"} else ["table", *found]


def from_form(form: FormData, fields: Iterable[Field]) -> dict[str, Any]:
    """What was filled in, for the fields that were in the form."""
    values: dict[str, Any] = {}
    for field in fields:
        key, name = field["key"], f"f.{field['key']}"
        if field["kind"] == "money":
            if f"{name}.amount" in form:
                values[key] = {
                    "amount": str(form[f"{name}.amount"]),
                    "currency": str(form.get(f"{name}.currency", "")),
                }
        elif field["kind"] == "file" or name not in form:
            continue
        elif field["kind"] == "link":
            values[key] = [str(x) for x in form.getlist(name) if x]
        elif field["kind"] == "yes_no":
            values[key] = {"yes": True, "no": False}.get(str(form[name]))
        else:
            values[key] = str(form[name])
    return values


def grouped(amount: str) -> str:
    """A number with its thousands apart: 1250000.5 as 1,250,000.5."""
    try:
        return f"{Decimal(amount):,f}"
    except (InvalidOperation, ValueError):
        return amount


def site(url: str) -> str:
    """The part of a web address a person goes by."""
    try:
        return (urlsplit(url).hostname or url).removeprefix("www.")
    except ValueError:
        return url
