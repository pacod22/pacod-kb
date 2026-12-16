# pacod-kb architecture

pacod-kb is a document knowledge base: it ingests files and web pages, converts them to
canonical Markdown, indexes them for hybrid search, and keeps every version. It is a product
of the pacod family: people sign in through **pacod-id**, and every LLM call goes through
**pacod-gw**. Deep implementation notes, module by module, are in [CLAUDE.md](../CLAUDE.md).

## Containers and the network

```
Browser ─── sign-in pages, authorize, logout ───▶ pacod-id public listener (KB_ID_ISSUER)
   │ kb_session cookie: a server-side session's random secret, nothing else
   ▼
kb-ui :8080  (web/)                       ── token, JWKS, feed, admin API ──▶ pacod-id :8071
   │ X-API-Key + X-KB-Actor
   ▼
kb-pipeline :8000  (pipeline/)  ── Bearer pgw_kb_… ──▶ pacod-gw /v1/chat/completions ──▶ providers
   │
   ├── Qdrant (embedded, or pacod-qdrant :6333)    vectors
   ├── BGE-M3 in process, or pacod-embeddings      embeddings (EMBEDDINGS_URL)
   ├── SQLite FTS5 or PostgreSQL                   keyword index
   └── filesystem archive or PostgreSQL            documents, the ledger (pacod-postgres, db kb)
```

Every container joins one external Docker network, `pacod-net`, under a name that is unique
across the pacod repositories (pacod-stack/docs/NETWORK.md): kb's own services are `kb-pipeline`,
`kb-ui` and `kb-api` ([levels.md](levels.md))
(`docker-compose.yml`, the app file); the components other products share are
`pacod-qdrant`, `pacod-postgres` (+ the one-shot `pacod-db-init`), `pacod-id`, `pacod-gw`
(gw-lite here) with `gw-mock`, and `pacod-mailpit`. kb's own stack runs its copies of those
(`docker-compose.standalone.yml`); the full stack (pacod-stack) runs one of each for every product
and loads only kb's app file. In the full stack kb also shares Qdrant (its collections are
`kb_*`; the UI's Qdrant pages show nothing else) and, with `EMBEDDINGS_URL`, pacod-ap's
embeddings service.

pacod-id's internal listener is the exception: it is bound to `pacod-id-internal`, pacod-id's
alias on `pacod-admin-net`, an internal network that only kb-ui and kb-api join here. The pipeline does not
reach it. Otherwise the flat network gives up the separation kb had before (the pipeline shared no
network with pacod-id). The pipeline still receives none of pacod-id's secrets, and neither the UI nor
kb-api receives the gateway key: each container gets an explicit environment (`tests/test_compose_env.py`
checks this).

The pipeline runs one worker (embedded Qdrant holds a file lock; the job store is in memory). The
UI and kb-api run one worker each too (session refresh locks, the pacod-id feed follower, kb-api's
background work).

## Ingest, index, search

```
source (file / URL)
  → acquisition.ingest_document   SHA-256 dedup · parse · language check · content-security scan
                                  · optional LLM conversion (gateway) · noise filter · heading
                                  promotion · write document.md + manifest + source snapshot
  → indexer.index_document        heading-aware chunks · BGE-M3 embeddings · Qdrant + keyword index
  → retrieval.search              RRF fusion (k=60) of vector and BM25 ranks · valid_until filter
```

Projects are fully isolated collections (their own Qdrant collection and keyword rows). The
metadata a consumer sees is described in [metadata-contract.md](metadata-contract.md).

## Sign-in (pacod-id)

The UI is a confidential OIDC client (`pacod-kb-ui`) and a service (`pacod-kb-service`, product
`kb`), both with audience `pacod-kb` (token exchange requires the same audience).

1. `/kb/login` stores a `state` and a PKCE verifier in the signed cookie and redirects to
   `{issuer}/oidc/authorize` with the redirect URI built from `KB_UI_ORIGIN`.
2. pacod-id signs the person in (its hosted pages, in the `kb` brand) and returns to
   `/kb/auth/callback` with `code`, `state` and `iss`.
3. The UI checks `iss` and `state`, exchanges the code at the **internal** token endpoint, and
   verifies the access token (signature from the internal JWKS, issuer, audience, a session id).
   Discovery is never used: inside compose the issuer's host is not reachable, and pacod-id
   serves browser endpoints only on the issuer's own host.
4. The tokens go into a server-side session (`ui_sessions` in the UI's SQLite file, Fernet under
   an HKDF of `UI_SESSION_SECRET` and the cookie secret). The cookie carries only that secret.

**Roles.** Access tokens carry no roles. kb-api and the UI push kb's manifest (`authz/kb.yaml`:
viewer, editor, admin, at the platform, none implicit) to pacod-id at every start and follow
pacod-id's authorization feed; a person's role is what the manifest allows them at the platform.
kb-api's `GET /v1/session` says it, with the person's platform permissions and whether some
organisation or workspace is open to them.
Without a kb role they see a "no access" page. If the feed copy is older than 60 seconds, pages
answer 503: who may do what is not known.

**Per request**: the session row → a fresh feed → the pacod-id session and account still live
→ refresh when the access token has under 30 s left → the role. pacod-id rotates refresh tokens
(a replaced token presented more than 30 s later signs the person out everywhere), so a refresh
takes a per-session lock, re-reads the row, persists the new pair by compare-and-swap before
using it, and retries a lost answer at once (inside the grace) only.

**Revocation** reaches the UI through the feed: `session.revoked`, `principal.disabled` and
`principal.deleted` delete the matching session rows (the feed copy remembers ended sessions
only 15 minutes). **Sign-out** ends the pacod-id session (`revoke_session`, server to server),
then sends the browser through `/oidc/logout`, which then only clears pacod-id's cookie.

**Members** (`/kb/users`, admins; an organisation's or workspace's, its curators): the person's
access token is exchanged for a 60-second admin-API token, which calls pacod-id's `/admin/v1`
through the kb product, so only kb's roles are listed and changed, with pacod-id checking the
person's right to grant each one. Invitations create accounts even though the realm is closed to
sign-up. kb-api does this for the person at `/v1/members` and `/v1/spaces/{id}/members`
(`kb_api/members.py`); kb-ui still does it on its own pages too, until the new UI replaces it.

## AI (pacod-gw)

`pipeline/gateway.py` is the only way kb calls a model: OpenAI-shaped
`POST {PACOD_GW_URL}/v1/chat/completions` with the `pgw_kb_…` key. The gateway holds the
provider keys, routes by model name (`provider/model`, or a template `@name`), translates a PDF
`file` part for models that read documents, fails over between models, and prices each call.

- **Which gateway**: the deployment's `PACOD_GW_*`, or another an admin sets in AI Management
  (`pipeline/gateway_config.py`: ledger rows `gateway.*`; the key Fernet-encrypted under
  `PIPELINE_API_SECRET` and, like the agent id, bound to the address it was given for).
  `get_gateway(config)` resolves the connection in force on every call, so every feature
  follows a change at its next call.

- **Models and templates**: `GET /v1/models` lists the models kb's key may call, then the
  workspace's templates (`@name`, each naming the model it uses). AI Management offers them in
  that order, labels a template with its model, and refuses a name the gateway does not list. A
  call on a template sends `@name`; the gateway applies the template's settings and failover.

- **Conversion** streams (`stream_options.include_usage`: the last chunk carries the cost), with
  the read timeout as idle timeout and a total deadline; a PDF over 20 MiB, or for a model that
  takes no documents, goes as extracted text. A cut-off, refused or empty answer keeps the
  deterministic parse.
- **Content security**: an optional second opinion (JSON-schema answer, 15 s, fails open).
- **Attribution**: `x-gw-task` (the feature), `x-gw-trace` (the job), `x-gw-end-user` (the
  project), `x-gw-user-id` (the person) — opaque ids only.
- **Agent**: `x-gw-agent-id` (`PACOD_GW_AGENT_ID`) on every call, the model list included, when
  set. Blank by default; set, it must be the agent the key is bound to at the gateway, which
  refuses a call naming another (403).
- **Retries**: once, only for a 429 after its `Retry-After`; never for 402 or 504.
- **Accounting**: kb records each call's tokens with the gateway's cost, currency and request id
  (`usage_events`, `ai_interactions`), in both storage backends (the ledger).
- **The log** (`pipeline/tracing.py`): a run (`trace_runs`) is one piece of work, such as an
  ingest job, a reading for entries (its id is the reading's, across its turns), a search or an
  AI agent's tool call; its steps (`trace_steps`: `llm`, `rag`, `tool`, `check`, `decision`) say
  what each was given and answered. An `llm` step points to its `ai_interactions` row, which
  keeps the texts. `run_scope` sets the run in a ContextVar, opened inside each job's thread;
  `record_step` writes the run with its first step, best effort; a step whose status is in
  `FAILING` (`error`, `failed`) fails its run, and a check's `problems` does not. kb-api joins
  its runs with the headers `X-KB-Run`/`X-KB-Run-Kind` and posts its own steps
  (`POST /traces/steps`). Each step's `trace_refs` name the documents and projects it holds
  something of: the erasures blank those steps and their calls' texts. A sweep every six hours
  deletes runs older than `KB_TRACE_RETENTION_DAYS` (90, or the admin's `trace.retention_days`)
  and blanks levels' call texts of that age. kb-ui's Activity reads it, through kb-api's
  `/v1/activity` where there are levels.
- **Not configured** (URL or key blank): AI is off, nothing else breaks.

## Broker (pacod-broker)

Optional and read only. The pipeline reads pacod-broker, the platform's catalogue, with
pacod-broker's own Python client (vendored): `GET /v1/resources/{id}` for the gateway models
that name a broker resource (`broker_resource_id` in the gateway's model list; a template is
followed to its model), and `POST /v1/discover` for the catalogue of models and embeddings and
for search. The Broker page (admins) shows reputation, price and live status, and marks each
catalogue entry usable (under the name kb would call) or not in the gateway. What is published
for AI agents is announced by kb-api, with an account of its own ([agents.md](agents.md)).

- **Connection**: the deployment's `BROKER_URL`, `BROKER_TOKEN` (a `pidt_…` with
  `broker.consumer`; blank = open mode) and `BROKER_TIMEOUT_SECONDS`, which an admin may
  override on the page (ledger rows, both backends). A token goes only to the address it was
  given for; one saved on the page is Fernet-encrypted under a key derived from
  `PIPELINE_API_SECRET`.
- **Failure**: a broker that is down or slow costs the page its facts after one call, never the
  page; listings are other providers' words and are shown as text, addresses never as links.

## Who acted

The UI adds `X-KB-Actor` (the person's `usr_` id) to every pipeline call. The pipeline trusts it
only with the API key, captures it into each job's parameters when the job is queued, records it
on settings changes and usage rows, and passes it to the gateway. When pacod-id deletes an
account, the UI ends its sessions, asks the pipeline to replace the id by `deleted-user`
everywhere (`POST /people/{sub}/erase`), and only then confirms the deletion to pacod-id, which
keeps announcing it until confirmed.
