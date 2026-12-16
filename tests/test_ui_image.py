"""kb-ui's image (Dockerfile.ui) has kb's rules, which the UI reads and publishes to pacod-id."""

from __future__ import annotations

import re
from pathlib import Path

_ROOT = Path(__file__).parent.parent


def test_the_image_has_kbs_rules() -> None:
    from web.identity import MANIFEST_PATH

    dockerfile = (_ROOT / "Dockerfile.ui").read_text(encoding="utf-8")
    copied = {
        name.rstrip("/") for name in re.findall(r"^COPY ([\w./]+) ", dockerfile, re.MULTILINE)
    }
    assert {"web", "authz", "kblog"} <= copied
    assert MANIFEST_PATH.resolve() == (_ROOT / "authz/kb.yaml").resolve()
    assert MANIFEST_PATH.is_file()
