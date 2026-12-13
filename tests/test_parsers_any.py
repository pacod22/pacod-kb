"""The formats read beyond PDF, DOCX, JSON, HTML and text: slides, spreadsheets, e-mails and the
others docling reads; files of no known format, as text or by their name alone."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest.mock import patch

import pytest

from pipeline.parsers import SUPPORTED_EXTENSIONS, get_parser
from pipeline.parsers.docling_any import DoclingAnyParser
from pipeline.parsers.metadata import MetadataParser, UnknownFormatParser, is_text
from pipeline.parsers.pandoc_any import PandocAnyParser
from pipeline.parsers.passthrough import PassthroughParser, prose_language

pytest.importorskip("docling")


def test_dispatch() -> None:
    for ext in ("pptx", "xlsx", "csv", "eml", "msg", "epub", "rtf", "tex", "png", ".JPG"):
        assert isinstance(get_parser(ext), DoclingAnyParser), ext
    for ext in ("odt", "rst", "org"):
        assert isinstance(get_parser(ext), PandocAnyParser), ext
    assert isinstance(get_parser("zip"), UnknownFormatParser)
    assert isinstance(get_parser(""), UnknownFormatParser)
    assert {"pptx", "xlsx", "eml", "png", "odt"} <= SUPPORTED_EXTENSIONS
    with pytest.raises(ValueError, match="docx"):
        get_parser("doc")


def test_slides(tmp_path: Path) -> None:
    from pptx import Presentation

    deck = Presentation()
    slide = deck.slides.add_slide(deck.slide_layouts[1])
    slide.shapes.title.text = "Tender ACME 2026"
    slide.placeholders[1].text = "Deadline 31 March 2026\nContact Jane Doe"
    deck.save(tmp_path / "pitch.pptx")
    result = get_parser("pptx").parse(tmp_path / "pitch.pptx")
    assert "Tender ACME 2026" in result.body and "Jane Doe" in result.body
    assert result.title == "Tender ACME 2026"
    assert result.converter.startswith("docling/")
    assert result.raw_snapshot == (tmp_path / "pitch.pptx").read_bytes()


def test_spreadsheet_has_no_language_to_guess(tmp_path: Path) -> None:
    import openpyxl

    book = openpyxl.Workbook()
    sheet = book.active
    assert sheet is not None
    sheet.append(["Name", "Email"])
    sheet.append(["Jane Doe", "jane@example.com"])
    book.save(tmp_path / "people.xlsx")
    result = get_parser("xlsx").parse(tmp_path / "people.xlsx")
    assert "| Jane Doe" in result.body
    assert result.language == "unknown"  # a table: nothing for the language check to refuse
    assert result.title == "people"


def test_email(tmp_path: Path) -> None:
    (tmp_path / "mail.eml").write_text(
        "From: Jane Doe <jane@example.com>\nTo: me@example.com\nSubject: Tender ACME\n"
        "Date: Mon, 9 Mar 2026 10:00:00 +0100\nContent-Type: text/plain; charset=utf-8\n\n"
        "Hello, the deadline is 31 March 2026. Regards, Jane\n"
    )
    result = get_parser("eml").parse(tmp_path / "mail.eml")
    assert result.title == "Tender ACME"
    assert "jane@example.com" in result.body and "31 March 2026" in result.body


def _converter(body: str) -> Any:
    document = SimpleNamespace(export_to_markdown=lambda: body)
    return SimpleNamespace(convert=lambda *_a, **_k: SimpleNamespace(document=document))


def test_image_is_read_with_ocr(tmp_path: Path) -> None:
    (tmp_path / "receipt.png").write_bytes(b"\x89PNG\r\n\x1a\n" + b"\0" * 32)
    with patch("pipeline.parsers.pdf._default_converter", lambda: _converter("## Invoice 7")):
        result = get_parser("png").parse(tmp_path / "receipt.png")
    assert result.body == "## Invoice 7"
    assert result.extraction_method == "ocr"


def test_image_without_text_is_kept_by_its_name(tmp_path: Path) -> None:
    (tmp_path / "holiday.jpg").write_bytes(b"\xff\xd8\xff" + b"\0" * 32)
    with patch("pipeline.parsers.pdf._default_converter", lambda: _converter("  ")):
        result = get_parser("jpg").parse(tmp_path / "holiday.jpg")
    assert result.converter == "metadata/1.0"
    assert "holiday.jpg" in result.body and "image/jpeg" in result.body
    assert "No text was found" in result.body


def test_binary_is_kept_by_its_name(tmp_path: Path) -> None:
    data = bytes(range(256)) * 10
    (tmp_path / "backup.zip").write_bytes(data)
    result = get_parser("zip").parse(tmp_path / "backup.zip")
    assert result.converter == "metadata/1.0"
    assert result.title == "backup"
    assert "- File: backup.zip" in result.body
    assert "- Kind: application/zip" in result.body
    assert "- Size: 2.5 KB" in result.body
    assert result.language == "unknown"
    assert result.raw_snapshot == data
    assert isinstance(MetadataParser().parse(tmp_path / "backup.zip").body, str)


def test_text_of_no_known_format_is_read_as_text(tmp_path: Path) -> None:
    (tmp_path / "contacts.vcf").write_text("BEGIN:VCARD\nFN:Jane Doe\nEND:VCARD\n")
    result = get_parser("vcf").parse(tmp_path / "contacts.vcf")
    assert "FN:Jane Doe" in result.body
    assert result.converter == PassthroughParser().parse(tmp_path / "contacts.vcf").converter


def test_is_text() -> None:
    assert is_text(b"plain")
    assert is_text("ünïcödé".encode())
    assert not is_text(b"a\0b")
    assert not is_text(b"\xff\xfe\xfa")
    cut = ("x" * 8191 + "ü").encode()[:8192]  # a character cut where the sniff ends
    assert is_text(cut)


def test_prose_language() -> None:
    assert prose_language("| a | b |\n|---|---|\n| 1 | 2 |") == "unknown"
    assert prose_language("Invoice 7") == "unknown"
    text = "The committee met on Tuesday to discuss the budget for the coming year. " * 4
    assert prose_language(text + "\n| a | b |") == "en"


def test_odt_needs_pandoc(tmp_path: Path) -> None:
    (tmp_path / "letter.odt").write_bytes(b"PK\x03\x04")
    with patch("pypandoc.convert_file", side_effect=OSError("No pandoc was found")):
        with pytest.raises(ValueError, match="pandoc is needed"):
            get_parser("odt").parse(tmp_path / "letter.odt")


def test_rst_with_pandoc(tmp_path: Path) -> None:
    (tmp_path / "notes.rst").write_text("Title\n=====\n\nBody text.\n")
    with (
        patch("pypandoc.convert_file", return_value="# Title\n\nBody text.\n"),
        patch("pypandoc.get_pandoc_version", return_value="3.1"),
    ):
        result = get_parser("rst").parse(tmp_path / "notes.rst")
    assert result.title == "Title"
    assert result.converter == "pandoc/3.1"


# ---- a Word file's title ---------------------------------------------------------------------


def test_a_word_files_title_heads_its_text() -> None:
    """pandoc keeps a Title-styled paragraph apart, as metadata: it comes back as the heading."""
    from pipeline.parsers.docx import title_first

    md = (
        '---\ntitle: "Request for Proposal: Fibre backbone upgrade"\nsubtitle: Lot 2\n'
        "author:\n- Procurement\n---\n\nIssued by Nordwind Stadtwerke GmbH.\n"
    )
    assert title_first(md) == (
        "# Request for Proposal: Fibre backbone upgrade\n\nLot 2\n\n"
        "Issued by Nordwind Stadtwerke GmbH.\n"
    )
    assert title_first("---\nauthor: Someone\n---\n\nText.\n") == "Text.\n"
    assert title_first("---\n: [broken\n---\n\nText.\n") == "Text.\n"
    assert title_first("# Plain\n\nText.\n") == "# Plain\n\nText.\n"
    assert title_first("Text.\n\n---\n\nMore.\n") == "Text.\n\n---\n\nMore.\n"
