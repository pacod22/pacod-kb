"""Document ids.

A document's id is the SHA-256 of its source bytes, with two exceptions:

* content another project already holds gets an id of this project's own, so the same file in
  two projects is two documents (chunk ids derive from the document id: sharing one would
  share the index entries);
* a caller that names a document itself (``external_id``) gets an id derived from that name,
  so saving it again replaces the same document whatever its content. Saved again with its
  history kept, it gets a new version beside the old one instead: version *k* (from 1) has an id
  derived from the name and *k*, so the versions are found in order without a search
  (pipeline/acquisition.py ``external_versions``).
"""

from __future__ import annotations

import hashlib
import re

_EXTERNAL_ID_RE = re.compile(r"[\x21-\x7e]{1,200}")


def _digest(*parts: str) -> str:
    return hashlib.sha256("\0".join(parts).encode("utf-8")).hexdigest()


def external_doc_id(project: str, external_id: str) -> str:
    """The id of the document a caller names *external_id* in *project*."""
    return _digest("kb:external", project, external_id)


def external_version_id(project: str, external_id: str, version: int) -> str:
    """The id of version *version* of the document *external_id* in *project*: the first (0)
    is :func:`external_doc_id`'s."""
    if version == 0:
        return external_doc_id(project, external_id)
    return _digest("kb:external", project, external_id, str(version))


def project_doc_id(project: str, content_sha256: str) -> str:
    """The id, in *project*, of content whose plain id belongs to another project."""
    return _digest("kb:project", project, content_sha256)


def check_external_id(external_id: str) -> str:
    """Return *external_id*, or raise ``ValueError`` unless it is 1-200 printable ASCII."""
    if not _EXTERNAL_ID_RE.fullmatch(external_id):
        raise ValueError("external_id must be 1 to 200 printable ASCII characters, no spaces")
    return external_id
