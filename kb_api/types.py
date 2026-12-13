"""The types entries can have: the installation's, and those people made in a space.

The installation's are there in every space. The folder (``KB_TYPES_DIR``) holds one YAML file
per type, read when kb-api starts; pacod-id's administrators can make more on screen, and change
or remove the folder's. Where kb-api may write into the folder (``KB_TYPES_MODE=rw``), what they
do is written there: a new type gets a file, a changed one its file anew, a removed one loses it,
and each goes on following its file. Otherwise, or when a file cannot be written, the screen
decides that type (``on_screen``): its file no longer counts.
A type made in a space is there in that space, and when that is an organisation, in the
workspaces and private spaces in it too.

A type is never lost with the entries of it: one taken away that still has entries is only
retired. Of fields that hold something, none goes (it is hidden instead) and none becomes another
kind of field.
"""

from __future__ import annotations

import json
import logging
import os
import re
import secrets
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml
from pydantic import ConfigDict, ValidationError
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from kb_api.access import Access
from kb_api.db import Document, Entry, EntryLink, EntryType, Space, now, record
from kb_api.errors import Refused, not_allowed, not_found
from kb_api.fields import Definition, FieldDef, Key, definition
from kb_api.spaces import new_id, visible

logger = logging.getLogger(__name__)

FOLDER = "folder"  # who changed a type that comes from there
INSTALLATION = ""  # the space of the installation's types, in the audit log
AFTER_THE_FOLDER = 10_000  # the place of those made on screen for the installation


# ---- those a space has ---------------------------------------------------------------------


def organisation_of(s: Session, space: Space) -> Space | None:
    """The space of the organisation it is, or is in."""
    if space.kind == "organisation":
        return space
    query = select(Space).where(
        Space.kind == "organisation", Space.organisation_id == space.organisation_id
    )
    return s.scalars(query).first()


def available(s: Session, space: Space) -> list[EntryType]:
    """Every type entries in *space* can have, retired ones included."""
    organisation = organisation_of(s, space)
    places = [space.id, *([organisation.id] if organisation else [])]
    query = select(EntryType).where(
        or_(EntryType.space_id.is_(None), EntryType.space_id.in_(places))
    )
    return sorted(
        s.scalars(query),
        key=lambda t: (
            t.space_id is not None,
            t.position,
            definition(t.definition).plural.casefold(),
        ),
    )


def usable(s: Session, space: Space, type_id: str) -> EntryType:
    """The type, for a new entry in *space*."""
    for found in available(s, space):
        if found.id == type_id and not found.retired:
            return found
    raise Refused(422, "bad_type", "There is no such type of entry here.")


def shown(row: EntryType) -> dict[str, Any]:
    """A type as kb-api says it."""
    return {
        "id": row.id,
        "key": row.key,
        "space": row.space_id,  # where it was made; None: in the folder of types
        "retired": row.retired,
        "version": row.version,
        **definition(row.definition).model_dump(mode="json"),
    }


# ---- made in a space -----------------------------------------------------------------------


def key_from(name: str, taken: set[str]) -> str:
    """A key like the name; a number makes it one nothing else here has."""
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    stem = re.sub(r"[^a-z0-9]+", "_", plain).strip("_")[:30]
    if not stem or not stem[0].isalpha():
        stem = f"x_{stem}".rstrip("_")
    key, number = stem, 2
    while key in taken:
        key, number = f"{stem}_{number}", number + 1
    return key


def parse(body: dict[str, Any], before: Definition | None = None) -> Definition:
    """What someone made on screen: a definition whose new fields may lack a key. Where it
    names a field, ``#2`` is the third one."""
    fields = body.get("fields")
    if isinstance(fields, list):
        taken = {str(f.get("key")) for f in fields if isinstance(f, dict) and f.get("key")}
        taken |= {f.key for f in before.fields} if before else set()
        for one in fields:
            if isinstance(one, dict) and not one.get("key"):
                one["key"] = key_from(str(one.get("label") or ""), taken)
                taken.add(one["key"])
        for what in ("board_by", "starts", "ends"):
            number = re.fullmatch(r"#(\d{1,3})", str(body.get(what)))
            if number and int(number[1]) < len(fields) and isinstance(fields[int(number[1])], dict):
                body[what] = fields[int(number[1])].get("key")
    try:
        return Definition.model_validate(body)
    except ValidationError as exc:
        raise Refused(422, "bad_definition", _wrong(exc)) from exc


def _wrong(exc: ValidationError) -> str:
    """What is wrong with a definition, for whoever wrote it."""
    told = []
    for error in exc.errors():
        where = ".".join(str(x) for x in error["loc"])
        what = error["msg"].removeprefix("Value error, ")
        told.append(f"{where}: {what}" if where else what)
    return "; ".join(dict.fromkeys(told))


def add(s: Session, access: Access, space_id: str, made: Definition) -> EntryType:
    space = visible(s, access, space_id, "define")
    taken = {t.key for t in available(s, space)}
    row = EntryType(
        id=new_id("typ"),
        space_id=space.id,
        key=key_from(made.plural, taken),
        definition=made.model_dump_json(),
        changed_at=now(),
        changed_by=access.sub,
    )
    s.add(row)
    s.flush()
    record(s, access.sub, "type.added", space.id, row.id)
    return row


# ---- the installation's, on screen -----------------------------------------------------------


def installation(s: Session) -> list[EntryType]:
    """The installation's types, retired ones included, in their order."""
    query = select(EntryType).where(EntryType.space_id.is_(None))
    return sorted(
        s.scalars(query), key=lambda t: (t.position, definition(t.definition).plural.casefold())
    )


def add_to_installation(s: Session, access: Access, made: Definition) -> EntryType:
    """A type for every space, made by one of pacod-id's administrators."""
    if not access.id_admin:
        raise not_allowed()
    taken = set(s.scalars(select(EntryType.key)))  # every space's: the new one is there in all
    row = EntryType(
        id=new_id("typ"),
        space_id=None,
        key=key_from(made.plural, taken),
        definition=made.model_dump_json(),
        position=AFTER_THE_FOLDER,
        changed_at=now(),
        changed_by=access.sub,
        on_screen=True,
    )
    s.add(row)
    s.flush()
    record(s, access.sub, "type.added", INSTALLATION, row.id)
    return row


def without_owners(row: EntryType) -> Definition:
    """The type without what only the owner of a private space sees."""
    return as_here(definition(row.definition), "workspace")


def as_here(of: Definition, space_kind: str) -> Definition:
    """The type with only the fields an entry of it has in a space of this kind."""
    fields = [f.model_dump() for f in of.here(space_kind)]
    left = {"", *(f["key"] for f in fields)}
    names = {x: getattr(of, x) for x in ("board_by", "starts", "ends")}
    named = {x: key if key in left else "" for x, key in names.items()}
    return Definition.model_validate({**of.model_dump(), **named, "fields": fields})


def adopt(s: Session, access: Access, space: Space, row: EntryType) -> EntryType:
    """Make a type there like *row*, which is another space's: an entry of it comes."""
    if not access.may("define", space):
        raise not_allowed()
    taken = {t.key for t in available(s, space)}
    made = without_owners(row)
    copy = EntryType(
        id=new_id("typ"),
        space_id=space.id,
        key=row.key if row.key not in taken else key_from(made.plural, taken),
        definition=made.model_dump_json(),
        changed_at=now(),
        changed_by=access.sub,
        copied_from=row.id,
    )
    s.add(copy)
    s.flush()
    record(s, access.sub, "type.added", space.id, copy.id)
    return copy


def _editable(s: Session, access: Access, type_id: str) -> tuple[EntryType, str]:
    """The type, and the space the audit log names for it."""
    row = s.get(EntryType, type_id, with_for_update=True)
    if row is None or row.retired:
        raise not_found()
    if row.space_id is None:  # the installation's
        if not access.id_admin:
            raise not_found()
        return row, INSTALLATION
    space = s.get(Space, row.space_id)
    if space is None or not access.may("read", space):
        raise not_found()
    if not access.may("define", space):
        raise not_allowed()
    return row, space.id


def change(
    s: Session, access: Access, type_id: str, version: int, body: dict[str, Any]
) -> EntryType:
    """Replace a type's definition. Its fields all stay, of the same kind; more may come.

    Were a field only kept when it holds something, trying to remove one would tell what
    others keep in their private spaces."""
    row, where = _editable(s, access, type_id)
    if row.version != version:
        raise Refused(409, "changed", "Someone changed this type meanwhile.")
    before = definition(row.definition)
    made = parse(body, before)
    for old in before.fields:
        new = made.field(old.key)
        if new is None:
            raise Refused(422, "field_gone", f"“{old.label}” can be hidden, but not removed.")
        if new.kind != old.kind:
            raise Refused(
                422, "field_kind", f"“{old.label}” stays a {old.kind.replace('_', ' ')} field."
            )
    if row.space_id is None:  # whoever changes it sees nothing in the spaces
        _stays_shared(before, made)
        row.on_screen = True
    else:
        _must_stay_visible(before, made, _held(s, row.id))
    _set(s, row, made, access.sub)
    record(s, access.sub, "type.changed", where, row.id)
    return row


def remove(s: Session, access: Access, type_id: str) -> EntryType:
    """Offer a type no more. Whether entries keep it here is not told: they may be private.

    The installation's is only ever retired: so no file brings it back, and its key, still
    taken, does not tell whether some space had entries of it."""
    row, where = _editable(s, access, type_id)
    if row.space_id is None:
        row.retired = row.on_screen = True
        row.changed_at, row.changed_by = now(), access.sub
    elif s.scalars(select(Entry.id).where(Entry.type_id == row.id).limit(1)).first() is None:
        s.delete(row)
    else:
        row.retired = True
    record(s, access.sub, "type.removed", where, type_id)
    return row


def _set(s: Session, row: EntryType, made: Definition, by: str) -> None:
    from kb_api.entries import refresh  # entries are of a type: they import this module

    row.definition = made.model_dump_json()
    row.version += 1
    row.changed_at, row.changed_by = now(), by
    for entry, space in s.execute(
        select(Entry, Space).join(Space, Space.id == Entry.space_id).where(
            Entry.type_id == row.id
        )
    ):
        refresh(entry, space, made)


# ---- what holds something ------------------------------------------------------------------


def _held(s: Session, type_id: str) -> dict[str, bool]:
    """The fields in which some entry holds something: whether one in a shared space does."""
    held: dict[str, bool] = {}

    def _note(key: str, kind: str) -> None:
        held[key] = held.get(key, False) or kind != "private"

    of_type = Entry.type_id == type_id
    home = Space.id == Entry.space_id
    for data, kind in s.execute(
        select(Entry.data, Space.kind).join(Space, home).where(of_type)
    ):
        for key in json.loads(data):
            _note(key, kind)
    linked = select(EntryLink.field, Space.kind).join(Entry, Entry.id == EntryLink.entry_id)
    for key, kind in s.execute(linked.join(Space, home).where(of_type).distinct()):
        _note(key, kind)
    filed = select(Document.field, Space.kind).join(Entry, Entry.id == Document.entry_id)
    for key, kind in s.execute(filed.join(Space, home).where(of_type).distinct()):
        _note(key, kind)
    return held


def _must_stay_visible(before: Definition, made: Definition, held: dict[str, bool]) -> None:
    for new in made.fields:
        old = before.field(new.key)
        if old is not None and new.shown_to == "owner" != old.shown_to and held.get(new.key):
            raise Refused(
                422, "field_shared",
                f"“{new.label}” is filled in where colleagues see it: it cannot become the"
                " owner's alone.",
            )


def _stays_shared(before: Definition, made: Definition) -> None:
    """As if every field held something where colleagues see it: for whoever cannot see."""
    for new in made.fields:
        old = before.field(new.key)
        if old is not None and new.shown_to == "owner" != old.shown_to:
            raise Refused(
                422, "field_shared",
                f"“{new.label}” is seen by colleagues or agents: it cannot become the owner's"
                " alone.",
            )


# ---- the folder ----------------------------------------------------------------------------


class FolderType(Definition):
    """A type as a file of the folder describes it."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    key: Key


@dataclass
class Folder:
    types: list[FolderType] = field(default_factory=list)
    problems: list[str] = field(default_factory=list)
    files: dict[str, str] = field(default_factory=dict)  # the file of each type, by its key


def _in_order(name: str) -> list[Any]:
    """The place of a file among the others: by its name, with numbers as numbers (9 before 10)."""
    return [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", name)]


def read_folder(path: Path | None) -> Folder:
    """The types in *path*, in the order of the files' names (numbers as numbers)."""
    folder = Folder()
    if path is None:
        return folder
    if not path.is_dir():
        folder.problems.append(f"{path} is not a folder")
        return folder
    keys: set[str] = set()
    files = (p for p in path.iterdir() if p.suffix in (".yaml", ".yml"))
    for file in sorted(files, key=lambda p: _in_order(p.name)):
        try:
            found = FolderType.model_validate(yaml.safe_load(file.read_text(encoding="utf-8")))
        except ValidationError as exc:
            folder.problems.append(f"{file.name}: {_wrong(exc)}")
        except (yaml.YAMLError, OSError, ValueError) as exc:
            folder.problems.append(f"{file.name}: {exc}")
        else:
            if found.key in keys:
                folder.problems.append(f"{file.name}: another file has the key {found.key} too")
                continue
            keys.add(found.key)
            folder.types.append(found)
            folder.files[found.key] = file.name
    return folder


def sync_folder(s: Session, folder: Folder) -> list[str]:
    """Make the database's types those of the folder, but for those the screen decides; what
    is wrong with the folder."""
    problems = list(folder.problems)
    rows = {t.key: t for t in s.scalars(select(EntryType).where(EntryType.space_id.is_(None)))}
    for position, found in enumerate(folder.types):
        made = Definition.model_validate(found.model_dump(exclude={"key"}))
        row = rows.get(found.key)
        if row is not None and row.on_screen:  # changed, removed or made on screen
            file = folder.files.get(found.key, found.key)
            logger.info(
                "kb-api ignores %s: the type %s is kept on screen", file, found.key,
                extra={"file": file, "key": found.key},
            )  # fmt: skip
            continue
        if row is None:
            s.add(
                EntryType(
                    id=f"std_{found.key}",
                    space_id=None,
                    key=found.key,
                    definition=made.model_dump_json(),
                    position=position,
                    changed_at=now(),
                    changed_by=FOLDER,
                )
            )
            continue
        row.position, row.retired = position, False
        try:
            merged = _merged(s, row, made)
        except Refused as exc:
            problems.append(f"{found.key}: {exc.message}")
            continue
        except ValidationError as exc:
            problems.append(f"{found.key}: with the fields still in use: {_wrong(exc)}")
            continue
        if merged != definition(row.definition):
            _set(s, row, merged, FOLDER)
    # A file nobody could read may be the one that describes a type that seems to be missing.
    if not folder.problems:
        kept = {t.key for t in folder.types}
        for row in rows.values():
            if row.key not in kept and not row.retired and not row.on_screen:
                row.retired = True
    for problem in problems:
        logger.error("A type of entry in the folder is not as it should be: %s", problem)
    return problems


def _merged(s: Session, row: EntryType, made: Definition) -> Definition:
    """The file's definition, with the fields it left out that still hold something."""
    before, held = definition(row.definition), _held(s, row.id)
    left: list[FieldDef] = []
    for old in before.fields:
        new = made.field(old.key)
        if new is None:
            if old.key in held:
                left.append(old.model_copy(update={"hidden": True, "required": False}))
        elif new.kind != old.kind and old.key in held:
            raise Refused(
                422, "field_kind",
                f"the field {old.key} holds something and stays a {old.kind} field",
            )
    _must_stay_visible(before, made, held)
    return Definition.model_validate(
        {**made.model_dump(), "fields": [f.model_dump() for f in (*made.fields, *left)]}
    )


# ---- the folder, written from the screen ---------------------------------------------------


class FolderTrouble(Exception):  # noqa: N818 - a reason
    """Why a type's file was not written."""


# As the files written by hand have it (docs/entries.md): what a type is, then its fields.
_ORDER = (
    "key", "name", "plural", "icon", "about", "title_label", "people", "views", "board_by",
    "starts", "ends", "fields",
)  # fmt: skip


# A field's: what it is, what only its kind has, then who sees it and where.
_FIELD_ORDER = (
    "key", "label", "kind", "long", "choices", "to", "watched", "required", "shown_to", "in_lists",
    "hidden", "hint",
)  # fmt: skip


class _Line(dict[str, Any]):
    """A field, on a line of its own."""


class _Dumper(yaml.SafeDumper):
    def increase_indent(self, flow: bool = False, indentless: bool = False) -> None:
        super().increase_indent(flow, False)  # a list a step in from its name


def _one_line(dumper: yaml.SafeDumper, data: _Line) -> yaml.Node:
    return dumper.represent_mapping("tag:yaml.org,2002:map", data, flow_style=True)


_Dumper.add_representer(_Line, _one_line)


def file_text(key: str, made: Definition) -> str:
    """The file of the folder that says what *made* says, as short as it can be."""
    told = {"key": key, **made.model_dump(mode="json", exclude_defaults=True)}
    told.setdefault("views", list(made.views))  # said, even as it would be left out
    body = {k: told[k] for k in (*_ORDER, *told) if k in told}
    if "fields" in body:
        body["fields"] = [
            _Line({k: f[k] for k in (*_FIELD_ORDER, *f) if k in f}) for f in body["fields"]
        ]
    text = yaml.dump(
        body, Dumper=_Dumper, sort_keys=False, allow_unicode=True, default_flow_style=None,
        width=10_000,
    )  # fmt: skip
    return f"# Written by kb-api: changed on screen (Spaces, Types of entries).\n{text}"


def _next_name(path: Path, key: str) -> str:
    """A name for a new file, after every other one: the next ten."""
    numbers = [
        int(m[1])
        for p in path.iterdir()
        if p.suffix in (".yaml", ".yml") and (m := re.match(r"(\d+)-", p.name))
    ]
    return f"{(max(numbers, default=0) // 10 + 1) * 10}-{key}.yaml"


def write_file(path: Path, key: str, made: Definition, *, new: bool) -> str:
    """Write the file of one of the installation's types: anew in place of its own, or, *new*,
    after the others. Its name. The folder is read first: a file in it that cannot be read may be
    this type's, and is not written over by another."""
    folder = read_folder(path)
    if folder.problems:
        raise FolderTrouble("; ".join(folder.problems))
    name = folder.files.get(key)
    if new and name is not None:
        raise FolderTrouble(f"{name} has the key {key} already")
    if name is None:
        name = _next_name(path, key)
        if (path / name).exists():
            raise FolderTrouble(f"{name} is there already")
    text = file_text(key, made)
    if read_back(text) != made:  # it says the same, or it is not written
        raise FolderTrouble(f"{name} would not say what the type says")
    temp = path / f".{name}.{secrets.token_hex(4)}.part"  # no file of types until it is whole
    try:
        temp.write_text(text, encoding="utf-8")
        temp.chmod(0o644)  # kb-api reads it as another user, wherever the folder is
        os.replace(temp, path / name)
    finally:
        temp.unlink(missing_ok=True)
    return name


def read_back(text: str) -> Definition:
    found = FolderType.model_validate(yaml.safe_load(text))
    return Definition.model_validate(found.model_dump(exclude={"key"}))


def remove_file(path: Path, key: str) -> str | None:
    """Take away the file of one of the installation's types; its name, None if it had none."""
    folder = read_folder(path)
    if folder.problems:
        raise FolderTrouble("; ".join(folder.problems))
    name = folder.files.get(key)
    if name is not None:
        (path / name).unlink()
    return name


def follows_file(s: Session, type_id: str, version: int) -> None:
    """The type's file says what it says now: it follows its file again, as long as it was not
    changed meanwhile."""
    row = s.get(EntryType, type_id, with_for_update=True)
    if row is not None and row.space_id is None and row.version == version:
        row.on_screen = False
