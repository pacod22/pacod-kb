# Migrations and upgrade notes

Fresh installations of 0.6.0 need nothing from this file. It records what an operator must do
when upgrading an existing installation, the newest first. All notes below concern installations
from before 0.6.0, those that call themselves 1.0.0 among them: that number is the older one.
Version history is in [CHANGELOG.md](CHANGELOG.md).

## Overview

Migrations are applied automatically at every start of the bundled stack: `pacod-db-init` runs `platform/postgres/kb-db.sh`, which applies the scripts in `platform/postgres/kb/` in lexicographic order (each is idempotent). For an external database, apply them manually by connecting to PostgreSQL and running the scripts in order.

For SQLAlchemy-backed tables (tables defined in `pipeline/db_models.py`), the pipeline always calls `Base.metadata.create_all()` on startup, so table creation is automatic. Migrations here focus on **index optimization** and **schema improvements** that require manual application to existing deployments.

---

## Upgrade notes: December 2026 — kb-pipeline no longer runs as root

Nothing to do with `make upgrade` or `make up`. `kb-pipeline` runs as uid 10001; its data and model
cache from before are root's, and the new one-shot `kb-volumes` gives them to it before it starts
([docs/runbook.md](docs/runbook.md), "Whose the data is"). The first start after the upgrade says how
many files that was: `docker logs kb-volumes`. A deployment that runs the image without this compose
file does it once by hand, with the pipeline stopped: `chown -R 10001:10001` on what it mounts at
`/data/kb` and `/model-cache`. Going back to an older image needs nothing: root can write it all.

## Upgrade notes: December 2026 — Read again

Nothing to do. kb-api's database migration clears the job of every failed document: until now
its worker forgot every job, with the copy of the file, so none of them can be read again from
the pipeline. Those documents say to add them again, and adding one again (a folder picked
again, without **Replace**) reads it in its place. From now on, a reading that a restart of the
pipeline cuts short keeps its job, and **Read again** reads it from the copy.

## Upgrade notes: December 2026 — spaces' collections named after them

Each space's Qdrant collection now has a name that says whose it is (`kbl_private_acme_jane_b5055b`
rather than `kbl_b5055b355c4f0393eb96`). Nothing is to be done by hand: once kb-api starts, its
worker names the collections of the spaces made before and asks the pipeline to move each one.
A move copies every point, compares the counts and only then deletes the old collection. It
waits until the pipeline has no job queued or running, and is tried again until it has happened
(kb-api's log: "its collection is named after its space now"). Take a backup or a Qdrant
snapshot first if a collection is large; a move that fails leaves the old collection as it was.

---

## Upgrade notes: December 2026 — the new kb-ui

kb-ui is now a SvelteKit app (`ui/`, Node) in place of the Python UI (`web/`): the same pages at
the same addresses under `/kb`, the same client at pacod-id. It keeps nothing of its own and asks
kb-api who is signed in on every page. Rebuild and restart it: `make upgrade`; in pacod-stack,
`make redeploy S=kb-ui`, then `make restart S=pacod-caddy`, which reads
`platform/caddy/kb.caddy` again (a redeploy leaves the edge as it is). Then:

- **Everyone signs in again.** A session is now a cookie sealed with `UI_SESSION_SECRET`
  (`kb_session`, `__Host-kb_session` over https), no longer a row in the UI's SQLite file. It
  lasts as long as pacod-id lets it refresh, up to 30 days, where it ended after 12 hours.
- **`UI_SESSION_SECRET`** must have 32 characters at least, or kb-ui does not start (`make setup`
  writes 64).
- **Gone from `.env`** (ignored if left): `UI_SESSION_HTTPS_ONLY` (the cookie follows
  `KB_UI_ORIGIN`'s scheme), `UI_SESSION_MAX_AGE_SECS`, `UI_DB_PATH` and `UI_FORWARDED_ALLOW_IPS`.
- **A proxy of your own** before kb-ui still forwards to `UI_PORT` (the container's port is 3000
  now) and must send `X-Forwarded-Proto`, which kb-ui believes from any sender: publish kb-ui
  only where your proxy alone reaches it (`UI_BIND`). To log people's addresses rather than the
  proxy's, set `ADDRESS_HEADER=x-forwarded-for` on kb-ui (pacod-stack does). The UI answers
  under `/kb` alone: `/` and `/favicon.ico` are the proxy's to send there (`kb.caddy` does). Without
  a proxy, open `http://localhost:8080/kb/`.
- **The volume `kb-ui-data`** (the old sessions) is no longer used. Once the new UI runs, remove
  it: `docker volume rm <project>_kb-ui-data`.
- **Former local accounts** (the table `ui_users` of very early installs, which the old Members
  page offered to invite) are not read any more: invite those people through Members.
- **Uploads** stay at 200 MiB a request; a Qdrant snapshot's restore may be up to 2 GiB.

---

## Upgrade notes: December 2026 — kb-api always runs

kb-api, the levels' service (organisations, workspaces, private spaces: [docs/levels.md](docs/levels.md)),
no longer waits for the profile `kb-levels`: it runs with kb-pipeline and kb-ui, and kb-ui's
replacement will rely on it for who is signed in. On an installation that ran without it:

1. `git pull`, then `make setup`: it fills in `PIPELINE_LEVELS_SECRET` (kb-api's key to the
   pipeline) if `.env` lacks it; `make check-env` now asks for it.
2. `make up`: kb-api starts, with its data in the volume `kb-api-data` (or PostgreSQL when
   `KB_API_DB_HOST` is set), and kb-ui finds it at `KB_API_URL`, `http://kb-api:8000` when blank.
   The UI then shows Spaces, Explore, Review and Search to those with a role in an organisation
   or workspace, and to pacod-id's administrators.

`kb-levels` in `COMPOSE_PROFILES` is accepted and ignored, so nothing needs removing.

## Upgrade notes: December 2026 — the reader as an agent

Rebuild and restart kb-pipeline, kb-api and kb-ui together (`make upgrade`, or the stack's
redeploy): the pipeline's `POST /extract` is gone, and kb-api reads with `POST /reading/turn`.
Then nothing is required; what happens at start:

- **kb-api** migrates its database: `extractions` gets `working`, `turns` and `cached_tokens`; the
  tables `reading_turns` (a reading's conversation, kept only while it is under way) and
  `reading_suggestions` (what waits for a person) are new. Readings waiting or under way begin
  again, as the agent. The columns `round`, `proposal`, `problems` and `routed` of `extractions`
  stay, unused: nothing is dropped. Reports of earlier readings still show as they were.
- **The pipeline** adopts the agent as the reader: a new published version ("Adopted: the reader
  as an agent, in place of the fixed reader"), and the draft becomes the agent's. A draft of the
  fixed reader that was never published is not kept: note its settings first if you want them
  again. The fixed reader's versions stay listed in the Agent editor, marked retired; they can no
  longer be published, deployed, rolled back to or loaded into the draft, and a reading that
  names one runs the published version.
- **AI Management's prompts** `extract_system`, `extract_review_system` and `extract_route_system`
  give way to `reader_agent_system` and `reader_second_opinion_system`. A text set for the old
  ones is not carried over; write it anew for the new ones if needed (Prompts, or the Agent
  editor).
- **`KB_EXTRACT_ROUNDS`** is gone: remove it from `.env` (it is ignored). A reading's budget is
  the reader's version's: 60 turns and 1.00 USD by default, set in the Agent editor.
- **The gateway** must offer tool calls for the reading's model (`LLM_EXTRACT_MODEL`, or the
  version's). Until it does, readings fail and say why.

---

## Upgrade notes: December 2026 — Advanced mode

Nothing is required. kb-api migrates its database at start: documents get `mode` (`basic` for
those there) and `path` (empty), the unique index on a space's documents takes the path in, and
the tables `extractions` and `entry_sources` are new. Rebuild the pipeline image (`make upgrade`)
for the new readers of files. Optional settings: `LLM_EXTRACT_MODEL` and
`LLM_EXTRACT_MAX_TOKENS` (the pipeline; blank: Claude Sonnet 5.5, 32000). The gateway must offer
that model to kb's key; until it does, Advanced mode's readings fail and say why.

---

## Upgrade notes: November 2026 — gateway templates, pacod-broker

Nothing is required. Two behaviours to know:

- AI Management now refuses to save a converter or security model the AI gateway does not list
  for kb's key (models and templates `@name`); a name already in use keeps working. Saving is
  unchecked while the gateway cannot be reached.
- The new Broker page (admins) is off until `BROKER_URL` is set ([docs/runbook.md](docs/runbook.md)
  2.5). The pipeline image gains pacod-broker's client and `cryptography`: rebuild it
  (`make upgrade`).

---

## Upgrade notes: October 2026 — pacod-admin-net

pacod-id's internal listener (8071) moved off `pacod-net` to `pacod-admin-net`, a second shared
network that is internal (no route out): pacod-id binds it to `pacod-id-internal`, an alias it has
there alone, and kb-ui joins it to call that address. Pull, then:

1. `make network` creates `pacod-admin-net` (`make up` runs it). With plain `docker compose`:
   `docker network create --internal pacod-admin-net`.
2. In `.env`, `PACOD_ID_INTERNAL_URL=http://pacod-id:8071` becomes
   `http://pacod-id-internal:8071`, or blank; `make check-env` refuses the old value.
3. Rebuild the bundled pacod-id's image (`make images FORCE=1`): older images refuse a host name
   as a listen address.

---

## Upgrade notes: October 2026 — the logging convention

kb-pipeline and kb-ui now log one JSON object per line (pacod-stack/docs/LOGGING.md; docs/runbook.md
3.4) instead of `INFO:name:message`. Nothing to do unless something reads those lines: set
`LOG_FORMAT=text` in `.env` for readable lines, or parse the JSON. `LOG_LEVEL` keeps working
(`INFO` = `info`; `CRITICAL` now means `info`, use `error`). The containers' logs now rotate
(5 × 10 MB) after `make up` recreates them.

---

## Upgrade notes: October 2026 — the shared network pacod-net

kb now follows the pacod network convention (pacod-stack/docs/NETWORK.md), so it can run on its
own or as part of the full stack. Pull, then:

1. **Network and names.** Every container joins the external network `pacod-net` only (`make
   network`, run by `make up` and `make setup`); `agent-net`, `kb-id` and `kb-ai` are gone. The
   services are renamed: `pipeline` → `kb-pipeline`, `ui` → `kb-ui`, `qdrant` (`kb-qdrant`) →
   `pacod-qdrant`, `postgres` (`kb-postgres`) → `pacod-postgres`, `id` (`kb-id`) → `pacod-id`,
   `mailpit` → `pacod-mailpit`, `gw` → `pacod-gw`, `kb-gw-mock` → `gw-mock`; `id-postgres` is
   gone. `make logs S=…` / `make shell S=…` take the new names. Anything outside kb that reached
   `kb-qdrant` or `kb-postgres` over `agent-net` must use `pacod-qdrant` / `pacod-postgres` on
   `pacod-net`.
2. **`.env`.** `make check-env` (run by `make up`) stops on the old hosts. Change them:
   `KB_DATABASE_HOST=pacod-postgres`, `QDRANT_URL=http://pacod-qdrant:6333`,
   `PACOD_GW_URL=http://pacod-gw:8080`, `PID_SMTP_HOST=pacod-mailpit` (or blank),
   `PACOD_ID_INTERNAL_URL=http://pacod-id-internal:8071` (or blank; see the note above). `COMPOSE_PROFILES` no longer needs
   `pipeline` and `ui` (kb itself always runs; the names are ignored). `PID_PG_SUPERUSER_PASSWORD`
   is no longer read.
3. **Compose files.** `docker-compose.yml` holds kb-pipeline and kb-ui only; kb's copies of the
   shared components are in `docker-compose.standalone.yml`. `make` loads both; a hand-run
   compose needs `-f docker-compose.yml -f docker-compose.standalone.yml`.
4. **Qdrant image.** `QDRANT_IMAGE_TAG` now defaults to `v1.19.2` instead of `latest`. If your
   `.env` says `latest`, pin it to the version your server already runs (`curl
   127.0.0.1:6333`): storage cannot be opened by an older server.
5. **PostgreSQL** keeps version 16 and its data (`KB_POSTGRES_DATA`, default `/data/postgres`):
   no migration. Its init scripts moved from `docker/postgres/init/` to `platform/postgres/kb/`
   and run at every start (`pacod-db-init`), no longer only on a fresh data directory.
6. **pacod-id's data moves.** The bundled pacod-id now keeps its database (`pacod_id`, role
   `pacod_id`) on `pacod-postgres` next to kb's, not in its own PostgreSQL 18 (volume
   `<project>_kb-id-pg-data`, project = the checkout's directory name, `pacod-kb` by default).
   `make check-env` stops while that volume exists, because pacod-id would otherwise start empty
   (no accounts, no roles). Move the data once, before `make up`:
   ```sh
   # 1. Dump from the old PostgreSQL 18 (plain SQL: the target is version 16).
   docker run -d --name kb-id-old -v pacod-kb_kb-id-pg-data:/var/lib/postgresql \
     -e POSTGRES_PASSWORD=unused postgres:18.6-alpine3.24
   until docker exec kb-id-old pg_isready -U postgres -d pacod_id; do sleep 1; done
   docker exec kb-id-old pg_dump -U postgres --no-owner --no-privileges -d pacod_id > pacod_id.sql
   docker rm -f kb-id-old
   # 2. Start pacod-postgres and pacod-db-init (creates the empty database pacod_id and its role).
   docker compose -f docker-compose.yml -f docker-compose.standalone.yml --profile db \
     up -d pacod-db-init
   # 3. Restore as pacod_id. A PostgreSQL 18 dump may set parameters 16 does not know
   #    (transaction_timeout): those lines fail harmlessly; nothing else may.
   docker exec -i pacod-postgres psql -U pacod_id -d pacod_id < pacod_id.sql
   # 4. Then: docker volume rm pacod-kb_kb-id-pg-data; make up
   ```
   Keep `PID_KEK` and `PID_TOKEN_PEPPER` in `.env` unchanged: they unseal the restored data.
   Without the bundled pacod-id (no `id` profile) there is nothing to move.
7. **macOS.** The `/data/...` bind mounts are now variables (`KB_DATA`, falling back to
   `KB_ROOT`, `KB_MODEL_CACHE`, `KB_QDRANT_DATA`, `KB_POSTGRES_DATA`), with the same defaults. A
   value without a slash is a named volume; `make setup` writes those on macOS for a new `.env`.

New, optional: `EMBEDDINGS_URL` (the shared embeddings service instead of the in-process model;
the same BGE-M3 vectors, no re-embedding), `RERANKER_URL` (its `/rerank` instead of a local
cross-encoder), `KB_QDRANT_COLLECTION_PREFIX` (default `kb_`: the UI's Qdrant pages show only
those collections and kb projects' own). New collections created from the Qdrant pages must carry
the prefix.

---

## Upgrade notes: October 2026 — retrieval v2 (precision and performance)

No re-embedding and no schema change. What changes:

- **Long documents are no longer quarantined as spam.** The spam heuristic measured vocabulary
  diversity over the whole document. That ratio falls with length, so long documents, such as a
  full regulation or a constitution, landed in `review` and were never indexed. Diversity is now
  measured over 100-word segments, and repeated lines count only as a share of the document.
  Documents quarantined before stay in `review`, and ingesting the same file again returns that
  record (deduplicated by content hash). To release them:
  1. Find them: `kb status` lists the review queue, and the Documents list marks them with a
     yellow `review` badge. A document's events show `security_flagged: quarantined for review:
     …`. Only the ones whose findings are all `spam.*` (`spam.low_diversity`,
     `spam.repeated_lines`) were affected.
  2. Delete each one (Documents → Delete, which goes through kb-api: the pipeline's
     `DELETE /documents/{doc_id}` is kb-api's alone now), then ingest the same file or URL again. The scan now passes it, and it is indexed.
- **`/query` validates its input.** `query` must be 1–4000 characters, `top_k` 1–50, and `as_of`
  a real `YYYY-MM-DD` date. Anything else is a 422; before, it was accepted.
- **`as_of` searches find older versions reliably.** The date is applied inside the vector and
  keyword searches, not after fusion. Before, superseded chunks could fill the candidate list
  and push valid ones out.
- **Selecting a project's collection selects the project.** `POST /settings
  {"active_collection": …}` (the dashboard's collection selector) now switches to the project
  that owns the collection, so searches and ingests pair its vectors with its keyword rows. A
  collection that belongs to no project can still be selected, for vector-only search, but
  ingest, upload, re-index, watch and dropzone scans then answer 409 until a project is selected.
  The automatic dropzone watcher waits. Before, new documents got one project's keyword rows and
  another collection's vectors. `kb query` takes `--project` (default: the default project).
- **`/query` reports how results were ranked.** Each result gains `rrf_score` and `rerank_score`,
  and the response gains `reranked` and `score_kind` (`"rerank"` or `"rrf"`).
  - `score` stays the value results are ordered by. With the reranker on, it is a 0–1 relevance
    probability; otherwise it is the RRF score as before.
  - Consumers that threshold or display `score` should check `score_kind`.
  - New optional request fields: `rerank` (bool) and `min_score` (0–1).
  - `docs/metadata-contract.md` describes all of it.
- **Optional reranker.** It is off by default (`RERANKER_ENABLED=false`), and its cost depends on
  the CPU, so measure before switching it on (`docs/runbook.md` 2.4). It can also be switched at
  runtime (`POST /settings {"reranker_enabled": true}`, loaded in the background). A request's
  `rerank` field applies only while the model is loaded; a request never loads it.
  `/health` and `GET /settings` report its state.
- **Search stays responsive during ingest.** Every model call passes one priority gate, so a query
  waits for at most one short embedding batch. Before, it waited for a whole batch of 32 chunks:
  around 25 s on CPU while a PDF was being parsed.
  - Ingest embedding is about 2× faster: length-sorted micro-batches of at most
    `EMBED_BATCH_TOKENS` (1024) padded tokens.
  - Query embeddings are cached (`QUERY_EMBED_CACHE_SIZE`).
  - `TORCH_NUM_THREADS=0` derives the thread count from the container's CPU quota on Linux, and
    docling uses the same count.
- **Jobs queue instead of failing.** A job submitted while another runs used to fail at once with
  "another job is already running". Jobs now run one after another on a dedicated worker,
  showing `pending` until they start, and wait up to `JOB_LOCK_TIMEOUT_SECS` (3600) for a
  dropzone scan. Rebuilds and project switches still answer 409 while anything is queued.
- **Unchanged chunks keep their vectors.** When a document is superseded or an index rebuilt,
  chunks whose exact embedded text already has a vector from the same model reuse it
  (`EMBED_REUSE`). New vectors carry an `embedding_model` payload tag, and server-mode
  collections get a `content_hash` payload index; neither needs a re-embed.
  - Vectors stored before this release have no tag. Set `EMBED_REUSE_UNTAGGED=true` to reuse
    them, but only if `EMBEDDING_MODEL` never changed.
  - A rebuild keeps up to `REBUILD_REUSE_MAX_POINTS` (100,000) vectors in memory. `kb rebuild
    --no-reuse` embeds everything.
- **OCR (`OCR_ENABLED=true`) works.** Before, every page counted as image-only, the configured
  EasyOCR was not installed, and each PDF was converted three times with freshly loaded models.
  - Pages are now classified from docling's page provenance. Converters are built once.
  - A PDF without image-only pages is converted once.
  - OCR uses docling's default engine (rapidocr), and also tesseract when its CLI is installed.
    Pages are compared one by one. A page read by one engine only gets
    `OCR_SINGLE_ENGINE_CONFIDENCE` (0.8, as before), so with the default threshold (0.95) such
    documents still go to review. Install tesseract, or lower the threshold, to change that.
  - `DOCLING_TABLE_MODE=fast` trades table accuracy for speed (default `accurate`).
- **No CUDA in the pipeline image.** On Linux, torch and torchvision come from PyTorch's CPU-only
  index, so the CUDA packages (`nvidia-*`, `cuda-*`, `triton`) leave the install. torch is a
  152 MB download, and the built image is 3.5 GB. `torch` and `torchvision` are now declared
  dependencies so the source applies. GPU deployments need their own build.
- **New settings** (all with defaults; see `.env.example`):
  - Inference: `TORCH_NUM_THREADS`, `EMBED_BATCH_TOKENS`, `QUERY_EMBED_CACHE_SIZE`,
    `INFERENCE_DEVICE`.
  - Keyword search: `KEYWORD_QUERY_MODE` (stays `legacy`; see `docs/retrieval-eval.md`),
    `RRF_KEYWORD_WEIGHT`, `KEYWORD_PG_TIMEOUT_MS`.
  - Reranker: `RERANKER_*`, `RERANK_*`, `RETRIEVAL_CANDIDATE_K`, `HF_HUB_OFFLINE`.
  - Ingest: `JOB_LOCK_TIMEOUT_SECS`, `EMBED_REUSE*`, `REBUILD_REUSE_MAX_POINTS`.
  - PDF and OCR: `OCR_SINGLE_ENGINE_CONFIDENCE`, `DOCLING_TABLE_MODE`.

---

## Upgrade notes: October 2026 — pacod-id sign-in, pacod-gw for AI

**Steps, in order** (no manual SQL; the new columns and tables are created on start):

1. Pull the new version; have checkouts of `pacod-id` and `pacod-gw` next to this one (or set
   `PACOD_ID_SRC` / `PACOD_GW_SRC`).
2. In `.env`: add `id` and `mailpit` to `COMPOSE_PROFILES` (an explicit list is used as written — the
   new profiles are not inferred then), and `dev-gateway` for a gateway on this machine with mock
   providers; or point `PACOD_GW_URL` / `PACOD_GW_API_KEY` at a real gateway (docs/runbook.md, 2.1).
   Set `ID_ADMIN_EMAIL` to the address of your current admin.
3. `make setup` — it adds pacod-id's secrets and the gateway key without touching existing values.
4. `make up` — it builds pacod-id's and the gateway's images the first time.
5. Sign in with `ID_ADMIN_EMAIL` / `ID_ADMIN_PASSWORD`. In **Administration → Members**, "Former local
   accounts" lists the people who signed in before: invite them (same address, old role pre-filled).
6. Move the provider keys you had in kb's AI Management into the gateway.

What changes:

- **The pipeline API refuses requests without `PIPELINE_API_SECRET`.** It used to accept unauthenticated
  requests when the secret was empty; now every route except `/health` answers 503. `make setup` generates
  the secret.
- **Filesystem mode keeps settings, prompts and usage.** They live in `KB_ROOT/index/ledger.db`, created on
  first start. Edits made in filesystem mode before this release were never saved.
- **The dashboard's converter and security switches apply to the dropzone and `/watch` too.** Before, those
  paths followed the env config and kept calling the LLM with the converter switched off.
- **Sign-in moves to pacod-id; local accounts and kb's Google sign-in are gone.** Before upgrading,
  set `ID_ADMIN_EMAIL` to your current admin address, then `make setup` (pacod-id's secrets),
  `make images`, `make up`, and sign in at pacod-id with `ID_ADMIN_EMAIL` / `ID_ADMIN_PASSWORD`. Other
  people regain access when an admin invites them from the members page (same address). Google sign-in
  is configured in pacod-id now. `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `UI_SECRET`, `UI_USERNAME`,
  `GOOGLE_OAUTH_*` and `OAUTH_REDIRECT_BASE_URL` are no longer read; the `ui_users` table stays in the UI's
  SQLite file, unused. `/kb/logout` is a POST, `/kb/account` is pacod-id's account page, and the UI's
  health check is `/kb/healthz`.
- **Every LLM call goes through the AI gateway (pacod-gw).** Set `PACOD_GW_URL` and `PACOD_GW_API_KEY`
  for the pipeline; without them AI is off and documents keep their deterministic parse. Provider keys
  belong to the gateway now (`PGW_PROVIDER_*_KEY`): keys stored in kb's AI Management (`provider_secrets`)
  are not migrated — put them into the gateway. `ANTHROPIC_API_KEY`, `LLM_CONVERTER_API_KEY`,
  `LLM_CONVERTER_BASE_URL`, `SECRETS_KEY`, `TABLE_RECONSTRUCTION_MODEL` and `VLM_TABLE_RECONSTRUCTION_ENABLED`
  are ignored (one warning at start). A bare `LLM_CONVERTER_MODEL` (`claude-opus-5-5`) is qualified as
  `anthropic/claude-opus-5-5` (or from `LLM_CONVERTER_PROVIDER`).
- **Costs come from the gateway.** kb's model-price tables and price refresh are gone; each usage row keeps
  the gateway's price, currency and request id (`cost_source` `gateway` or `unpriced`; older rows are kb's
  estimates). The columns are added on start.
- **Orphaned tables, left untouched:** `provider_secrets`, `model_prices`, `provider_price_sources`, and the
  `llm.*`/`prices.*` keys in `app_settings` other than `llm.primary_max_tokens`, `llm.primary_temperature`
  and `llm.primary_temperature_enabled` (still read). To drop them by hand:
  `DROP TABLE provider_secrets, model_prices, provider_price_sources;`
- **AI Management is admin-only**, reads included, and so is the dashboard's AI converter switch.
- **The UI is published on 127.0.0.1 by default** (`UI_BIND`); set `UI_BIND=0.0.0.0` for a LAN install
  or put a proxy in front. Containers no longer receive the whole `.env`: each gets an explicit list, so
  a variable kb does not read is not passed any more.
- **`make setup` completes an existing `.env`**: it generates only the blank or missing secrets the
  configured profiles need (pacod-id's and the development gateway's included) and never replaces one
  that existing data depends on. Run it after pulling. `make up` builds pacod-id's and the development
  gateway's images from `../pacod-id` and `../pacod-gw` when they are missing.
- **Usage "week" buckets are ISO weeks** (`2026-W42`), grouped the same way on SQLite and PostgreSQL. The usage
  summary used SQLite-only SQL and failed on PostgreSQL.

---

## Migration: kb_jobs(created_at, status) index

**File:** `platform/postgres/kb/02-migrate-kb-jobs-index.sql`  
**Applied:** June 2026  
**Impact:** Performance improvement for Jobs page with large job history  
**Mandatory:** No (optional optimization)

### What changed

Added a composite index on `kb_jobs(created_at DESC, status)` to optimize the query used by the Jobs page:

```sql
CREATE INDEX IF NOT EXISTS ix_kb_jobs_created_at_status
    ON kb_jobs (created_at DESC, status);
```

### Why

The Jobs page (`GET /jobs` API, web UI Jobs tab) queries the `kb_jobs` table to display recent job history:

```python
select(KbJob).order_by(desc(KbJob.created_at)).limit(50)
```

With only individual indexes on `created_at` and `status`, the database must:
1. Traverse the single-column `created_at` index
2. Potentially perform additional lookups if status filtering is added later

A composite index allows the database to satisfy both the `ORDER BY` and any status-based filtering in a single index scan, reducing I/O and query latency especially as job history accumulates.

### How to apply

**For fresh deployments:** No action needed. The pipeline creates the index with `kb_jobs` (`pipeline/db_models.py`), and `pacod-db-init` applies the script at every start (it does nothing until the table exists).

**For existing databases:**

```bash
# Connect to your PostgreSQL instance
psql -h db.example.com -U kb_user -d kb

# Run the migration
\i /path/to/platform/postgres/kb/02-migrate-kb-jobs-index.sql

# Or apply it directly:
CREATE INDEX IF NOT EXISTS ix_kb_jobs_created_at_status
    ON kb_jobs (created_at DESC, status);
```

The `IF NOT EXISTS` clause makes this safe to re-apply; it will be a no-op on subsequent runs.

### Performance impact

- **Create time:** ~50 ms on a typical 1M-row jobs table (minimal).
- **Storage:** ~10–20 MB per 1M job rows (negligible for most deployments).
- **Query time:** Jobs page query reduced from ~500 ms → ~5–10 ms at 1M+ rows.

---

## Notes for operators

- All migrations use `IF NOT EXISTS` to remain idempotent and safe to re-apply.
- The bundled stack applies all `.sql` scripts in `platform/postgres/kb/` in lexicographic order at every start (`pacod-db-init`, `platform/postgres/kb-db.sh`), as the role `kb`.
- Existing databases must apply migrations manually or by connecting and running the scripts.
- For production systems, test migrations in a staging environment first.
- Monitor index bloat over time with:
  ```sql
  SELECT schemaname, tablename, indexname, idx_scan
    FROM pg_stat_user_indexes
   WHERE tablename LIKE 'kb_%'
   ORDER BY idx_scan DESC;
  ```

---

## Future migrations

As the schema evolves, new migration files will be added here with clear documentation of the change, rationale, and application steps.

