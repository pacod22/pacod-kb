"""Files whose content cannot be read: a short Markdown note of what their name, kind and size
say, so they are kept and found by their name; and the files of no known format, which are read
as text when they are text."""

from __future__ import annotations

import mimetypes
from pathlib import Path

from pipeline.parsers import ParseResult
from pipeline.parsers.passthrough import PassthroughParser

_SNIFF_BYTES = 8192


def is_text(head: bytes) -> bool:
    """Whether the first bytes of a file are UTF-8 text (a character cut at the end is fine)."""
    if b"\0" in head:
        return False
    try:
        head.decode("utf-8")
    except UnicodeDecodeError as exc:
        return exc.start >= len(head) - 3 and len(head) == _SNIFF_BYTES
    return True


def _size(count: int) -> str:
    size = float(count)
    for unit in ("bytes", "KB", "MB"):
        if size < 1024 or unit == "MB":
            return f"{size:.0f} {unit}" if unit == "bytes" else f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} GB"  # pragma: no cover - the loop returns at MB


def unreadable(path: Path, snapshot: bytes, why: str = "") -> ParseResult:
    kind = mimetypes.guess_type(path.name)[0] or "unknown"
    lines = [
        f"# {path.name}",
        "",
        "The content of this file could not be read; only its name, kind and size are known."
        + (f" {why}" if why else ""),
        "",
        f"- File: {path.name}",
        f"- Kind: {kind}",
        f"- Size: {_size(len(snapshot))}",
    ]
    return ParseResult(
        body="\n".join(lines) + "\n",
        title=path.stem or path.name,
        language="unknown",
        extraction_method="deterministic",
        converter="metadata/1.0",
        raw_snapshot=snapshot,
    )


class MetadataParser:
    def parse(self, source: Path | str) -> ParseResult:
        path = Path(source)
        return unreadable(path, path.read_bytes())


class UnknownFormatParser:
    """A file of no known format: its text when it is text, otherwise what is known of it."""

    def parse(self, source: Path | str) -> ParseResult:
        path = Path(source)
        with path.open("rb") as fh:
            head = fh.read(_SNIFF_BYTES)
        if is_text(head):
            return PassthroughParser().parse(path)
        return MetadataParser().parse(path)
