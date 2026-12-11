"""What a type of entry is made of, and what its fields take (kb_api/fields.py)."""

from __future__ import annotations

from typing import Any

import pytest
from pydantic import ValidationError

from kb_api.fields import (
    KINDS,
    BadValue,
    Definition,
    FieldDef,
    fold,
    index_text,
    links,
    plain,
    read,
    search_text,
)


def _field(kind: str, **more: Any) -> FieldDef:
    if kind == "choice":
        more.setdefault("choices", ["Open", "Won"])
    return FieldDef.model_validate({"key": "x", "label": "X", "kind": kind, **more})


GOOD: list[tuple[str, Any, Any]] = [
    ("text", "  Two\n words\t here ", "Two words here"),
    ("text", "é", "é"),
    ("text", "a\x00b\x1bc\ud800d", "abcd"),
    ("text", "   ", None),
    ("number", "12.50", "12.5"),
    ("number", 12, "12"),
    ("number", 0.1, "0.1"),
    ("number", "-0", "0"),
    ("number", "1e3", "1000"),
    ("number", " ", None),
    ("date", "2026-03-31", "2026-03-31"),
    ("date", " ", None),
    ("choice", "Won", "Won"),
    ("yes_no", True, True),
    ("yes_no", False, False),
    ("web", " https://example.com/a?b=c#d ", "https://example.com/a?b=c#d"),
    ("web", "HTTP://EXAMPLE.COM", "HTTP://EXAMPLE.COM"),
    ("email", "ada@example.test", "ada@example.test"),
    ("phone", "+359 88 123-45 67 ext. 9", "+359 88 123-45 67 ext. 9"),
    ("money", {"amount": "1500.00", "currency": "eur"}, {"amount": "1500", "currency": "EUR"}),
    ("money", {"amount": 0, "currency": "EUR"}, {"amount": "0", "currency": "EUR"}),
    ("money", {"amount": "", "currency": "EUR"}, None),
    ("money", {"amount": None}, None),
    ("tags", "red, green ,, Red", ["red", "green"]),
    ("tags", ["red", " green "], ["red", "green"]),
    ("tags", " , ", None),
]  # fmt: skip

BAD: list[tuple[str, Any]] = [
    ("text", 5),
    ("text", "x" * 501),
    ("number", "twelve"),
    ("number", "1,5"),
    ("number", True),
    ("number", "NaN"),
    ("number", "Infinity"),
    ("number", "1e999999"),
    ("number", "1" * 31),
    ("number", {}),
    ("date", "31.03.2026"),
    ("date", "2026-02-30"),
    ("date", "20260331"),
    ("date", "2026-W01-1"),
    ("date", 20260331),
    ("choice", "open"),
    ("choice", ["Open"]),
    ("yes_no", "yes"),
    ("yes_no", 1),
    ("web", "example.com"),
    ("web", "javascript:alert(1)"),
    ("web", "ftp://example.com"),
    ("web", "https://"),
    ("web", "https://[bad"),
    ("web", "https://exam ple.com"),
    ("email", "ada"),
    ("email", "ada@example"),
    ("email", "ada@example.test, bob@example.test"),
    ("email", "Ada <ada@example.test>"),
    ("phone", "none"),
    ("phone", "<script>123"),
    ("money", "12 EUR"),
    ("money", {"amount": "12"}),
    ("money", {"amount": "12", "currency": "euro"}),
    ("money", {"amount": "x", "currency": "EUR"}),
    ("money", {"amount": "12", "currency": "EUR", "more": 1}),
    ("tags", 5),
    ("tags", [1]),
    ("tags", ["x" * 51]),
    ("tags", ["a,b"]),
    ("tags", [f"tag {n}" for n in range(31)]),
]


@pytest.mark.parametrize(("kind", "given", "kept"), GOOD)
def test_what_a_field_takes(kind: str, given: Any, kept: Any) -> None:
    found = read(_field(kind), given)
    assert found == kept and type(found) is type(kept)
    # What is kept can be saved again as it is.
    assert read(_field(kind), kept) == kept
    plain(found).encode()


@pytest.mark.parametrize(("kind", "given"), BAD)
def test_what_a_field_does_not_take(kind: str, given: Any) -> None:
    with pytest.raises(BadValue):
        read(_field(kind), given)


@pytest.mark.parametrize("kind", [k for k in KINDS if k not in ("link", "file")])
def test_nothing_is_nothing(kind: str) -> None:
    assert [read(_field(kind), x) for x in (None, "", [])] == [None, None, None]


def test_every_kind_is_tried() -> None:
    assert {kind for kind, *_ in GOOD} == {kind for kind, _ in BAD} == set(KINDS) - {"link", "file"}


def test_a_long_text_keeps_its_lines() -> None:
    field = _field("text", long=True)
    assert read(field, " One\r\n\r\n  two\rthree ") == "One\n\n  two\nthree"
    with pytest.raises(BadValue):
        read(field, "x" * 50_001)


def test_a_choice_no_longer_offered_may_stay() -> None:
    assert read(_field("choice"), "Lost", before="Lost") == "Lost"
    with pytest.raises(BadValue):
        read(_field("choice"), "Lost", before="Open")


def test_links() -> None:
    assert links(None) == links("") == links([]) == []
    assert links(["a", "b", "a", ""]) == ["a", "b"]
    for bad in ("a", [1], {"a": 1}, [f"e{n}" for n in range(101)]):
        with pytest.raises(BadValue):
            links(bad)


# ---- types ---------------------------------------------------------------------------------


def _type(**more: Any) -> Definition:
    body = {"name": "Thing", "plural": "Things", "fields": [_A, _B], **more}
    return Definition.model_validate(body)


_A = {"key": "a", "label": "A", "kind": "text"}
_B = {"key": "b", "label": "B", "kind": "date", "shown_to": "owner"}


@pytest.mark.parametrize(
    "more",
    [
        {"name": " "},
        {"plural": "x" * 61},
        {"icon": "<b>"},
        {"views": []},
        {"views": ["table", "table"]},
        {"views": ["carousel"]},
        {"columns": ["c"]},
        {"nonsense": 1},
        {"fields": [_A, _A]},
        {"fields": [{**_A, "key": "A"}]},
        {"fields": [{**_A, "key": "a-b"}]},
        {"fields": [{**_A, "kind": "colour"}]},
        {"fields": [{**_A, "shown_to": "everyone"}]},
        {"fields": [{**_A, "choices": ["x"]}]},
        {"fields": [{**_A, "to": ["things"]}]},
        {"fields": [{**_A, "nonsense": 1}]},
        {"fields": [{**_B, "long": True}]},
        {"fields": [{**_A, "kind": "choice"}]},
        {"fields": [{**_A, "kind": "choice", "choices": ["x", "X"]}]},
        {"fields": [{**_A, "kind": "file", "required": True}]},
        {"fields": [{**_A, "kind": "yes_no", "required": True}]},
        {"fields": [{**_A, "key": f"k{n}"} for n in range(61)]},
    ],
)
def test_a_type_that_is_not_right(more: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        _type(**more)


def test_the_fields_an_entry_has_somewhere() -> None:
    of = _type(fields=[_A, _B, {"key": "c", "label": "C", "kind": "text", "hidden": True}])
    assert [f.key for f in of.here("private")] == ["a", "b"]
    assert [f.key for f in of.here("workspace")] == [f.key for f in of.here("organisation")]
    assert [f.key for f in of.here("workspace")] == ["a"]


# ---- what is searched ----------------------------------------------------------------------


def _everything() -> tuple[dict[str, Any], list[FieldDef]]:
    fields = [
        {"key": "city", "label": "City", "kind": "text"},
        {"key": "notes", "label": "Notes", "kind": "text", "long": True},
        {"key": "phone", "label": "Phone", "kind": "phone", "shown_to": "colleagues"},
        {"key": "secret", "label": "Secret", "kind": "text", "shown_to": "owner"},
        {"key": "fee", "label": "Fee", "kind": "money"},
        {"key": "skills", "label": "Skills", "kind": "tags"},
        {"key": "active", "label": "Active", "kind": "yes_no"},
        {"key": "boss", "label": "Boss", "kind": "link"},
        {"key": "blank", "label": "Blank", "kind": "text"},
    ]
    values = {
        "city": "Straße 5", "notes": "First.\n\nSecond.", "phone": "+49 (30) 12-34",
        "secret": "hush", "fee": {"amount": "12.5", "currency": "EUR"}, "skills": ["A", "B"],
        "active": True, "boss": ["ent_1"], "gone": "no field of it",
    }  # fmt: skip
    return values, list(_type(fields=fields).fields)


def test_the_text_agents_find() -> None:
    values, fields = _everything()
    assert index_text("Person", "Ada Lovelace", values, fields) == (
        "Person: Ada Lovelace\nCity: Straße 5\nFee: 12.5 EUR\nSkills: A, B\nActive: yes\n\n"
        "Notes:\nFirst.\n\nSecond."
    )
    assert index_text("Person", "Ada", {}, fields) == "Person: Ada"


def test_the_words_people_find() -> None:
    values, fields = _everything()
    assert search_text("Ada Lovelace", values, fields).split("\n") == [
        "ada lovelace", "strasse 5", "first. second.", "+49 (30) 12-34", "49301234", "hush",
        "12.5 eur", "a, b",
    ]  # fmt: skip
    assert fold("STRASSE") in search_text("x", values, fields)
