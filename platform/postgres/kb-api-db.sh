#!/bin/sh
# kb-api's role and database on the shared PostgreSQL (pacod-postgres), for the levels
# (docs/levels.md): a role "kb_api" that is not a superuser and owns the database "kb_api", apart
# from the pipeline's "kb", which opens untrusted files. kb-api makes its tables itself at start.
#
# pacod-db-init runs this at every start, as a superuser through libpq's PG* variables. Safe to
# run again, as kb-db.sh is. Without KB_API_DB_PASSWORD it does nothing: an installation without
# levels, or whose kb-api keeps its data in a file.

set -eu

[ -n "${KB_API_DB_PASSWORD:-}" ] || exit 0
: "${PGHOST:?the PostgreSQL host, with PGUSER and PGPASSWORD of a superuser}"

psql -v ON_ERROR_STOP=1 -q -d postgres <<'SQL'
\getenv pw KB_API_DB_PASSWORD
SELECT format('CREATE ROLE kb_api LOGIN PASSWORD %L', :'pw')
 WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'kb_api') \gexec
SELECT format('ALTER ROLE kb_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD %L', :'pw') \gexec
SELECT 'CREATE DATABASE kb_api OWNER kb_api'
 WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'kb_api') \gexec
REVOKE ALL ON DATABASE kb_api FROM PUBLIC;
GRANT CONNECT, CREATE, TEMPORARY ON DATABASE kb_api TO kb_api;
SQL

echo "kb-api-db: the role and the database kb_api are in place"
