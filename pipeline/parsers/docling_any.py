"""Slides, spreadsheets, e-mails, e-books, RTF, LaTeX, AsciiDoc and images, read with docling.

The converter is the one the PDF parser builds (:func:`pipeline.parsers.pdf._default_converter`):
docling picks its backend by the file's extension; an image goes through layout analysis and
OCR, as a scanned PDF page does.
"""

from __future__ import annotations

import importlib.metadata
import logging
from pathlib import Path

from pipeline.parsers import ParseResult
from pipeline.parsers.metadata import unreadable
from pipeline.parsers.passthrough import prose_language

logger = logging.getLogger(__name__)

IMAGES: frozenset[str] = frozenset({"png", "jpg", "jpeg", "tif", "tiff", "bmp", "webp", "gif"})
DOCLING_FORMATS: frozenset[str] = IMAGES | frozenset(
    {
        "pptx", "potx", "ppsx", "pptm", "potm", "ppsm",  # slides
        "xlsx", "xlsm", "xltx", "xltm", "csv",  # spreadsheets
        "eml", "msg",  # e-mails
        "epub", "rtf", "tex", "latex", "adoc", "asciidoc", "asc",
    }
)  # fmt: skip


class DoclingAnyParser:
    def parse(self, source: Path | str) -> ParseResult:
        from pipeline.parsers.pdf import _CONVERT_LOCK, _default_converter, _limit

        path = Path(source)
        snapshot = path.read_bytes()
        with _CONVERT_LOCK:  # docling is not thread-safe
            result = _default_converter().convert(
                str(path),
                max_num_pages=_limit("PDF_MAX_PAGES", 2000),
                max_file_size=_limit("PDF_MAX_BYTES", 200 * 1024 * 1024),
            )
        body = result.document.export_to_markdown().strip()
        image = path.suffix.lower().lstrip(".") in IMAGES
        if not body:
            logger.info("docling found no text in %s", path.name)
            return unreadable(path, snapshot, "No text was found in it.")
        return ParseResult(
            body=body,
            title=_title(body, path.stem),
            language=prose_language(body),
            extraction_method="ocr" if image else "deterministic",
            converter=f"docling/{_version()}",
            raw_snapshot=snapshot,
        )


def _title(md: str, fallback: str) -> str:
    for line in md.splitlines():
        stripped = line.strip()
        if stripped.startswith("#"):
            return stripped.lstrip("#").strip() or fallback
    return fallback


def _version() -> str:
    try:
        return importlib.metadata.version("docling")
    except importlib.metadata.PackageNotFoundError:
        return "unknown"
