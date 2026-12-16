"""The OpenAPI documents of kb-api and the pipeline, which the UI's API types are made from
(ui/src/lib/api/; openapi-typescript turns them into TypeScript).

    uv run python -m scripts.openapi    write them (make openapi)

tests/test_openapi_files.py fails when a written one is not what the code says (make
openapi-check): write them again with the change that made them so, and commit both.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "ui" / "src" / "lib" / "api"


def _apps() -> dict[str, Any]:
    from kb_api.app import app as kb_api
    from pipeline.api import app as pipeline

    return {"kb-api": kb_api, "pipeline": pipeline}


def documents() -> dict[Path, str]:
    """Each file, and what it is to hold."""
    return {
        FOLDER / f"{name}.openapi.json": json.dumps(app.openapi(), indent=2, ensure_ascii=False)
        + "\n"
        for name, app in _apps().items()
    }


def main() -> None:
    FOLDER.mkdir(parents=True, exist_ok=True)
    for path, text in documents().items():
        before = path.read_text(encoding="utf-8") if path.exists() else None
        if before != text:
            path.write_text(text, encoding="utf-8")
        print(f"{path.relative_to(ROOT)}: {'unchanged' if before == text else 'written'}")


if __name__ == "__main__":
    main()
