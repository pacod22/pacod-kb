"""platform/: kb's share of the shared configuration (pacod-stack/docs/NETWORK.md, section 4)."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path

_ROOT = Path(__file__).parent.parent
_PG = _ROOT / "platform" / "postgres"


def test_kb_db_script_never_demotes_the_connecting_role() -> None:
    script = (_PG / "kb-db.sh").read_text(encoding="utf-8")
    # kb's own stack connects as kb, its PostgreSQL's superuser: ALTER ROLE would lock it out.
    assert "WHERE current_user <> 'kb' \\gexec" in script
    assert "LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE" in script
    # Secrets via \getenv, never on a command line; the schema is applied as kb.
    assert "\\getenv pw KB_DATABASE_PASSWORD" in script
    assert "SET ROLE kb;" in script


def test_kb_api_gets_a_database_only_where_its_password_is_set() -> None:
    """pacod-db-init runs every *-db.sh it finds, on stacks that know nothing of kb-api too."""
    env = {"PATH": "/nonexistent", "PGHOST": "nowhere"}
    script = str(_PG / "kb-api-db.sh")
    for given in ({}, {"KB_API_DB_PASSWORD": ""}):
        done = subprocess.run(["/bin/sh", script], env={**env, **given}, capture_output=True)
        assert (done.returncode, done.stdout, done.stderr) == (0, b"", b"")
    # With it: psql, which this path does not have.
    done = subprocess.run(
        ["/bin/sh", script], env={**env, "KB_API_DB_PASSWORD": "x"}, capture_output=True
    )
    assert done.returncode != 0 and b"psql" in done.stderr
    text = (_PG / "kb-api-db.sh").read_text(encoding="utf-8")
    assert "\\getenv pw KB_API_DB_PASSWORD" in text  # never on a command line


def test_the_jobs_index_waits_for_its_table() -> None:
    sql = (_PG / "kb" / "02-migrate-kb-jobs-index.sql").read_text(encoding="utf-8")
    assert "to_regclass('kb_jobs') IS NOT NULL" in sql


def test_the_orm_creates_the_jobs_index_with_its_table() -> None:
    from pipeline.db_models import KbJob

    (index,) = [i for i in KbJob.__table__.indexes if i.name == "ix_kb_jobs_created_at_status"]
    assert [str(e) for e in index.expressions] == ["kb_jobs.created_at DESC", "kb_jobs.status"]


def test_the_caddy_site_is_kb_ui() -> None:
    site = (_ROOT / "platform" / "caddy" / "kb.caddy").read_text(encoding="utf-8")
    assert "{$KB_SITE:http://kb.localhost} {" in site
    assert "reverse_proxy kb-ui:3000" in site  # ui/Dockerfile's PORT
    # The UI is under /kb alone (paths.base): the root and /favicon.ico lead there.
    assert "\tredir / /kb/\n" in site and "\tredir /favicon.ico /kb/favicon.ico\n" in site
    dockerfile = (_ROOT / "ui" / "Dockerfile").read_text(encoding="utf-8")
    assert re.search(r"^\s*PORT=3000\s*\\?$", dockerfile, re.M)
    assert (_ROOT / "ui" / "static" / "favicon.ico").is_file()
    assert "delete code" in site and "delete state" in site
    # Site blocks only: an imported file cannot carry global options.
    assert not site.lstrip().startswith("{\n")


def test_the_caddy_access_log_follows_the_convention() -> None:
    # pacod-stack/docs/LOGGING.md, section 6.
    site = (_ROOT / "platform" / "caddy" / "kb.caddy").read_text(encoding="utf-8")
    assert "output stdout" in site
    assert "wrap {$KB_CADDY_LOG_FORMAT:console}" in site
    for param in ("token", "code", "state", "next", "flow", "id_token_hint", "login_hint", "key"):
        assert f"\t\t\t\t\tdelete {param}\n" in site, param
    for header in ("Referer", "X-Api-Key", "X-Goog-Api-Key"):
        assert f"request>headers>{header} delete" in site, header
    assert "resp_headers>Location delete" in site
