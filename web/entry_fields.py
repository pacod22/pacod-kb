"""The fields of an entry on screen: reading a form into values, and showing values.

A field's control is named ``f.`` and the field's key; an amount of money has two, ``….amount``
and ``….currency``; a link field has one hidden control for each entry it leads to, and a blank
one, so that a form always says which fields it had.
"""

from __future__ import annotations

from collections.abc import Iterable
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
    "agents": "Everyone here, and agents",
    "colleagues": "Everyone here, but no agents",
    "owner": "Only the owner of a private space",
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
