"""Tables that other programs export, as CSV: what a file says, and which of its columns go with
which of a type's fields."""

from __future__ import annotations

import csv
import io
import re
import unicodedata
from dataclasses import dataclass
from itertools import islice
from typing import Any

Field = dict[str, Any]

BYTES_MAX = 5_000_000
ROWS_MAX = 2000  # as kb_api/importing.py says too
COLUMNS_MAX = 100

TITLE = "title"  # where a column can go, besides "f." and a field's key


class NotATable(Exception):  # noqa: N818 - an answer
    """The file cannot be read, with a sentence for the person."""


@dataclass
class Table:
    columns: list[str]
    rows: list[list[str]]  # as many cells each as there are columns
    lines: list[int]  # where in the file each row begins


def read(data: bytes) -> Table:
    if len(data) > BYTES_MAX:
        raise NotATable(f"The file is too large: {BYTES_MAX // 1_000_000} MB at most.")
    if data.startswith((b"PK\x03\x04", b"\xd0\xcf\x11\xe0")):
        raise NotATable("This is a spreadsheet. Save it as CSV first, and choose that file.")
    text = _text(data)
    if "\0" in text:
        raise NotATable("This is not a CSV file.")
    records = _records(text)
    if not records:
        raise NotATable("There is nothing in this file.")
    (_, names), rows = records[0], records[1:]
    if len(names) > COLUMNS_MAX:
        raise NotATable(f"There are too many columns: {COLUMNS_MAX} at most.")
    if not rows:
        raise NotATable("There is only one line in this file: the names of the columns.")
    if len(rows) > ROWS_MAX:
        raise NotATable(
            f"There are {len(rows)} rows. Split the file: {ROWS_MAX} at most in one go."
        )
    width = len(names)
    return Table(
        columns=[" ".join(name.split()) or f"Column {n}" for n, name in enumerate(names, 1)],
        rows=[[*cells, *[""] * width][:width] for _, cells in rows],
        lines=[line for line, _ in rows],
    )


# ---- bytes ------------------------------------------------------------------------------------


def _text(data: bytes) -> str:
    try:
        if data.startswith((b"\xff\xfe", b"\xfe\xff")):
            return data.decode("utf-16")
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        # What older programs write on Windows, where letters have one byte each.
        cyrillic = data.decode("cp1251", "replace")
        return cyrillic if _is_cyrillic(cyrillic) else data.decode("cp1252", "replace")


def _is_cyrillic(text: str) -> bool:
    """Whether most letters that are not English stand next to each other: in Cyrillic words
    they do, the accents of Western languages mostly stand alone."""
    foreign = sum(1 for c in text if not c.isascii() and c.isalpha())
    inside = sum(len(x) for x in re.findall(r"[Ѐ-ӿ]{3,}", text))
    return inside > foreign / 2


# ---- cells ------------------------------------------------------------------------------------


def _records(text: str) -> list[tuple[int, list[str]]]:
    """Every record that is not blank, with the line it begins on."""
    skipped = 0
    if match := re.match(r"sep=(.)\r?\n", text):  # Excel's own way to name the separator
        text, skipped, separator = text[match.end() :], 1, match[1]
    else:
        separator = _separator(text)
    found = []
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=separator)
    begins = 1
    try:
        for cells in reader:
            if any(c.strip() for c in cells):
                found.append((begins + skipped, cells))
            begins = reader.line_num + 1
    except csv.Error as exc:
        raise NotATable(f"This is not a CSV file: line {begins + skipped} is wrong.") from exc
    return found


def _separator(text: str) -> str:
    """What stands between the cells: what divides the first lines the most evenly."""

    def _score(separator: str) -> tuple[int, int]:
        reader = csv.reader(io.StringIO(text, newline=""), delimiter=separator)
        try:
            counts = [len(cells) for cells in islice(reader, 30) if cells]
        except csv.Error:
            return 0, 0
        if not counts or counts[0] < 2:
            return 0, 0
        return sum(c == counts[0] for c in counts), counts[0]

    return max(",;\t|", key=_score)


# ---- which column is which --------------------------------------------------------------------

# Names for the same thing, as address books and spreadsheets use them; the closest first.
_NAMES = ({"name", "fullname", "displayname"}, {"title", "subject", "heading"})
_FIRST_NAME = {"firstname", "givenname", "forename"}
_LAST_NAME = {"lastname", "familyname", "surname"}
_SAME = [
    {"email", "emailaddress", "mail"},
    {"mobile", "mobilephone", "cell", "cellphone"},
    {"phone", "phonenumber", "telephone", "businessphone", "workphone", "mobile", "mobilephone",
     "cell", "cellphone"},
    {"web", "website", "webpage", "homepage", "url", "link"},
    {"organisation", "organization", "organisationname", "organizationname", "company",
     "companyname", "employer", "firm"},
    {"role", "position", "jobtitle", "job", "function", "organizationtitle"},
    {"notes", "note", "comment", "comments", "remarks"},
    {"about", "description", "summary"},
    {"tags", "labels", "keywords", "categories", "topics"},
    {"status", "state"},
    {"start", "starts", "startdate", "begins", "from"},
    {"end", "ends", "enddate", "finish", "until"},
    {"date", "day", "when"},
    {"place", "location", "city"},
    {"price", "cost", "amount", "fee"},
]  # fmt: skip
_BY_KIND = {"email": "email", "phone": "phone", "web": "website", "tags": "tags"}


def _bare(name: str) -> str:
    """“E-mail 1 - Value” and “Email” are the same."""
    text = unicodedata.normalize("NFKD", name).casefold()
    return re.sub(r"value$", "", "".join(c for c in text if c.isalpha()))


def _distance(one: str, other: str) -> int | None:
    """How far two names are apart; None: they have nothing to do with each other."""
    return next((n for n, names in enumerate(_SAME) if one in names and other in names), None)


def guess(columns: list[str], fields: list[Field], title_label: str) -> list[str]:
    """Where each column goes: ``title``, ``f.`` and a field's key, or nowhere (blank)."""
    bare = [_bare(c) for c in columns]
    out = [""] * len(columns)
    open_ = {f["key"]: f for f in fields}  # those no column goes to yet

    def _take(n: int, field: Field) -> None:
        out[n] = f"f.{field['key']}"
        del open_[field["key"]]

    # First what is called the same, then the title, then what is called alike.
    for n, name in enumerate(bare):
        if name and name == _bare(title_label) and TITLE not in out:
            out[n] = TITLE
        elif name and (
            same := next((f for f in open_.values() if name in (_bare(f["label"]), f["key"])), None)
        ):
            _take(n, same)
    if TITLE not in out:
        free = [(n, name) for n, name in enumerate(bare) if not out[n]]
        full, other = ([n for n, name in free if name in names] for names in _NAMES)
        parts = [n for n, name in free if name in _FIRST_NAME | _LAST_NAME]
        for n in full[:1] or parts or other[:1]:
            out[n] = TITLE
    for n, name in enumerate(bare):
        if out[n] or not name:
            continue
        alike = [
            (far, f)
            for f in open_.values()
            for called in (_bare(f["label"]), _BY_KIND.get(f["kind"], ""))
            if (far := _distance(name, called)) is not None
        ]
        if alike:
            _take(n, min(alike, key=lambda x: x[0])[1])
    if TITLE not in out and "" in out:
        out[out.index("")] = TITLE
    return out


def rows(table: Table, going: list[str], fields: list[Field]) -> list[dict[str, Any]]:
    """The rows as kb-api takes them in, the columns *going* where each of them does."""
    kinds = {f"f.{f['key']}": f for f in fields}

    def _joined(cells: list[str], field: Field) -> str:
        filled = [c for c in cells if c.strip()]
        if field["kind"] in ("tags", "link"):
            return ";".join(filled)
        return "\n".join(filled) if field["long"] else next(iter(filled), "")

    out = []
    for cells in table.rows:
        held: dict[str, list[str]] = {}
        for where, cell in zip(going, cells, strict=True):
            held.setdefault(where, []).append(cell)
        out.append(
            {
                "title": " ".join(c.strip() for c in held.get(TITLE, []) if c.strip())[:2000],
                "cells": {
                    field["key"]: cell
                    for where, field in kinds.items()
                    if where in held and (cell := _joined(held[where], field))
                },
            }
        )
    return out
