"""What a type of entry is made of, and what its fields hold.

A type is a :class:`Definition`: names, fields and views. It comes from a file in the folder of
types or from someone who made it on screen (kb_api/types.py). A field has one of the
:data:`KINDS`; :func:`read` turns what someone entered into the value that is kept, which is
plain JSON: text, true or false, a list of texts, or an amount with its currency.
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections.abc import Iterable
from datetime import date
from decimal import Decimal, InvalidOperation
from functools import lru_cache
from typing import Annotated, Any, Literal, get_args
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Kind = Literal[
    "text", "number", "date", "choice", "yes_no", "link", "web", "email", "phone", "money",
    "tags", "file",
]
KINDS: tuple[Kind, ...] = get_args(Kind)
# Kept in tables of their own rather than with an entry's values.
ELSEWHERE: frozenset[str] = frozenset({"link", "file"})

# Who sees a field: the owner alone (so it is there only in private spaces), everyone who sees
# the entry, or agents too.
ShownTo = Literal["owner", "colleagues", "agents"]
View = Literal["table", "cards", "board", "calendar", "timeline", "glossary", "graph"]

TITLE_MAX = 200
TEXT_MAX, LONG_TEXT_MAX = 500, 50_000
LINKS_MAX = 100
_TAGS_MAX, _TAG_MAX = 30, 50

Key = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,39}$")]
_Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
_Choice = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
_Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)]
_MaybeKey = Annotated[str, StringConstraints(pattern=r"^([a-z][a-z0-9_]{0,39})?$")]


# ---- types ---------------------------------------------------------------------------------


class FieldDef(BaseModel):
    """One field of a type."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    key: Key
    label: _Label
    kind: Kind
    required: bool = False
    shown_to: ShownTo = "agents"
    in_lists: bool = False  # lists show it; if none of a type's is, they show the first few
    hidden: bool = False  # no longer used; what entries hold in it is kept
    hint: _Note = ""
    long: bool = False  # text: several lines
    choices: tuple[_Choice, ...] = ()  # choice: what there is to choose from
    to: tuple[Key, ...] = ()  # link: the types it may lead to; none named: any
    watched: bool = False  # web: the page is looked at every day, for what is new on it

    @model_validator(mode="after")
    def _fits_its_kind(self) -> FieldDef:
        if (self.kind == "choice") != bool(self.choices):
            raise ValueError(f"{self.key}: a choice field, and only one, has choices")
        if len({c.casefold() for c in self.choices}) != len(self.choices):
            raise ValueError(f"{self.key}: two of its choices are the same")
        if self.to and self.kind != "link":
            raise ValueError(f"{self.key}: only a link field has a “to”")
        if self.long and self.kind != "text":
            raise ValueError(f"{self.key}: only a text field can be long")
        if self.watched and self.kind != "web":
            raise ValueError(f"{self.key}: only a web field can be watched")
        if self.required and self.kind in ("file", "yes_no"):
            raise ValueError(f"{self.key}: a {self.kind} field cannot be required")
        return self


class Definition(BaseModel):
    """A type of entry."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    name: _Label  # of one: Supplier
    plural: _Label  # of many: Suppliers
    about: _Note = ""
    icon: Annotated[str, StringConstraints(pattern=r"^[a-z0-9-]{1,40}$")] = "tag"
    people: bool = False  # its entries are people, whom one can ask something
    title_label: _Label = "Title"
    fields: tuple[FieldDef, ...] = Field(default=(), max_length=60)
    views: tuple[View, ...] = ("table", "cards")  # the first is shown at first
    # The fields some views go by; left out, the first of that kind.
    board_by: _MaybeKey = ""  # choice: the columns of a board
    starts: _MaybeKey = ""  # date: the day calendars and timelines show an entry on
    ends: _MaybeKey = ""  # date: the last day, of what takes several; none when left out

    @model_validator(mode="after")
    def _is_whole(self) -> Definition:
        keys = [f.key for f in self.fields]
        if len(set(keys)) != len(keys):
            raise ValueError("two fields have the same key")
        if not self.views or len(set(self.views)) != len(self.views):
            raise ValueError("views names each view once, and one at least")
        for what, kind in (("board_by", "choice"), ("starts", "date"), ("ends", "date")):
            named = getattr(self, what)
            if named and ((one := self.field(named)) is None or one.kind != kind):
                raise ValueError(f"{what}: “{named}” is no {kind} field")
        if self.ends and self.ends == self.starts:
            raise ValueError("starts and ends name the same field")
        return self

    def field(self, key: str) -> FieldDef | None:
        return next((f for f in self.fields if f.key == key), None)

    def here(self, space_kind: str) -> list[FieldDef]:
        """The fields an entry has in a space of this kind."""
        return [
            f
            for f in self.fields
            if not f.hidden and (f.shown_to != "owner" or space_kind == "private")
        ]

    def span(self, space_kind: str, values: dict[str, Any]) -> tuple[str, str] | None:
        """The first and the last day of an entry with these *values*; None without one."""
        dates = [f.key for f in self.here(space_kind) if f.kind == "date"]
        ends = self.ends if self.ends in dates else ""
        starts = self.starts if self.starts in dates else ""
        starts = starts or next((key for key in dates if key != ends), "")
        first, last = values.get(starts), values.get(ends)
        if not first:
            return None
        return first, max(first, last or first)


@lru_cache(maxsize=512)
def definition(stored: str) -> Definition:
    return Definition.model_validate_json(stored)


# ---- text ----------------------------------------------------------------------------------


def tidy(text: str, *, lines: bool = False) -> str:
    """Text as it is kept: composed characters, no control characters; one line unless *lines*."""
    text = unicodedata.normalize("NFC", text.replace("\r\n", "\n").replace("\r", "\n"))
    kept = "".join(
        c for c in text if c in "\n\t" or unicodedata.category(c) not in ("Cc", "Cs")
    )
    return kept.strip() if lines else " ".join(kept.split())


def fold(text: str) -> str:
    """For comparing without regard to case."""
    return tidy(text).casefold()


# ---- values --------------------------------------------------------------------------------


class BadValue(Exception):  # noqa: N818 - an answer
    """What someone entered is not what the field holds; says what it should be."""


def read(field: FieldDef, given: Any, before: Any = None) -> Any:
    """The value to keep for what was *given*; None when that is nothing.

    *before*: the one kept so far, which stays good when the type has changed since."""
    if given is None or given == "" or given == []:
        return None
    if given == before:
        return before
    return _READERS[field.kind](field, given)


def _line(given: Any, most: int) -> str:
    if not isinstance(given, str):
        raise BadValue("This is a text.")
    text = tidy(given)
    if len(text) > most:
        raise BadValue(f"This has at most {most} characters.")
    return text


def _text(field: FieldDef, given: Any) -> str | None:
    if not field.long:
        return _line(given, TEXT_MAX) or None
    if not isinstance(given, str):
        raise BadValue("This is a text.")
    text = tidy(given, lines=True)
    if len(text) > LONG_TEXT_MAX:
        raise BadValue(f"This has at most {LONG_TEXT_MAX} characters.")
    return text or None


def _decimal(given: Any) -> str | None:
    if isinstance(given, bool) or not isinstance(given, (str, int, float)):
        raise BadValue("This is a number.")
    text = str(given).strip()
    if not text:
        return None
    try:
        number = Decimal(text)
    except InvalidOperation:
        raise BadValue("This is a number, like 12 or 12.5.") from None
    if not number.is_finite() or len(number.as_tuple().digits) > 30 or abs(number.adjusted()) > 30:
        raise BadValue("This number is out of range.")
    if not number:
        return "0"
    return format(number.normalize(), "f")


def _number(_field: FieldDef, given: Any) -> str | None:
    return _decimal(given)


def _date(_field: FieldDef, given: Any) -> str | None:
    text = _line(given, 40)
    if not text:
        return None
    try:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
            raise ValueError
        return date.fromisoformat(text).isoformat()
    except ValueError:
        raise BadValue("This is a date, like 2026-03-31.") from None


def _choice(field: FieldDef, given: Any) -> str | None:
    if given not in field.choices:
        raise BadValue("Choose one of those offered.")
    return str(given)


def _yes_no(_field: FieldDef, given: Any) -> bool:
    if not isinstance(given, bool):
        raise BadValue("This is yes or no.")
    return given


def _web(_field: FieldDef, given: Any) -> str | None:
    url = _line(given, 2000)
    if not url:
        return None
    try:
        parts = urlsplit(url)
        fine = parts.scheme.lower() in ("http", "https") and bool(parts.hostname)
    except ValueError:
        fine = False
    if not fine or " " in url:
        raise BadValue("This is a web address, like https://example.com.")
    return url


_EMAIL = re.compile(r"[^@\s<>()\[\],;:\"]+@[^@\s<>()\[\],;:\"]+\.[^@\s<>()\[\],;:\".]+")
_PHONE = re.compile(r"[0-9a-zA-Z +()/.,#*-]{3,50}")


def _email(_field: FieldDef, given: Any) -> str | None:
    email = _line(given, 254)
    if email and not _EMAIL.fullmatch(email):
        raise BadValue("This is an email address.")
    return email or None


def _phone(_field: FieldDef, given: Any) -> str | None:
    phone = _line(given, 50)
    if phone and not (_PHONE.fullmatch(phone) and sum(c.isdigit() for c in phone) >= 3):
        raise BadValue("This is a phone number.")
    return phone or None


def _money(_field: FieldDef, given: Any) -> dict[str, str] | None:
    if not isinstance(given, dict) or set(given) - {"amount", "currency"}:
        raise BadValue("This is an amount and a currency.")
    amount = given.get("amount")
    number = None if amount is None else _decimal(amount)
    if number is None:
        return None
    currency = _line(given.get("currency") or "", 10).upper()
    if not re.fullmatch(r"[A-Z]{3}", currency):
        raise BadValue("A currency has three letters, like EUR.")
    return {"amount": number, "currency": currency}


def _tags(_field: FieldDef, given: Any) -> list[str] | None:
    parts = given.split(",") if isinstance(given, str) else given
    if not isinstance(parts, list):
        raise BadValue("This is a list of words.")
    tags: dict[str, str] = {}
    for part in parts:
        tag = _line(part, _TAG_MAX)
        if "," in tag:
            raise BadValue("A tag has no comma.")
        if tag:
            tags.setdefault(tag.casefold(), tag)
    if len(tags) > _TAGS_MAX:
        raise BadValue(f"There are at most {_TAGS_MAX} tags.")
    return list(tags.values()) or None


def links(given: Any) -> list[str]:
    """The ids a link field is to lead to, each once."""
    if given is None or given == "":
        return []
    if not isinstance(given, list) or not all(isinstance(x, str) for x in given):
        raise BadValue("This is a list of entries.")
    ids = list(dict.fromkeys(x for x in given if x))
    if len(ids) > LINKS_MAX:
        raise BadValue(f"There are at most {LINKS_MAX} links.")
    return ids


_READERS = {
    "text": _text, "number": _number, "date": _date, "choice": _choice, "yes_no": _yes_no,
    "web": _web, "email": _email, "phone": _phone, "money": _money, "tags": _tags,
}  # fmt: skip


def plain(value: Any) -> str:
    """A kept value in words, whatever its field is now."""
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, dict):
        return f"{value.get('amount', '')} {value.get('currency', '')}".strip()
    if isinstance(value, list):
        return ", ".join(str(v) for v in value)
    return "" if value is None else str(value)


# ---- what is searched ----------------------------------------------------------------------


def search_text(title: str, values: dict[str, Any], shown: Iterable[FieldDef]) -> str:
    """Everything in an entry that those who see it see, for finding it by its words."""
    parts = [title]
    for field in shown:
        value = values.get(field.key)
        if value is None or field.kind in ELSEWHERE or field.kind == "yes_no":
            continue
        parts.append(plain(value))
        if field.kind == "phone":
            parts.append("".join(c for c in str(value) if c.isdigit()))
    return "\n".join(fold(p) for p in parts)


def index_text(
    type_name: str, title: str, values: dict[str, Any], shown: Iterable[FieldDef]
) -> str:
    """An entry as a short document for the search index, which agents read too.

    Only its own values. Links are left out: the name of an entry that some readers may not see
    would stand in the text."""
    lines, texts = [f"{type_name}: {title}"], []
    for field in shown:
        value = values.get(field.key)
        if value is None or field.kind in ELSEWHERE or field.shown_to != "agents":
            continue
        if field.long:
            texts.append(f"{field.label}:\n{value}")
        else:
            lines.append(f"{field.label}: {plain(value)}")
    return "\n\n".join(["\n".join(lines), *texts])


def dump(value: Any) -> str:
    """JSON as the database keeps it."""
    return json.dumps(value, ensure_ascii=False, sort_keys=True)
