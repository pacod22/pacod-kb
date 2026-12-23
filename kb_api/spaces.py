"""Spaces: finding the ones a person may see, making, renaming and removing them.

Everything here works inside one database transaction (a ``Session``). What has to happen
elsewhere afterwards (pacod-id, the pipeline) is left as a state of the row, which
kb_api/worker.py brings about and repeats until it has happened.
"""

from __future__ import annotations

import re
import secrets
import unicodedata
from dataclasses import dataclass

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session

from kb_api.access import Access, Action
from kb_api.db import Document, Entry, Person, Space, now, record
from kb_api.errors import Refused, not_allowed, not_found

NAME_MAX = 80
_SLUG = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?")


# What each kind of space starts with (Space's policy): a shared space keeps a replaced
# document's history and is not read for entries; the levels' spaces are, and replace a
# document in place. The reading options are offered everywhere (kb_api/app.py Reading).
POLICY = ("keep_history", "advanced")
POLICIES: dict[str, dict[str, bool]] = {
    "shared": {"keep_history": True, "advanced": False},
    **{
        kind: {"keep_history": False, "advanced": True}
        for kind in ("organisation", "workspace", "private")
    },
}


def policy(space: Space) -> dict[str, bool]:
    return {key: bool(getattr(space, key)) for key in POLICY}


def set_policy(s: Session, access: Access, space_id: str, changes: dict[str, bool]) -> Space:
    """Change the space's policy: its curators' (a shared space's: kb's administrators). A
    private space has none: it keeps its kind's."""
    space = visible(s, access, space_id, "curate")
    for key, value in changes.items():
        if key in POLICY:
            setattr(space, key, value)
    record(s, access.sub, "space.policy", space.id)
    return space


def new_id(kind: str) -> str:
    return f"{kind}_{secrets.token_hex(10)}"


def clean_name(name: str) -> str:
    """A level's name as typed, tidied; refuses one nobody could read."""
    tidy = " ".join(unicodedata.normalize("NFC", name).split())
    if not tidy or len(tidy) > NAME_MAX or any(unicodedata.category(c)[0] == "C" for c in tidy):
        raise Refused(422, "bad_name", f"A name has 1 to {NAME_MAX} characters.")
    return tidy


def clean_slug(slug: str) -> str:
    if not _SLUG.fullmatch(slug):
        raise Refused(
            422, "bad_id", "A short name has up to 40 small letters, digits and hyphens."
        )
    return slug


def _new(
    s: Session, kind: str, organisation_id: str, by: str, *, name: str = "", slug: str = "",
    owner: str | None = None,
) -> Space:
    space = Space(
        id=new_id("spc"),
        kind=kind,
        organisation_id=organisation_id,
        owner=owner,
        name=name,
        slug=slug,
        project=new_id("kbl"),
        project_made=False,
        # A private space is nobody's business but ours: no scope, no role.
        in_step=kind == "private",
        status="active",
        created_at=now(),
        created_by=by,
    )
    space.collection = collection_of(s, space)
    s.add(space)
    s.flush()
    return space


# A collection's name: at most what the pipeline keeps of a name (pipeline/projects.py _slug).
COLLECTION_MAX = 50
_KINDS = {"organisation": "org", "workspace": "ws", "private": "private"}


def _part(text: str) -> str:
    """A part of a collection's name: small ASCII letters and digits, a hyphen between words."""
    ascii_ = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_.lower()).strip("-")


def collection_name(kind: str, project: str, parts: list[str]) -> str:
    """The Qdrant collection of a space's project, named after the space: ``kbl_``, its kind,
    *parts* (its organisation's short name, then the workspace's name or the person's) and the
    first six characters of the project's id, which keep two alike apart. The parts are cut
    short to keep it within :data:`COLLECTION_MAX`; it is fixed once given."""
    head, tail = f"kbl_{_KINDS[kind]}", project.removeprefix("kbl_")[:6]
    words = [w for w in (_part(p) for p in parts) if w]
    room = COLLECTION_MAX - len(head) - len(tail) - 1 - len(words)
    while sum(map(len, words)) > room:
        longest = max(range(len(words)), key=lambda i: len(words[i]))
        words[longest] = words[longest][:-1].rstrip("-")
        words = [w for w in words if w]
    return "_".join([head, *words, tail])


def collection_of(s: Session, space: Space) -> str:
    """*space*'s collection name, as :func:`collection_name` makes it; a shared space's is its
    project's own (blank)."""
    if space.kind not in _KINDS:
        return ""
    organisation = space if space.kind == "organisation" else s.scalars(
        select(Space).where(
            Space.kind == "organisation", Space.organisation_id == space.organisation_id
        )
    ).first()
    parts = [organisation.slug if organisation is not None else ""]
    if space.kind == "workspace":
        parts.append(space.name)
    elif space.kind == "private":
        person = s.get(Person, space.owner) if space.owner else None
        if person is not None:
            parts.append(person.name or person.email.partition("@")[0])
    return collection_name(space.kind, space.project, parts)


def name_collections(s: Session) -> list[tuple[str, str]]:
    """Names the collections of the spaces made before they were named; (project, collection)
    of every space whose project the pipeline has, but a shared one's."""
    found = []
    for space in s.scalars(select(Space).where(Space.kind.in_(list(_KINDS)))):
        if not space.collection:
            space.collection = collection_of(s, space)
        if space.project_made and space.status != "erasing":
            found.append((space.project, space.collection))
    return found


# ---- finding -------------------------------------------------------------------------------


def visible(s: Session, access: Access, space_id: str, action: Action = "read") -> Space:
    """The space, when the person may see it (404) and may do *action* there (403)."""
    space = s.get(Space, space_id)
    if space is None or not access.may("read", space):
        raise not_found()
    if not access.may(action, space):
        raise not_allowed()
    return space


def organisations(s: Session) -> list[Space]:
    """Every organisation in the knowledge base that is not being removed."""
    query = select(Space).where(Space.kind == "organisation", Space.status == "active")
    return sorted(s.scalars(query), key=lambda o: o.name.casefold())


def readable(s: Session, access: Access) -> list[Space]:
    """Every space of the levels the person may read: the shared ones are not among them
    (:func:`shared`), since searches reach their projects on their own."""
    query = select(Space).where(Space.kind != "shared")
    return [x for x in s.scalars(query) if access.may("read", x)]


def shared(s: Session, access: Access) -> list[Space]:
    """The shared spaces, for those who may read them: each one of kb's shared projects, kept
    in step with the pipeline by kb_api/worker.py (kb_api/shared.py)."""
    if not access.reads_shared:
        return []
    query = select(Space).where(Space.kind == "shared", Space.status == "active")
    return sorted(s.scalars(query), key=lambda x: (x.name.casefold(), x.id))


def own_space(s: Session, access: Access, organisation_id: str) -> Space | None:
    return s.scalars(
        select(Space).where(
            Space.kind == "private",
            Space.organisation_id == organisation_id,
            Space.owner == access.sub,
        )
    ).first()


def make_own_spaces(s: Session, access: Access) -> None:
    """Give the person their private space in each organisation they are in.

    Only a row: the pipeline hears of it with the first document."""
    for organisation in organisations(s):
        oid = organisation.organisation_id
        if access.member_of(oid) and own_space(s, access, oid) is None:
            _new(s, "private", oid, access.sub, owner=access.sub)


def holds(s: Session, space: Space) -> bool:
    """Whether anything is in the space."""
    return any(
        s.scalars(select(kind.id).where(kind.space_id == space.id).limit(1)).first() is not None
        for kind in (Document, Entry)
    )


@dataclass(frozen=True)
class Count:
    documents: int = 0  # without the files of entries
    entries: int = 0


def counts(s: Session, space_id: str | None = None) -> dict[str, Count]:
    """What each space holds that holds anything; or what the one does."""

    def _count(kind: type[Document] | type[Entry], *only: ColumnElement[bool]) -> dict[str, int]:
        query = select(kind.space_id, func.count()).where(*only).group_by(kind.space_id)
        if space_id is not None:
            query = query.where(kind.space_id == space_id)
        return {str(space): int(count) for space, count in s.execute(query)}

    documents = _count(Document, Document.entry_id.is_(None))
    entries = _count(Entry, Entry.status == "active")
    return {
        space: Count(documents.get(space, 0), entries.get(space, 0))
        for space in documents.keys() | entries.keys()
    }


# ---- organisations ---------------------------------------------------------------------------


def add_organisation(
    s: Session, access: Access, *, organisation_id: str, name: str, slug: str
) -> Space:
    """Take an organisation into the knowledge base (pacod-id's administrators only)."""
    if not access.id_admin:
        raise not_allowed()
    taken = select(Space).where(
        Space.kind == "organisation", Space.organisation_id == organisation_id
    )
    if s.scalars(taken).first() is not None:
        raise Refused(409, "organisation_exists", "The knowledge base has it already.")
    space = _new(s, "organisation", organisation_id, access.sub, name=name, slug=slug)
    record(s, access.sub, "organisation.added", space.id, organisation_id)
    return space


def _organisation(s: Session, space_id: str) -> Space:
    space = s.get(Space, space_id)
    if space is None or space.kind != "organisation" or space.status != "active":
        raise not_found()
    return space


def remove_organisation(s: Session, access: Access, space: Space) -> None:
    """Only an empty one: its workspaces, documents and people's private spaces go first, each
    by whoever may decide about it."""
    if not access.id_admin:
        raise not_allowed()
    inside = s.scalars(
        select(Space).where(
            Space.organisation_id == space.organisation_id, Space.kind != "organisation"
        )
    ).all()
    if any(x.kind == "workspace" for x in inside):
        raise Refused(409, "not_empty", "Remove its workspaces first.")
    if holds(s, space):
        raise Refused(409, "not_empty", "It still holds documents or entries.")
    if any(holds(s, x) for x in inside):
        raise Refused(409, "not_empty", "People still keep something in their own space there.")
    for x in inside:
        x.status = "erasing"
    space.status = "erasing"
    record(s, access.sub, "organisation.removed", space.id, space.organisation_id)


# ---- workspaces ------------------------------------------------------------------------------


def _name_is_free(s: Session, organisation_id: str, name: str, but: str = "") -> None:
    query = select(Space.id).where(
        Space.kind == "workspace",
        Space.organisation_id == organisation_id,
        func.lower(Space.name) == func.lower(name),
        Space.id != but,
    )
    if s.scalars(query).first() is not None:
        raise Refused(409, "name_taken", "Another workspace here has this name.")


def add_workspace(s: Session, access: Access, organisation_id: str, name: str) -> Space:
    """*organisation_id*: of the organisation's space."""
    organisation = visible(s, access, organisation_id)
    if organisation.kind != "organisation" or not access.may_make_workspaces(organisation):
        raise not_allowed()
    name = clean_name(name)
    _name_is_free(s, organisation.organisation_id, name)
    space = _new(s, "workspace", organisation.organisation_id, access.sub, name=name)
    record(s, access.sub, "workspace.added", space.id)
    return space


def rename(s: Session, access: Access, space_id: str, name: str) -> Space:
    """A workspace: its curators. An organisation: pacod-id's administrators, since every
    product shows its name."""
    name = clean_name(name)
    target = s.get(Space, space_id)
    if target is not None and target.kind == "organisation" and access.id_admin:
        space = _organisation(s, space_id)
    else:
        space = visible(s, access, space_id, "curate")
        if space.kind != "workspace":
            raise not_allowed()
        _name_is_free(s, space.organisation_id, name, but=space.id)
    space.name, space.in_step = name, False
    record(s, access.sub, "space.renamed", space.id)
    return space


def remove(s: Session, access: Access, space_id: str) -> Space:
    """Remove a workspace with everything in it, or an empty organisation."""
    target = s.get(Space, space_id)
    if target is not None and target.kind == "organisation" and access.id_admin:
        space = _organisation(s, space_id)
        remove_organisation(s, access, space)
        return space
    space = visible(s, access, space_id)
    organisation = s.scalars(
        select(Space).where(
            Space.kind == "organisation", Space.organisation_id == space.organisation_id
        )
    ).first()
    if (
        space.kind != "workspace"
        or organisation is None
        or not access.may_make_workspaces(organisation)
    ):
        raise not_allowed()
    space.status = "erasing"
    record(s, access.sub, "workspace.removed", space.id)
    return space
