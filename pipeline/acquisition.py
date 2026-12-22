"""Document acquisition: hashing, snapshotting, dedup, manifest writing."""

from __future__ import annotations

import dataclasses
import hashlib
import json
import logging
import re
import shutil
import subprocess
import unicodedata
import urllib.parse
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import TYPE_CHECKING, Any

from pipeline.config import Config
from pipeline.doc_ids import (
    check_external_id,
    external_doc_id,
    external_version_id,
    project_doc_id,
)
from pipeline.fs_layout import (
    find_folder_by_doc_id,
    new_doc_folder,
    read_manifest,
    write_json_atomic,
)
from pipeline.normalize import assemble_document, char_count_normalized
from pipeline.parsers import ParseResult, get_parser
from pipeline.projects import default_project_slug, is_level
from pipeline.schema_validation import validate as validate_schema

if TYPE_CHECKING:
    from pipeline.document_store import DocumentStore
    from pipeline.gateway import Attribution

logger = logging.getLogger(__name__)


# ISO 639-1 codes for the languages with full pipeline support.
# langdetect returns these codes; "unknown" is always allowed (short texts).
SUPPORTED_LANGUAGES: frozenset[str] = frozenset(
    {"en", "de", "bg", "ru", "sr", "mk", "hr", "sl", "unknown"}
)


@dataclass(frozen=True)
class IngestOptions:
    """The switches an ingest follows: the dashboard's, with a request's overrides.

    Every API-side ingest path (single URL, URL batch, upload, dropzone, watch)
    builds one through ``pipeline.api._ingest_options`` so the runtime switches
    apply everywhere; the CLI follows the env config instead.
    """

    llm_convert: bool | None = None
    trusted: bool = False
    validate_language: bool | None = None
    llm_runtime_config: dict[str, Any] | None = None

    def kwargs(self) -> dict[str, Any]:
        return {
            "llm_convert": self.llm_convert,
            "trusted": self.trusted,
            "validate_language": self.validate_language,
            "llm_runtime_config": self.llm_runtime_config,
        }


def _validate(data: dict[str, Any], schema_name: str) -> None:
    validate_schema(data, schema_name)


_gateway_warned = False


def _warn_gateway_unconfigured() -> None:
    """Conversion is on but no gateway is set up: keep the deterministic parse, say so once."""
    global _gateway_warned
    if not _gateway_warned:
        _gateway_warned = True
        logger.warning(
            "LLM conversion skipped: PACOD_GW_URL / PACOD_GW_API_KEY are not set "
            "(documents keep their deterministic parse)"
        )


def clean_title(text: str) -> str:
    """Strip leading/trailing special characters from a document title.

    Removes any run of non-alphanumeric characters (e.g. ``* % [ ] & $ ( ) { }``,
    quotes, punctuation, whitespace) from the start and end of *text*, while
    leaving characters inside the title untouched. Unicode-aware, so letters in
    Cyrillic and other scripts are preserved.
    """
    return re.sub(r"^[^\w]+|[^\w]+$", "", text, flags=re.UNICODE)


def slugify(text: str, max_len: int = 50) -> str:
    text = text.lower().strip()
    text = unicodedata.normalize("NFKD", text)
    text = re.sub(r"[^\w\s-]", "", text, flags=re.UNICODE)
    text = re.sub(r"[\s_]+", "-", text)
    text = text.strip("-")
    return (text or "untitled")[:max_len]


def sha256_of_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _existing(
    doc_id: str, config: Config, store: DocumentStore | None
) -> tuple[dict[str, Any], Path | None] | None:
    """(manifest, folder) of *doc_id* when it is already stored; no folder in database mode."""
    if store is not None:
        try:
            return store.load_manifest(doc_id), None
        except KeyError:
            return None
    folder = find_folder_by_doc_id(config.documents_dir, doc_id)
    return (read_manifest(folder) or {}, folder) if folder is not None else None


def external_versions(
    project: str, external_id: str, config: Config, store: DocumentStore | None
) -> list[tuple[str, dict[str, Any], Path | None]]:
    """(doc_id, manifest, folder) of each version of the document *external_id* names in
    *project*, oldest first; the last is the current one. Versions are erased together
    (pipeline/api_routes/documents.py), so the first one missing ends them."""
    out: list[tuple[str, dict[str, Any], Path | None]] = []
    while True:
        doc_id = external_version_id(project, external_id, len(out))
        found = _existing(doc_id, config, store)
        if found is None:
            return out
        out.append((doc_id, found[0], found[1]))


def external_history(
    project: str, external_id: str, config: Config, store: DocumentStore | None
) -> list[tuple[str, dict[str, Any], Path | None]]:
    """:func:`external_versions`, and before them the document of no name its first version
    superseded, when it did: one taken into a space from a shared project and then replaced
    there (kb_api/shared.py). What goes with the document goes with it: when it is erased,
    and when a version is indexed (superseded)."""
    versions = external_versions(project, external_id, config, store)
    prior = str(versions[0][1].get("supersedes") or "") if versions else ""
    found = _existing(prior, config, store) if prior else None
    if found is None or found[0].get("external_id"):
        return versions
    return [(prior, found[0], found[1]), *versions]


def current_external(
    project: str, external_id: str, config: Config, store: DocumentStore | None
) -> tuple[str, tuple[dict[str, Any], Path | None] | None]:
    """The id of the current version of *external_id* in *project*, with (manifest, folder) when
    it is stored; else the id its first version will have, and None."""
    versions = external_versions(project, external_id, config, store)
    if not versions:
        return external_doc_id(project, external_id), None
    doc_id, manifest, folder = versions[-1]
    return doc_id, (manifest, folder)


def known_document(
    sha256: str, project: str | None, config: Config, store: DocumentStore | None
) -> tuple[str, dict[str, Any] | None, Path | None]:
    """(doc_id, manifest, folder) for content with *sha256* in *project* (None: the default).

    The manifest is None when the project does not hold the content yet; doc_id is then the
    id to store it under: the content hash, unless another project's document has it.
    """
    default: str | None = None

    def slug_of(tag: Any) -> str:
        nonlocal default
        if tag and tag != "default":
            return str(tag)
        if default is None:
            default = default_project_slug(config, getattr(store, "_factory", None))
        return default

    plain = _existing(sha256, config, store)
    named = bool(project) and project != "default"
    own_id = project_doc_id(slug_of(project), sha256) if plain or named else None
    if own_id is not None and (own := _existing(own_id, config, store)) is not None:
        return own_id, own[0], own[1]
    if plain is None:
        return sha256, None, None
    if slug_of(plain[0].get("project")) == slug_of(project):
        return sha256, plain[0], plain[1]
    assert own_id is not None
    return own_id, None, None


def _unchanged(manifest: dict[str, Any], **fields: Any) -> bool:
    """True when a stored, current, cleared document already has these fields."""
    return (
        manifest.get("status") == "ok"
        and not manifest.get("valid_until")
        and all((manifest.get(k) or "") == (v or "") for k, v in fields.items())
    )


def _persist(
    config: Config,
    store: DocumentStore | None,
    front_matter: dict[str, Any],
    body: str,
    snapshot: bytes,
    source_ext: str,
    *,
    status: str,
    events: list[tuple[str, str]],
    replaces: tuple[dict[str, Any], Path | None] | None = None,
) -> Path | None:
    """Write one document (its folder in filesystem mode), in place of *replaces* if given."""
    doc_id = str(front_matter["doc_id"])
    _validate(front_matter, "frontmatter.json")
    manifest: dict[str, Any] = {
        **front_matter,
        "status": status,
        "error": None,
        "chunk_count": 0,
    }
    _validate(manifest, "manifest.json")

    if store is not None:
        write = store.replace if replaces is not None else store.save
        write(doc_id, front_matter, body, snapshot, source_ext, status=status)
        for event, detail in events:
            store.append_event(doc_id, event, detail)
        logger.info("Ingested %s → store", doc_id[:8])
        return None

    # Parsing succeeded by now: only then does the previous content go.
    if replaces is not None and replaces[1] is not None:
        shutil.rmtree(replaces[1])
        manifest["events"] = list(replaces[0].get("events") or [])
    config.documents_dir.mkdir(parents=True, exist_ok=True)
    folder = new_doc_folder(config.documents_dir, doc_id, slugify(str(front_matter["title"])))
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "document.md").write_text(assemble_document(front_matter, body), encoding="utf-8")
    (folder / f"source{source_ext}").write_bytes(snapshot)
    write_json_atomic(folder / "manifest.json", manifest)

    from pipeline.events import append_event

    for event, detail in events:
        append_event(folder / "manifest.json", event, detail)
    logger.info("Ingested %s → %s", doc_id[:8], folder.name)
    # A commit outlives an erase, so a level's documents, which are promised to go, get none.
    if not is_level(str(front_matter.get("project") or "")):
        _git_commit(config, folder, str(front_matter["title"]), doc_id[:8])
    return folder


def _git_commit(config: Config, doc_folder: Path, title: str, doc_id_short: str) -> None:
    if not config.git_autocommit:
        return
    try:
        repo_root = config.kb_root
        rel = doc_folder.relative_to(repo_root)
        subprocess.run(["git", "-C", str(repo_root), "add", str(rel)], check=True)
        msg = f"ingest: add '{title}' [{doc_id_short}]"
        subprocess.run(["git", "-C", str(repo_root), "commit", "-m", msg], check=True)
        logger.info("git commit: %s", msg)
    except Exception as exc:
        logger.warning("git autocommit failed (non-fatal): %s", exc)


def ingest_document(
    source: str,
    config: Config,
    *,
    doc_type: str = "generic",
    source_version: str = "",
    supersedes: str | None = None,
    trusted: bool = False,
    store: DocumentStore | None = None,
    json_convert: bool = True,
    llm_convert: bool | None = None,
    llm_runtime_config: dict[str, Any] | None = None,
    validate_language: bool | None = None,
    project: str | None = None,
    url_only: bool = False,
    public_only: bool = False,
    external_id: str | None = None,
    attribution: Attribution | None = None,
    keep_history: bool = False,
    vectors: bool = True,
) -> tuple[str, Path | None]:
    """Ingest a document and return (doc_id, doc_folder).

    When *store* is provided (database mode) the folder is always None.
    Raises ValueError on parse failure.  Returns immediately (no-op) if the
    project already holds the same content.

    *json_convert* — when ``False`` and the source is a ``.json`` file, the
    raw JSON text is stored verbatim instead of being converted to Markdown.
    *project* — project slug this document belongs to; ``None`` means the
    default project (resolved through the project registry).
    *url_only* — when ``True`` the source must be an http(s) URL; local paths
    are rejected.  Set by every caller whose source string comes from a user
    as a "URL" so it can never be used to read files from the server.
    *public_only* — a URL is fetched only from public addresses, whatever
    ``WEB_FETCH_ALLOW_PRIVATE`` says.
    *external_id* — the caller's own name for the document, unique in *project*
    (required): ingesting it again replaces the document instead of adding one.
    *keep_history* — with *external_id*: a changed document becomes a new version, with an id
    of its own (``external_version_id``) and ``supersedes`` the current one, which the caller
    then supersedes once the new one is indexed, as on the shared path. *supersedes* with it:
    a document of no name of the project that the first version takes the place of (ignored once
    there is one).
    *vectors* — ``False``: it is indexed for keyword search alone, with no vectors in the vector
    store (``vectors: false`` in its front matter, which every later indexing follows).
    """
    if external_id is not None:
        check_external_id(external_id)
        if not project:
            raise ValueError("external_id needs a project")
        if supersedes and not keep_history:
            raise ValueError("a document with an external_id names its versions itself")
    elif keep_history:
        raise ValueError("keep_history needs an external_id")
    source_str = str(source)
    if url_only:
        from pipeline.parsers.web import require_http_url

        source_str = require_http_url(source_str)
    is_url = source_str.startswith(("http://", "https://"))

    # --- fetch / read source bytes ---
    if is_url:
        from pipeline.parsers.web import _browser_fetch

        source_bytes = _browser_fetch(source_str, public_only=public_only)
        source_ext = ".html"
        raw_name = source_str.split("/")[-1].split("?")[0] or "page.html"
        source_filename = unicodedata.normalize(
            "NFC", urllib.parse.unquote(raw_name, encoding="utf-8")
        )
    else:
        source_path = Path(source_str)
        if not source_path.exists():
            raise FileNotFoundError(f"Source file not found: {source_path}")
        source_bytes = source_path.read_bytes()
        source_ext = source_path.suffix
        source_filename = unicodedata.normalize("NFC", source_path.name)

    content_sha256 = sha256_of_bytes(source_bytes)

    # --- idempotency check ---
    replaces: tuple[dict[str, Any], Path | None] | None = None
    if external_id is not None:
        versions = external_versions(str(project), external_id, config, store)
        doc_id, replaces = current_external(str(project), external_id, config, store)
        if versions:
            supersedes = None  # its own versions say what it supersedes
        elif supersedes:
            # Its first version takes the place of a document of no name of this project.
            prior = _existing(supersedes, config, store)
            if prior is None or prior[0].get("external_id") or prior[0].get("project") != project:
                raise ValueError("supersedes: no document of this project without a name")
        if replaces is not None and _unchanged(
            replaces[0],
            source_sha256=content_sha256,
            source_file=source_filename,
            source_uri=source_str if is_url else replaces[0].get("source_uri"),
            source_version=source_version,
            doc_type=doc_type,
        ) and (replaces[0].get("vectors") is not False) == vectors:
            logger.info("Document %s unchanged — skipping", doc_id[:8])
            return doc_id, replaces[1]
        if keep_history and replaces is not None:
            # A new version beside the current one, which stays as it is until superseded.
            supersedes, replaces = doc_id, None
            doc_id = external_version_id(str(project), external_id, len(versions))
    else:
        doc_id, known, existing = known_document(content_sha256, project, config, store)
        if known is not None:
            logger.info("Document %s already ingested (sha256 match) — skipping", doc_id[:8])
            return doc_id, existing

    # --- parse ---
    now_utc = datetime.now(UTC).isoformat()
    parser = get_parser(source_ext.lstrip("."), source_uri=source_str, json_convert=json_convert)

    try:
        if is_url:
            # WebParser already fetched — re-use snapshot bytes
            from pipeline.parsers.web import WebParser

            wp = WebParser()
            result: ParseResult = wp._parse_bytes(source_bytes, source_str)
        else:
            # For PDFs, pass config to enable Phase 4 OCR pipeline
            if source_ext.lstrip(".").lower() == "pdf":
                from pipeline.parsers.pdf import PdfParser

                pdf_parser = PdfParser()
                result = pdf_parser.parse(Path(source_str), config=config)
            else:
                result = parser.parse(Path(source_str))
    except Exception as exc:
        logger.error("Parse failed for %s: %s", source_str, exc)
        raise ValueError(f"Parse failed: {exc}") from exc

    # --- language check ---
    effective_language_validation = (
        validate_language if validate_language is not None else config.language_validation_enabled
    )
    lang = result.language
    if effective_language_validation and lang not in SUPPORTED_LANGUAGES:
        raise ValueError(
            f"Unsupported language '{lang}'. "
            f"Supported: {', '.join(sorted(SUPPORTED_LANGUAGES - {'unknown'}))}."
        )
    if effective_language_validation and lang == "unknown":
        logger.warning("Could not detect language for %s — proceeding anyway", source_filename)
    if not effective_language_validation and lang not in SUPPORTED_LANGUAGES:
        logger.warning(
            "Language validation disabled; allowing unsupported language '%s' for %s",
            lang,
            source_filename,
        )

    from pipeline.ledger import ledger_session_factory

    session_factory = ledger_session_factory(config, store)
    security_on = config.content_security_enabled and not trusted
    quarantined = False
    security_summary = ""

    # What the gateway records for this document's LLM calls: the job (or, without
    # one, the document) as the trace, the project as the end user.
    from pipeline.gateway import Attribution as _Attribution
    from pipeline.gateway import get_gateway

    base_attr = attribution or _Attribution(task="document_conversion")
    base_attr = dataclasses.replace(
        base_attr,
        trace=base_attr.trace or doc_id[:16],
        end_user=base_attr.end_user or project,
    )

    def _security_scan(text: str, scan_title: str) -> None:
        nonlocal quarantined, security_summary
        from pipeline.content_security import scan_content

        scan = scan_content(
            text,
            scan_title,
            config,
            session_factory=session_factory,
            runtime_config=llm_runtime_config,
            attribution=dataclasses.replace(base_attr, task="content_security"),
        )
        security_summary = scan.summary()
        if scan.verdict == "block":
            raise ValueError(f"Content security check failed: {security_summary}")
        quarantined = quarantined or scan.verdict == "quarantine"

    # --- content security scan on the deterministic parse ---
    # Runs *before* any LLM sees the text: the converter could act on injected
    # instructions, and conversion strips the very signals the scanner looks for
    # (zero-width/bidi characters, hidden markup, script blocks).
    if security_on:
        _security_scan(result.body, clean_title(result.title or source_filename) or "untitled")

    # --- LLM conversion (optional; replaces body with LLM-formatted Markdown) ---
    # per-call llm_convert overrides the global config flag when explicitly set
    effective_llm = llm_convert if llm_convert is not None else config.llm_converter_enabled
    converted = False
    if effective_llm and quarantined:
        logger.warning("Skipping LLM conversion for %s: content flagged for review", source_str)
    elif effective_llm and not get_gateway(config).configured():
        _warn_gateway_unconfigured()
    elif effective_llm:
        from pipeline.parsers.llm import convert_with_llm

        try:
            result = convert_with_llm(
                result,
                config,
                source_bytes=source_bytes,
                source_ext=source_ext,
                runtime_config=llm_runtime_config,
                session_factory=session_factory,
                attribution=dataclasses.replace(base_attr, task="document_conversion"),
            )
            converted = True
        except Exception as exc:
            # Conversion is an optional polish step: a truncated/refused/failed
            # call must not lose the document.
            logger.warning(
                "LLM conversion failed for %s (%s) — keeping deterministic parse",
                source_str,
                exc,
            )

    # --- content noise filter (strip boilerplate / running headers / page numbers) ---
    body = result.body
    if config.content_noise_filter_enabled:
        from pipeline.content_filter import strip_noise

        body = strip_noise(body)

    # --- legal / paper heading promotion ---
    if doc_type in {"legal_code", "regulation", "directive"}:
        from pipeline.promote_legal import promote_legal

        body = promote_legal(body)
    elif doc_type == "paper":
        from pipeline.promote_paper import promote_paper

        body = promote_paper(body)

    # --- finalize display title (strip leading/trailing special characters) ---
    title = clean_title(result.title or source_filename) or "untitled"

    # --- re-scan the LLM output (the model may have introduced or surfaced content) ---
    if security_on and converted:
        _security_scan(body, title)

    # --- Phase 4: OCR review queue for low-confidence pages ---
    ocr_review = False
    if result.page_confidences is not None:
        flagged_pages = [
            p
            for p, conf in result.page_confidences.items()
            if conf < config.ocr_confidence_threshold
        ]
        if flagged_pages:
            ocr_review = True
            from pipeline.ocr import OcrResult, route_to_review

            ocr_result = OcrResult(
                body=body,
                extraction_method=result.extraction_method,
                page_confidences=result.page_confidences,
                min_confidence=result.confidence,
                image_pages=[p for p, conf in result.page_confidences.items() if conf < 1.0],
                flagged_pages=flagged_pages,
            )
            route_to_review(doc_id, ocr_result, config)

    # --- type-specific metadata (article from URL: extract HTML meta tags) ---
    type_meta: dict[str, str | None] = {}
    if doc_type == "article" and is_url:
        from pipeline.promote_article import extract_article_meta

        type_meta = extract_article_meta(source_bytes)

    # --- front matter (common to both storage modes) ---
    front_matter: dict[str, Any] = {
        "doc_id": doc_id,
        "title": title,
        "source_file": source_filename,
        "source_uri": source_str,
        "source_version": source_version,
        "source_sha256": content_sha256,
        "retrieved_at": now_utc,
        "converted_at": now_utc,
        "converter": result.converter,
        "extraction_method": result.extraction_method,
        "language": result.language,
        "doc_type": doc_type,
        "supersedes": supersedes,
        "valid_until": None,
        "project": project or default_project_slug(config, getattr(store, "_factory", None)),
        **({"external_id": external_id} if external_id is not None else {}),
        **({} if vectors else {"vectors": False}),
        **type_meta,
    }

    doc_status = "review" if (quarantined or ocr_review) else "ok"
    snapshot_bytes = result.raw_snapshot if result.raw_snapshot is not None else source_bytes

    # --- round-trip character-count check (warn only) ---
    _check_roundtrip(source_bytes, source_ext, body)

    usage_payload: dict[str, Any] | None = None
    if result.llm_usage and result.converter:
        # The gateway's figures: tokens, its price (cost/currency) and request id.
        from pipeline.llm_management import record_usage_event, to_usage_payload

        usage_payload = to_usage_payload(result.llm_usage)
        usage_payload["model"] = result.converter
        # The ledger exists in both backends (pipeline/ledger.py).
        record_usage_event(
            session_factory=session_factory,
            user_id=base_attr.user_id,
            session_id=None,
            turn_id=doc_id,
            model=str(usage_payload["model"]),
            purpose="document_conversion",
            input_tokens=int(usage_payload.get("input_tokens", 0)),
            output_tokens=int(usage_payload.get("output_tokens", 0)),
            cached_tokens=int(usage_payload.get("cached_tokens", 0)),
            cost_usd=usage_payload.get("cost"),
            currency=usage_payload.get("currency"),
            request_id=usage_payload.get("request_id"),
        )

    events = [("ingested" if replaces is None else "updated", source_str)]
    if usage_payload is not None:
        events.append(("llm_usage", json.dumps(usage_payload, ensure_ascii=False)))
    if quarantined:
        events.append(("security_flagged", f"quarantined for review: {security_summary}"))
        logger.warning(
            "Content security: %s quarantined (status=review, not indexed): %s",
            source_filename,
            security_summary,
        )
    if ocr_review:
        events.append(
            ("review_flagged", f"OCR confidence below threshold on pages: {flagged_pages}")
        )
    folder = _persist(
        config,
        store,
        front_matter,
        body,
        snapshot_bytes,
        source_ext,
        status=doc_status,
        events=events,
        replaces=replaces,
    )
    return doc_id, folder


def ingest_text(
    text: str,
    config: Config,
    *,
    title: str,
    project: str,
    external_id: str,
    doc_type: str = "generic",
    language: str = "unknown",
    source_uri: str = "",
    trusted: bool = False,
    store: DocumentStore | None = None,
) -> tuple[str, Path | None]:
    """Store *text* (Markdown) as the document *external_id* of *project*, replacing it.

    For short texts another program keeps: no parsing, no language check, no noise filter
    and no LLM, which all expect documents and would damage or leak a few lines. The
    content-security rules still apply, without their LLM second opinion.
    """
    body = text.strip()
    if not body:
        raise ValueError("text is empty")
    check_external_id(external_id)
    doc_id, replaces = current_external(project, external_id, config, store)
    display_title = clean_title(title) or "untitled"
    uri = source_uri or f"external:{external_id}"
    source_bytes = body.encode("utf-8")
    now_utc = datetime.now(UTC).isoformat()
    front_matter: dict[str, Any] = {
        "doc_id": doc_id,
        "title": display_title,
        "source_file": f"{slugify(display_title)}.md",
        "source_uri": uri,
        "source_version": "",
        "source_sha256": sha256_of_bytes(source_bytes),
        "retrieved_at": now_utc,
        "converted_at": now_utc,
        "converter": "text/1.0",
        "extraction_method": "deterministic",
        "language": language,
        "doc_type": doc_type,
        "supersedes": None,
        "valid_until": None,
        "project": project,
        "external_id": external_id,
    }
    same = ("source_sha256", "title", "source_uri", "language", "doc_type")
    if replaces is not None and _unchanged(replaces[0], **{k: front_matter[k] for k in same}):
        return doc_id, replaces[1]

    events = [("ingested" if replaces is None else "updated", uri)]
    status = "ok"
    if config.content_security_enabled and not trusted:
        from pipeline.content_security import scan_content

        rules_only = dataclasses.replace(config, content_security_llm_enabled=False)
        scan = scan_content(body, display_title, rules_only)
        if scan.verdict == "block":
            raise ValueError(f"Content security check failed: {scan.summary()}")
        if scan.verdict == "quarantine":
            status = "review"
            events.append(("security_flagged", f"quarantined for review: {scan.summary()}"))
            logger.warning("Content security: %s quarantined (not indexed)", doc_id[:8])
    folder = _persist(
        config,
        store,
        front_matter,
        body,
        source_bytes,
        ".md",
        status=status,
        events=events,
        replaces=replaces,
    )
    return doc_id, folder


def copy_document(
    doc_id: str,
    config: Config,
    *,
    project: str,
    external_id: str,
    trusted: bool = False,
    attribution: Attribution | None = None,
    llm_runtime_config: dict[str, Any] | None = None,
    store: DocumentStore | None = None,
) -> tuple[str, Path | None]:
    """Copy a stored document into *project* as *external_id*, replacing an earlier copy.

    The copy is scanned as a new document is (unless *trusted*): the original may have come in
    without the scan's second opinion, or before the scan was on.
    """
    check_external_id(external_id)
    source = _existing(doc_id, config, store)
    if source is None:
        raise ValueError(f"document {doc_id[:8]} not found")
    manifest, folder = source
    if store is not None:
        body = store.load_body(doc_id)
        snapshot, _name = store.load_source_blob(doc_id)
    else:
        from pipeline.document_store import FilesystemDocumentStore

        files = FilesystemDocumentStore(config)
        body = files.load_body(doc_id)
        snapshot, _name = files.load_source_blob(doc_id)
    ext = Path(str(manifest.get("source_file") or "")).suffix or ".md"
    copy_id, replaces = current_external(project, external_id, config, store)
    if copy_id == doc_id:
        raise ValueError("a document cannot be copied onto itself")
    own = {"status", "error", "chunk_count", "events"}
    front_matter = {k: v for k, v in manifest.items() if k not in own and not k.startswith("_")}
    front_matter.update(
        doc_id=copy_id,
        project=project,
        external_id=external_id,
        source_version=manifest.get("source_version") or "",
        supersedes=None,
        valid_until=None,
    )
    status = str(manifest.get("status") or "ok")
    events = [("copied", "from another project")]
    if status == "ok" and config.content_security_enabled and not trusted:
        from pipeline.content_security import scan_content
        from pipeline.ledger import ledger_session_factory

        scan = scan_content(
            body,
            str(manifest.get("title") or "untitled"),
            config,
            session_factory=ledger_session_factory(config, store),
            runtime_config=llm_runtime_config,
            attribution=attribution,
        )
        if scan.verdict == "block":
            raise ValueError(f"Content security check failed: {scan.summary()}")
        if scan.verdict == "quarantine":
            status = "review"
            events.append(("security_flagged", f"quarantined for review: {scan.summary()}"))
            logger.warning("Content security: %s quarantined (not indexed)", copy_id[:8])
    target = _persist(
        config,
        store,
        front_matter,
        body,
        snapshot,
        ext,
        status=status,
        events=events,
        replaces=replaces,
    )
    return copy_id, target


def _check_roundtrip(source_bytes: bytes, source_ext: str, extracted_body: str) -> None:
    """Log a warning if char count diverges by more than 2% (text formats only)."""
    ext = source_ext.lstrip(".").lower()
    if ext not in ("txt", "md"):
        return
    try:
        source_text = source_bytes.decode("utf-8", errors="replace")
        src_count = char_count_normalized(source_text)
        body_count = char_count_normalized(extracted_body)
        if src_count == 0:
            return
        diff = abs(src_count - body_count) / src_count
        if diff > 0.02:
            logger.warning(
                "Round-trip char count divergence %.1f%% (source=%d, body=%d)",
                diff * 100,
                src_count,
                body_count,
            )
    except Exception:
        pass
