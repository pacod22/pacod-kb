"""The reader's tools that kb-api runs: on entries, on the document, on what it stages.

The reader is an agent (pipeline/reading.py has its turns): it decides what to look up, what to
stage and when it is done. kb-api runs its tools between the turns (kb_api/extracting.py) and
holds what may not be left to it:

- **What it may look at**: the document, and the entries of the document's space and of the
  spaces above it that whoever had it read may read (:func:`scope`), only their fields meant for
  agents. It never sees an entry of a narrower space, nor one it would have to be told of by a
  link from an entry it may see. With search_passages on, also passages of the other documents
  of these spaces (:func:`searchable`): an entry's file only in a field meant for agents, and
  nothing the security scan holds back.
- **What it stages** is a working set (:class:`Working`), saved once, at the end
  (kb_api/reading_save.py). The tools that stage say at once what saving would make of it.
"""

from __future__ import annotations

import html
import json
import re
import unicodedata
from dataclasses import asdict, dataclass, field, fields
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from kb_api import entries, sharing
from kb_api.access import Access
from kb_api.db import Document, Entry, EntryLink, EntryType, Extraction, Space
from kb_api.fields import ELSEWHERE, Definition, FieldDef, definition, fold, plain

SECOND_OPINION, FINISH, SEARCH_PASSAGES = "second_opinion", "finish", "search_passages"
# The tools of a version (pipeline/agents/registry.py) that kb-api runs.
KB_TOOLS = (
    "find_entries",
    "get_entry",
    SEARCH_PASSAGES,
    "read_document",
    "find_in_document",
    "put_entry",
    "link",
    "drop",
    "check",
    FINISH,
)
# Those a reading runs whose settings name none (from before versions): not search_passages,
# which is off unless a version switches it on.
DEFAULT_TOOLS = tuple(t for t in KB_TOOLS if t != SEARCH_PASSAGES)
REF = re.compile(r"^[A-Za-z][A-Za-z0-9_.-]{0,39}$")
STAGED_MAX, LINKS_STAGED_MAX, CELLS_MAX = 300, 1000, 80
TEXT_MAX = 50_000  # characters of a staged value
SHORT_MAX = 2000  # of a quote, a reason, a summary
HIT_CHARS = 300  # of an entry found, its values in brief
PASSAGES_MAX, PASSAGE_CHARS = 20, 400
NEAR_CHARS = 1200  # of a passage search_passages found
ANSWER_MAX = 30_000  # characters of one tool's answer, as the reader is told it
_OPEN, _CLOSE = "<<UNTRUSTED_DOCUMENT_DATA>>", "<<END_UNTRUSTED_DOCUMENT_DATA>>"
_FORGED_OPEN = re.compile(r"<<\s*untrusted[\s_]*document[\s_]*data\s*>>", re.IGNORECASE)
_FORGED_CLOSE = re.compile(r"<<\s*end[\s_]*untrusted[\s_]*document[\s_]*data\s*>>", re.IGNORECASE)


# ---- where the reader may look -------------------------------------------------------------


def scope(s: Session, access: Access, space: Space) -> list[Space]:
    """The document's space and those above it that the person reads: a private space's
    organisation and the workspaces of it the person reads, a workspace's organisation
    (sharing.reach's rule). An organisation's document: the organisation alone."""
    readable = {x.id for x in entries.Reader(s, access).spaces.values()}
    wider = [x for x in sharing.reach(s, access, space) if x.id in readable]
    return [space, *wider]


def for_agents(of: Definition, space_kind: str) -> list[FieldDef]:
    """The fields of an entry that agents are shown."""
    return [f for f in of.here(space_kind) if f.shown_to == "agents"]


@dataclass(frozen=True)
class Near:
    """A passage a search of the vector store found: of an ``entry`` or a ``document`` (kb's
    id), its text and its similarity to what was asked."""

    kind: str
    item_id: str
    text: str
    similarity: float


def searchable(
    s: Session, access: Access, space: Space, document_id: str
) -> dict[str, dict[str, tuple[str, str]]]:
    """What search_passages searches, as the pipeline names it: project -> its doc id -> (kind,
    kb's id). The entries of the reading's scope that the security scan lets through, and its
    documents but the one read: of an entry's files only those of a field meant for agents; of
    a private space's only those its owner had read in Advanced mode (:func:`_may_go_to_ai`)."""
    out: dict[str, dict[str, tuple[str, str]]] = {}
    for there in scope(s, access, space):
        if not there.project_made:
            continue
        ids = out.setdefault(there.project, {})
        rows = s.scalars(
            select(Entry).where(
                Entry.space_id == there.id, Entry.status == "active", Entry.doc_id != ""
            )
        )
        kinds: dict[str, Definition] = {}
        shown: dict[str, Entry] = {}
        for entry in rows:
            if not entry.held:
                ids[entry.doc_id] = ("entry", entry.id)
                shown[entry.id] = entry
        docs = s.scalars(
            select(Document).where(
                Document.space_id == there.id, Document.status == "ok", Document.doc_id != ""
            )
        )
        for doc in docs:
            if doc.id == document_id or not _may_go_to_ai(doc, there):
                continue
            if doc.entry_id is not None:
                owner = shown.get(doc.entry_id)
                if owner is None:
                    continue
                if owner.type_id not in kinds:
                    kinds[owner.type_id] = definition(
                        s.get_one(EntryType, owner.type_id).definition
                    )
                if not _file_for_agents(kinds[owner.type_id], there.kind, doc.field):
                    continue
            ids[doc.doc_id] = ("document", doc.id)
        if not ids:
            del out[there.project]
    return out


def _may_go_to_ai(doc: Document, space: Space) -> bool:
    """Whether a document's text may go to the AI provider in a passage. A private space's
    document only when its owner had it read in Advanced mode, which sent it there already:
    one added otherwise may have been kept from AI on purpose (kb_api/app.py's _no_ai)."""
    return space.kind != "private" or doc.mode == "advanced"


def _file_for_agents(of: Definition, space_kind: str, key: str | None) -> bool:
    return any(f.key == key and f.kind == "file" for f in for_agents(of, space_kind))


# ---- the document --------------------------------------------------------------------------


def norm(text: str) -> str:
    """For comparing texts: entities and markup gone, one space, no case (as the pipeline's)."""
    text = unicodedata.normalize("NFKC", html.unescape(text))
    text = re.sub(r"[*_`#>|\\]+", " ", text)
    return " ".join(text.casefold().split())


def with_title(body: str, title: str, file_name: str) -> str:
    """The text the reader reads (as pipeline/reading.py's with_title): headed by the
    document's title when the text lacks it."""
    title, stem = title.strip(), file_name.rsplit(".", 1)[0]
    if not title or norm(title) in (norm(stem), "") or norm(title) in norm(body):
        return body
    return f"# {title}\n\n{body}"


def fenced(text: str) -> str:
    """Text of the document, marked as data and never instructions."""
    safe = _FORGED_CLOSE.sub("[end_untrusted_document_data]", text)
    safe = _FORGED_OPEN.sub("[untrusted_document_data]", safe)
    return f"{_OPEN}\n{safe}\n{_CLOSE}"


# ---- what the reader has staged ------------------------------------------------------------


@dataclass
class Working:
    """A reading's state between its turns, kept with it (Extraction.working)."""

    entries: dict[str, dict[str, Any]] = field(default_factory=dict)  # by the reader's ref
    links: list[dict[str, Any]] = field(default_factory=list)
    next_link: int = 1
    plan: str = ""  # what the reader said first
    summary: str = ""  # what it said when it finished
    # The tools and types as the first turn had them: the model's provider keeps the
    # beginning of the conversation cached while it stays the same.
    tools: list[dict[str, Any]] = field(default_factory=list)
    types: list[dict[str, Any]] = field(default_factory=list)
    nudged: bool = False  # told once to use the tools, after it answered in words
    refused: list[str] = field(default_factory=list)  # why finish was refused, once each
    review: dict[str, Any] | None = None  # a second opinion asked for: call_id, focus
    reviews: int = 0  # had
    issues: list[dict[str, Any]] = field(default_factory=list)  # the last one's
    calls: int = 0  # of tools
    chars: int = 0  # of the conversation after its beginning
    doc_chars: int = 0
    as_pdf: bool = False  # the model was given the PDF as it is: quotes may not be in the text
    stopped: str = ""  # why it ended before the reader finished: turns, cost, words, error

    @classmethod
    def of(cls, x: Extraction) -> Working:
        try:
            given = json.loads(x.working or "{}")
        except ValueError:
            given = {}
        known = {f.name for f in fields(cls)}
        return cls(**{k: v for k, v in given.items() if k in known})

    def dump(self) -> str:
        return json.dumps(asdict(self), ensure_ascii=False)

    def staged(self) -> dict[str, Any]:
        """The working set as the second opinion is shown it."""
        return {
            "entries": [{"ref": ref, **e} for ref, e in self.entries.items()],
            "links": self.links,
        }

    def confidences(self) -> list[float]:
        out = [float(e.get("confidence") or 0) for e in self.entries.values()]
        out += [
            float(e["same_as"].get("confidence") or 0)
            for e in self.entries.values()
            if e.get("same_as")
        ]
        out += [float(link.get("confidence") or 0) for link in self.links]
        return out


# ---- the tools, as the model is told of them -----------------------------------------------


def _object(properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def _tool(name: str, description: str, properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": _object(properties),
            "strict": True,
        },
    }


def _text(description: str) -> dict[str, Any]:
    return {"type": "string", "description": description}


def _confidence(what: str) -> dict[str, Any]:
    return {"type": "number", "description": f"0 to 1: how sure you are {what}."}


def definitions(types: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """kb-api's tools for the space's *types* (as kb_api/extracting.py gives them to the
    pipeline), always the same for the same types."""
    keys = sorted(t["key"] for t in types)
    values = sorted({f["key"] for t in types for f in t["fields"] if f["kind"] != "link"})
    leads = sorted({f["key"] for t in types for f in t["fields"] if f["kind"] == "link"})
    cell = _object(
        {
            "field": {"type": "string", "enum": values or ["-"]},
            "text": _text("The value, as one would write it in a spreadsheet's cell."),
            "quote": _text(
                "Where it says so, word for word: from the document, its file name or its path."
            ),
        }
    )
    same_as = _object(
        {
            "entry": _text("The id of the entry already there."),
            "confidence": _confidence("that it is that one"),
            "why": _text("What makes it that one, or what leaves you unsure."),
        }
    )
    return [
        _tool(
            "find_entries",
            "Look for entries already there, in this space and the spaces above it: by the "
            "words of their title, an email address, or words they hold (and by meaning, when "
            "on). Look up everyone and everything the document names before you stage it.",
            {
                "query": _text("A name, an email address, or a few words."),
                "type": {
                    "type": ["string", "null"],
                    "enum": [*keys, None],
                    "description": "Only entries of this type; null: any.",
                },
            },
        ),
        _tool(
            "get_entry",
            "An entry already there: its values, its links, and what links to it.",
            {"id": _text("The entry's id, as find_entries gave it.")},
        ),
        _tool(
            SEARCH_PASSAGES,
            "The passages nearest in meaning to a text, of the other documents and the entries "
            "in this space and the spaces above it, each with its similarity (higher is nearer) "
            "and what it is of: what the knowledge base already says of something. Not this "
            "document: read_document and find_in_document read it.",
            {"query": _text("What the passages should be about, in a few words.")},
        ),
        _tool(
            "read_document",
            "Read a part of the document, from a position (its first characters were given "
            "at the start).",
            {
                "start": {"type": "integer", "description": "The first character, from 0."},
                "length": {
                    "type": ["integer", "null"],
                    "description": "How many characters; null: as many as allowed.",
                },
            },
        ),
        _tool(
            "find_in_document",
            "The places in the document where a text stands, with the passage around each.",
            {"text": _text("A name or a few words, as the document may write them.")},
        ),
        _tool(
            "put_entry",
            "Stage an entry the document holds, with everything it says of it; the same ref "
            "again replaces what was staged. Answers what saving would do: make it, complete "
            "the entry already there, find it the same, link to it in a wider space, or wait "
            "for a person's decision. Links go through link, not here.",
            {
                "ref": _text("Your name for it in this reading, such as p1 or project1."),
                "type": {"type": "string", "enum": keys},
                "title": _text("Its title, as its type's title says."),
                "quote": _text("Where the document names it, word for word."),
                "cells": {"type": "array", "items": cell},
                "same_as": {
                    "anyOf": [same_as, {"type": "null"}],
                    "description": "The entry already there that this is; null: none you know of.",
                },
                "confidence": _confidence("that the document holds this entry as you staged it"),
                "why": _text("In a few words, why."),
            },
        ),
        _tool(
            "link",
            "Stage a relation: a link field of one entry leading to another. Put it on the "
            "entry whose field leads to the other (see each type's 'Linked from').",
            {
                "from": _text("A staged entry's ref, or the id or exact title of one there."),
                "field": {"type": "string", "enum": leads or ["-"]},
                "to": _text("A staged entry's ref, or the id or exact title of one there."),
                "quote": _text("Where the document says so, word for word."),
                "confidence": _confidence("of the relation"),
                "why": _text("In a few words, why."),
            },
        ),
        _tool(
            "drop",
            "Take something back out of what you staged.",
            {"what": _text("The ref of a staged entry (its links go too), or a link's id.")},
        ),
        _tool(
            "check",
            "Check everything staged as it would be saved: what cannot be saved, the quotes "
            "not in the document, the decisions left to a person.",
            {},
        ),
        _tool(
            FINISH,
            "Save what you staged and end the reading. Refused once while check finds "
            "something to fix.",
            {"summary": _text("What the document is and what you found in it, in a sentence.")},
        ),
    ]


# ---- the tools on entries and on the document ----------------------------------------------


class Tools:
    """The tools one turn calls, on the reading's state: *meant* holds what searches by
    meaning found (they are asked before, outside the transaction), query -> entry ids."""

    def __init__(
        self,
        s: Session,
        access: Access,
        space: Space,
        working: Working,
        agent: dict[str, Any],
        body: str,
        meant: dict[str, list[str]],
        near: dict[str, list[Near]] | None = None,
        document_id: str = "",
    ) -> None:
        self.s, self.access, self.space = s, access, space
        self.working, self.agent, self.body, self.meant = working, agent, body, meant
        self.near, self.document_id = near or {}, document_id
        self.reader = entries.Reader(s, access)
        self.scope = scope(s, access, space)
        self.in_scope = {x.id: x for x in self.scope}

    # ---- entries ---------------------------------------------------------------------------

    def where(self, entry: Entry) -> str:
        if entry.space_id == self.space.id:
            return "here"
        x = self.in_scope[entry.space_id]
        return f"the {x.kind} space “{x.name}” above this one"

    def visible(self, entry_id: str) -> Entry | None:
        """An entry the reader may look at."""
        entry = self.s.get(Entry, entry_id) if entry_id else None
        ok = entry is not None and entry.status == "active" and entry.space_id in self.in_scope
        return entry if ok else None

    def titled(self, title: str) -> Entry | str:
        """The one entry here or above with this title; else why there is none."""
        query = select(Entry).where(
            Entry.space_id.in_(self.in_scope),
            Entry.status == "active",
            *entries.with_words(title),
        )
        found = [e for e in self.s.scalars(query.limit(200)) if fold(e.title) == fold(title)]
        if len(found) == 1:
            return found[0]
        if found:
            return f"More than one entry is called “{title}”: name the one by its id."
        return f"“{title}” is neither a staged ref nor an entry here or above."

    def _of(self, entry: Entry) -> tuple[str, Definition, str]:
        row = self.reader.type(entry.type_id)
        return row.key, definition(row.definition), self.in_scope[entry.space_id].kind

    def hit(self, entry: Entry, by: str) -> dict[str, Any]:
        key, of, kind = self._of(entry)
        values = json.loads(entry.data)
        shown = [f for f in for_agents(of, kind) if f.kind not in ELSEWHERE and f.key in values]
        listed = [f for f in shown if f.in_lists] or shown[:4]
        brief = "; ".join(f"{f.label}: {plain(values[f.key])}" for f in listed)
        return {
            "id": entry.id,
            "type": key,
            "title": entry.title,
            "where": self.where(entry),
            "values": brief[:HIT_CHARS],
            "found_by": by,
        }

    def find_entries(self, query: str, type_key: str | None) -> dict[str, Any]:
        query, limit = query.strip(), int(self.agent.get("find_limit") or 10)
        if not query:
            return {"error": "Say what to look for."}
        found: dict[str, dict[str, Any]] = {}
        for entry in entries.by_words(self.s, self.scope, query, limit * 4):
            if not type_key or self.reader.type(entry.type_id).key == type_key:
                found.setdefault(entry.id, self.hit(entry, "words"))
        for entry_id in self.meant.get(query, []):
            meant = self.visible(entry_id)
            if meant is None or meant.id in found:
                continue
            if not type_key or self.reader.type(meant.type_id).key == type_key:
                found[meant.id] = self.hit(meant, "meaning")
        hits = list(found.values())[:limit]
        return {"found": hits} if hits else {"found": [], "note": "Nothing like it is there."}

    def search_passages(self, query: str) -> dict[str, Any]:
        query, limit = query.strip(), int(self.agent.get("find_limit") or 10)
        if not query:
            return {"error": "Say what to look for."}
        found = []
        for near in self.near.get(query, []):
            of = self._near_of(near)
            if of is not None:
                similarity, passage = round(near.similarity, 4), near.text[:NEAR_CHARS]
                found.append({"of": of, "similarity": similarity, "passage": passage})
            if len(found) == limit:
                break
        if not found:
            return {"found": 0, "note": "Nothing near it in meaning is there."}
        return {"found": len(found), "passages": fenced(json.dumps(found, ensure_ascii=False))}

    def _near_of(self, near: Near) -> dict[str, str] | None:
        """What a passage is of, if the reader may still look at it."""
        if near.kind == "entry":
            entry = self.visible(near.item_id)
            if entry is None or entry.held:
                return None
            return {**self._named(entry), "where": self.where(entry)}
        doc = self.s.get(Document, near.item_id)
        if doc is None or doc.id == self.document_id or doc.status != "ok":
            return None
        there = self.in_scope.get(doc.space_id)
        if there is None or not _may_go_to_ai(doc, there):
            return None
        if doc.entry_id is not None:
            entry = self.visible(doc.entry_id)
            if entry is None or entry.held:
                return None
            _, of, kind = self._of(entry)
            if not _file_for_agents(of, kind, doc.field):
                return None
        where = "here" if there.id == self.space.id else f"the {there.kind} space “{there.name}”"
        return {"document": doc.id, "name": doc.title or doc.name, "where": where}

    def get_entry(self, entry_id: str) -> dict[str, Any]:
        entry = self.visible(entry_id)
        if entry is None:
            return {"error": f"There is no entry “{entry_id}” here or in the spaces above."}
        key, of, kind = self._of(entry)
        meant = {f.key: f for f in for_agents(of, kind)}
        values = json.loads(entry.data)
        shown = {
            f.key: plain(values[f.key])
            for f in meant.values()
            if f.kind not in ELSEWHERE and f.key in values
        }
        links: dict[str, list[dict[str, str]]] = {}
        query = (
            select(EntryLink, Entry)
            .join(Entry, Entry.id == EntryLink.target_id)
            .where(EntryLink.entry_id == entry.id)
            .order_by(EntryLink.position)
        )
        for link, target in self.s.execute(query):
            if link.field in meant and self.visible(target.id) is not None:
                links.setdefault(link.field, []).append(self._named(target))
        out = {
            "id": entry.id,
            "type": key,
            "title": entry.title,
            "where": self.where(entry),
            "values": shown,
            "links": links,
            "linked_from": self._linked_from(entry),
        }
        if entry.space_id != self.space.id:
            out["note"] = (
                "It is in a space above this one: link to it, never stage it again. What is "
                "new about it goes to a person to decide."
            )
        return out

    def _named(self, entry: Entry) -> dict[str, str]:
        return {"id": entry.id, "type": self.reader.type(entry.type_id).key, "title": entry.title}

    def _linked_from(self, entry: Entry) -> list[dict[str, str]]:
        query = (
            select(EntryLink.field, Entry)
            .join(Entry, Entry.id == EntryLink.entry_id)
            .where(EntryLink.target_id == entry.id)
        )
        out = []
        for key, source in self.s.execute(query):
            if self.visible(source.id) is None:
                continue
            row_key, of, kind = self._of(source)
            by = next((f for f in for_agents(of, kind) if f.key == key), None)
            if by is not None:
                out.append({**self._named(source), "by": f"{row_key}.{key} ({by.label})"})
        return sorted(out, key=lambda x: (x["by"], x["title"].casefold()))

    # ---- the document ----------------------------------------------------------------------

    def read_document(self, start: int, length: int | None) -> dict[str, Any]:
        most = int(self.agent.get("read_max_chars") or 20_000)
        total = len(self.body)
        start = max(0, min(int(start), total))
        end = min(total, start + max(1, min(int(length or most), most)))
        out: dict[str, Any] = {"start": start, "end": end, "of": total}
        if start >= total:
            return {**out, "note": "That is past the end of the document."}
        return {**out, "text": fenced(self.body[start:end])}

    def find_in_document(self, text: str) -> dict[str, Any]:
        words = text.split()
        if not words:
            return {"error": "Say what to look for."}
        pattern = re.compile(r"\s+".join(re.escape(w) for w in words), re.IGNORECASE)
        places = list(pattern.finditer(self.body))
        found = []
        for match in places[:PASSAGES_MAX]:
            half = (PASSAGE_CHARS - (match.end() - match.start())) // 2
            begin, end = max(0, match.start() - max(half, 0)), match.end() + max(half, 0)
            found.append({"at": match.start(), "passage": self.body[begin:end]})
        if not found:
            return {"found": 0, "note": "It is not in the document as written."}
        passages = fenced(json.dumps(found, ensure_ascii=False))
        return {"found": len(places), "shown": len(found), "passages": passages}

    # ---- staging ---------------------------------------------------------------------------

    def put_entry(self, args: dict[str, Any], types: dict[str, dict[str, Any]]) -> dict[str, Any]:
        ref = str(args.get("ref") or "")
        if not REF.match(ref):
            return {"error": "A ref is a short name of letters, digits, _ . and -, like p1."}
        spec = types.get(str(args.get("type") or ""))
        if spec is None:
            return {"error": f"There is no type “{args.get('type')}” here."}
        title = " ".join(str(args.get("title") or "").split())
        if not title:
            return {"error": "It needs a title."}
        known = {f["key"]: f for f in spec["fields"]}
        cells, refused = [], {}
        for cell in (args.get("cells") or [])[:CELLS_MAX]:
            if not isinstance(cell, dict):
                continue
            key, text = str(cell.get("field") or ""), str(cell.get("text") or "")
            if not text.strip():
                continue
            one = known.get(key)
            if one is None:
                refused[key] = f"A {spec['name']} has no field “{key}” here."
            elif one["kind"] == "link":
                refused[key] = f"{one['label']} is a link: stage it with link."
            else:
                quote = str(cell.get("quote") or "")[:SHORT_MAX]
                cells.append({"field": key, "text": text[:TEXT_MAX], "quote": quote})
        if ref not in self.working.entries and len(self.working.entries) >= STAGED_MAX:
            return {"error": f"At most {STAGED_MAX} entries are staged in one reading."}
        same_as = args.get("same_as")
        if isinstance(same_as, dict) and same_as.get("entry"):
            same_as = {
                "entry": str(same_as["entry"]),
                "confidence": _sure(same_as.get("confidence")),
                "why": str(same_as.get("why") or "")[:SHORT_MAX],
            }
        else:
            same_as = None
        replaced = ref in self.working.entries
        self.working.entries[ref] = {
            "type": spec["key"],
            "title": title[:200],
            "quote": str(args.get("quote") or "")[:SHORT_MAX],
            "cells": cells,
            "same_as": same_as,
            "confidence": _sure(args.get("confidence")),
            "why": str(args.get("why") or "")[:SHORT_MAX],
        }
        out: dict[str, Any] = {"staged": ref, "replaced": replaced}
        if refused:
            out["left_out"] = refused
        return out

    def link(self, args: dict[str, Any], types: dict[str, dict[str, Any]]) -> dict[str, Any]:
        ends: dict[str, tuple[str, str, Entry | None]] = {}
        for end in ("from", "to"):
            given = str(args.get(end) or "")
            if given in self.working.entries:
                ends[end] = (given, self.working.entries[given]["type"], None)
                continue
            entry = self.visible(given) or self.titled(given)
            if isinstance(entry, str):
                return {"error": entry}
            ends[end] = (entry.id, self.reader.type(entry.type_id).key, entry)
        (source, source_type, source_entry), (target, target_type, _) = ends["from"], ends["to"]
        if source == target:
            return {"error": "An entry cannot lead to itself."}
        spec = types.get(source_type)
        key = str(args.get("field") or "")
        one = next((f for f in (spec or {}).get("fields", []) if f["key"] == key), None)
        if one is None or one["kind"] != "link":
            name = spec["name"] if spec else source_type
            fields_ = [f["key"] for f in (spec or {}).get("fields", []) if f["kind"] == "link"]
            return {
                "error": f"A {name} has no link field “{key}”; it has: "
                f"{', '.join(fields_) or 'none'}."
            }
        if one["to"] and target_type not in one["to"]:
            return {
                "error": f"{one['label']} leads to {', '.join(one['to'])}, not to {target_type}."
            }
        staged = {
            "from": source,
            "field": key,
            "to": target,
            "quote": str(args.get("quote") or "")[:SHORT_MAX],
            "confidence": _sure(args.get("confidence")),
            "why": str(args.get("why") or "")[:SHORT_MAX],
        }
        for i, before in enumerate(self.working.links):
            if (before["from"], before["field"], before["to"]) == (source, key, target):
                self.working.links[i] = {"id": before["id"], **staged}
                return {"staged": before["id"], "replaced": True}
        if len(self.working.links) >= LINKS_STAGED_MAX:
            return {"error": f"At most {LINKS_STAGED_MAX} links are staged in one reading."}
        link_id = f"L{self.working.next_link}"
        self.working.next_link += 1
        self.working.links.append({"id": link_id, **staged})
        out: dict[str, Any] = {"staged": link_id}
        if source_entry is not None and source_entry.space_id != self.space.id:
            out["note"] = "It leads from an entry of a space above: a person will decide."
        return out

    def drop(self, what: str) -> dict[str, Any]:
        if what in self.working.entries:
            del self.working.entries[what]
            gone = [x["id"] for x in self.working.links if what in (x["from"], x["to"])]
            self.working.links = [x for x in self.working.links if x["id"] not in gone]
            return {"dropped": what, "links_dropped": gone}
        kept = [x for x in self.working.links if x["id"] != what]
        if len(kept) == len(self.working.links):
            return {"error": f"Nothing staged is called “{what}”."}
        self.working.links = kept
        return {"dropped": what}


def _sure(given: Any) -> float:
    try:
        value = float(given)
    except (TypeError, ValueError):
        return 0.0
    return min(1.0, max(0.0, value))


def answer_text(answer: dict[str, Any]) -> str:
    """A tool's answer, as the model is told it."""
    text = json.dumps(answer, ensure_ascii=False)
    if len(text) <= ANSWER_MAX:
        return text
    return text[:ANSWER_MAX] + "… (cut off here: ask for less at once)"
