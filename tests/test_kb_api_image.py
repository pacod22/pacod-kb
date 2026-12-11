"""kb-api's image (Dockerfile.api) has kb_api, kblog and kb.yaml: the code may need no more."""

from __future__ import annotations

import ast
import re
import tomllib
from pathlib import Path

_ROOT = Path(__file__).parent.parent
_FILES = sorted((_ROOT / "kb_api").rglob("*.py")) + sorted((_ROOT / "kblog").rglob("*.py"))


def _imported() -> set[str]:
    """The top-level name of every module kb_api and kblog import."""
    names: set[str] = set()
    for path in _FILES:
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.Import):
                names |= {alias.name.split(".")[0] for alias in node.names}
            elif isinstance(node, ast.ImportFrom) and node.module:
                assert node.level == 0, path
                names.add(node.module.split(".")[0])
    return names


def test_kb_api_imports_neither_the_pipeline_nor_the_ui() -> None:
    assert not _imported() & {"pipeline", "web", "eval", "tests"}


def test_the_image_has_what_kb_api_reads() -> None:
    from kb_api.identity import MANIFEST_PATH

    dockerfile = (_ROOT / "Dockerfile.api").read_text(encoding="utf-8")
    copied = set(re.findall(r"^COPY ([\w./]+) ", dockerfile, re.MULTILINE))
    copied = {name.rstrip("/") for name in copied}
    assert {"kb_api", "kblog", "web/authz/kb.yaml"} <= copied
    # Of the UI's files, kb's roles alone.
    assert {name for name in copied if name.startswith("web")} == {"web/authz/kb.yaml"}
    assert MANIFEST_PATH.resolve() == (_ROOT / "web/authz/kb.yaml").resolve()


def test_dev_has_the_dependencies_of_kb_api_too() -> None:
    # Otherwise the tests and mypy run against other versions than the image has, or none.
    project = tomllib.loads((_ROOT / "pyproject.toml").read_text(encoding="utf-8"))
    groups = project["dependency-groups"]
    everything = set(project["project"]["dependencies"]) | {
        x for group in ("dev", "ui") for x in groups[group] if isinstance(x, str)
    }
    everything |= set(project["project"]["optional-dependencies"]["postgres"])
    assert set(groups["kb-api"]) <= everything
