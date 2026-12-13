"""OpenDocument text, reStructuredText and Org files, read with pandoc (as DOCX is)."""

from __future__ import annotations

from pathlib import Path

from pipeline.parsers import ParseResult
from pipeline.parsers.passthrough import prose_language

# The extension, and pandoc's name for the format.
PANDOC_FORMATS: dict[str, str] = {"odt": "odt", "rst": "rst", "org": "org"}


class PandocAnyParser:
    def parse(self, source: Path | str) -> ParseResult:
        import pypandoc  # type: ignore[import-untyped]

        path = Path(source)
        snapshot = path.read_bytes()
        ext = path.suffix.lower().lstrip(".")
        try:
            body: str = pypandoc.convert_file(
                str(path),
                "markdown",
                format=PANDOC_FORMATS[ext],
                extra_args=["--wrap=none", "--markdown-headings=atx"],
            )
            version = str(pypandoc.get_pandoc_version())
        except OSError as exc:
            raise ValueError(f"pandoc is needed to read .{ext} files: {exc}") from exc
        body = body.strip()
        title = next(
            (ln.strip().lstrip("#").strip() for ln in body.splitlines() if ln.startswith("#")),
            path.stem,
        )
        return ParseResult(
            body=body,
            title=title or path.stem,
            language=prose_language(body),
            extraction_method="deterministic",
            converter=f"pandoc/{version}",
            raw_snapshot=snapshot,
        )
