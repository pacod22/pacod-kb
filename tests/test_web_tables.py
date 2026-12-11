"""Files that other programs export, as tables (web/tables.py)."""

from __future__ import annotations

from typing import Any

import pytest

from kb_api.importing import ROWS_MAX
from web import tables


def test_kb_api_takes_as_many_rows() -> None:
    assert tables.ROWS_MAX == ROWS_MAX


@pytest.mark.parametrize("separator", [",", ";", "\t", "|"])
def test_separators(separator: str) -> None:
    text = separator.join(["Name", "City"]) + "\n" + separator.join(["Ada", "Paris; or, so"])
    if separator in ",;":
        text = text.replace("Paris; or, so", '"Paris; or, so"')
    table = tables.read(text.encode())
    assert (table.columns, table.rows) == (["Name", "City"], [["Ada", "Paris; or, so"]])


def test_the_separator_is_what_divides_lines_evenly() -> None:
    table = tables.read(b"Name;About, in short;City\nAda;one, two, three;Paris\nBob;;Rome\n")
    assert table.columns == ["Name", "About, in short", "City"]
    table = tables.read(b"Name\nAda, the first\nBob\n")
    assert table.columns == ["Name"] and [r[0] for r in table.rows] == ["Ada", "Bob"]
    # Excel's own line says it.
    table = tables.read(b"sep=|\r\nName|City;Country\r\nAda|Paris;France\r\n")
    assert table.columns == ["Name", "City;Country"] and table.lines == [3]


@pytest.mark.parametrize(
    "encoding", ["utf-8", "utf-8-sig", "utf-16", "utf-16-le-bom", "utf-16-be-bom"]
)
def test_unicode(encoding: str) -> None:
    text = "Name,City\nÅsa Öberg,София\n"
    if encoding.endswith("bom"):
        data = ("﻿" + text).encode(encoding.removesuffix("-bom"))
    else:
        data = text.encode(encoding)
    table = tables.read(data)
    assert (table.columns, table.rows) == (["Name", "City"], [["Åsa Öberg", "София"]])


@pytest.mark.parametrize(
    ("encoding", "name"),
    [
        ("cp1251", "Георги Иванов"), ("cp1251", "Иво Ян, ЕООД"),
        ("cp1252", "Åsa Öberg"), ("cp1252", "Jürgen Müßig"), ("cp1252", "Renée d’Été – 5 €"),
    ],
)  # fmt: skip
def test_letters_of_one_byte(encoding: str, name: str) -> None:
    table = tables.read(f'Name;City\n"{name}";Sofia\n'.encode(encoding))
    assert table.rows == [[name, "Sofia"]]


def test_rows_and_lines() -> None:
    table = tables.read(
        b'\n,,\nName,,City\nAda,x\n\n"Two\nlines",y,Rome,more\r\n , \nBob,,\n'
    )
    assert table.columns == ["Name", "Column 2", "City"]
    assert table.rows == [["Ada", "x", ""], ["Two\nlines", "y", "Rome"], ["Bob", "", ""]]
    assert table.lines == [4, 6, 9]


def _fields(*named: str, **more: str) -> list[dict[str, Any]]:
    return [
        {"key": label.lower(), "label": label, "kind": more.get(label, "text"), "long": False}
        for label in named
    ]


@pytest.mark.parametrize(
    ("columns", "goes"),
    [
        # The title: called so, or like a name, or in two parts, or else the first left over.
        (["City", "Company name"], ["f.city", "title"]),
        (["Full Name", "Title", "City"], ["title", "", "f.city"]),
        (["Title", "First Name", "Middle Name", "Last Name"], ["", "title", "", "title"]),
        (["Subject", "City"], ["title", "f.city"]),
        (["City", "What", "Why"], ["f.city", "title", ""]),
        (["City"], ["f.city"]),
        # A field goes to one column.
        (["Name", "City", "City", "Town"], ["title", "f.city", "", ""]),
        # What address books export.
        (["Display Name", "E-mail 1 - Label", "E-mail 1 - Value", "E-mail 2 - Value",
          "Mobile Phone", "Business Phone", "Web Page", "Organization Title", "Categories"],
         ["title", "", "f.email", "", "f.mobile", "f.phone", "f.site", "f.role", "f.labels"]),
        (["Name", "EMAIL", "phone", "Stadt"], ["title", "f.email", "f.phone", ""]),
    ],
)  # fmt: skip
def test_which_column_is_which(columns: list[str], goes: list[str]) -> None:
    fields = _fields(
        "Email", "Phone", "Mobile", "Site", "City", "Role", "Labels",
        Email="email", Phone="phone", Mobile="phone", Site="web", Labels="tags",
    )  # fmt: skip
    title = "Company name" if "Company name" in columns else "Person"
    assert tables.guess(columns, fields, title) == goes


def test_rows_for_kb_api() -> None:
    fields = _fields("City", "Tags", "About", "See", Tags="tags", See="link")
    fields[2]["long"] = True
    table = tables.Table(
        [str(n) for n in range(10)],
        [["Ada ", " Lovelace", "Paris", "Rome", "a", "b;c", "One.", "Two.", "X", "Y"],
         ["", "Bob", "", "Rome", "", "", "", "", " ", "z"]],
        [2, 3],
    )  # fmt: skip
    going = ["title", "title", "f.city", "f.city", "f.tags", "f.tags", "f.about", "f.about",
             "f.see", "f.see"]  # fmt: skip
    assert tables.rows(table, going, fields) == [
        {"title": "Ada Lovelace", "cells": {"city": "Paris", "tags": "a;b;c",
                                            "about": "One.\nTwo.", "see": "X;Y"}},
        {"title": "Bob", "cells": {"city": "Rome", "see": "z"}},
    ]  # fmt: skip
    # What goes nowhere is left out.
    assert tables.rows(table, ["title", *[""] * 9], fields)[0] == {"title": "Ada", "cells": {}}
