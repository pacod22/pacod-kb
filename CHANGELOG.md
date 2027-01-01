# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.6.0] — 2027-01-01

Part of pacod 0.6, the first release of all pacod projects under one number
([release notes](https://github.com/pacod22/pacod-stack/blob/v0.6.0/docs/releases/0.6.0.md)).
**The number goes down:** what is called 1.0.0 below is older. It was the state at the first
publication of this repository and never had a tag or a release; its images are no longer on Docker
Hub. An installation of it updates to 0.6.0 as to any newer version ([MIGRATIONS.md](MIGRATIONS.md)).

### Added

- Several documents erased at once. A space's **Documents** tab has a box on each document the
  person may erase, **Choose all**, **Choose the failed ones**, **Choose the held ones** and
  **Erase the chosen** (asked first, with how many); on **Documents**, a space's rows the person
  may erase have boxes too, and **Delete** erases them through kb-api with the shared project's.
  kb-api's new `POST /v1/spaces/{id}/documents/erase` (`{documents: [id…]}`, 1 to 500) erases
  each as `DELETE /v1/documents/{id}` would and answers `{erased, refused}`; a space's document
  rows (and `GET /v1/documents`) carry `may_erase`. Both pages then name those being erased (the
  first three, then how many more), and say why any other was not.

- **Read again** for documents that failed. A failed document is read again in its place when it
  is added again without **Replace** (a folder picked again re-reads its failed files alone;
  Ingest says the names already there in one line). When a restart of the pipeline cut a reading
  short, kb-api keeps the job with its copy of the file: **Read again** on the document's page,
  and **Read the failed ones again** on a space's Documents tab, read it from that copy (kb-api
  `POST /v1/documents/{id}/again`, `POST /v1/spaces/{id}/documents/again`). The pipeline's
  `POST /jobs/{id}/restart` restarts a document's reading (`ingest_file`, `ingest_url`) while
  other jobs are queued, behind them; any other job still waits until none runs. A document whose
  job is kept says to read it again; documents that failed before this change kept no copy, and
  say to add them again.

- kb-ui's Qdrant page lists the spaces' collections for kb's administrators, each with its
  space ("Private: Jane (Acme)", "Sales (Acme)"), and their pages read through kb-api: browse, a
  point, search and export, read only (no Manage tab, no deletes). kb-api's new
  `GET /v1/collections`, `GET /v1/collections/{collection}` (`…/points`, `…/points/{id}`,
  `…/export`) and `POST /v1/collections/{collection}/search` are for kb's administrators
  (`kb.settings.manage`); a look into a private space's is audited (`vectors.read`). The
  pipeline's Qdrant read routes take a level's collection from kb-api's key alone; every write
  route still refuses one, whatever the key.

- Each space's Qdrant collection is named after the space: `kbl_org_<organisation>_<id>`,
  `kbl_ws_<organisation>_<workspace>_<id>`, `kbl_private_<organisation>_<person>_<id>`, the id
  being the first six characters of its project's (kb_api/spaces.py `collection_name`). The
  name is given when the space is made and stays when the space is renamed. The project keeps
  its slug `kbl_<id>`. The collections of the spaces made before are moved to their names by
  kb-api once after it starts: the pipeline's new `POST /projects/{slug}/collection` (kb-api's
  key, a level's project) copies every point into the new collection, compares the counts,
  points the project at it and deletes the old one. It answers 409 while any job is queued or
  running, and while it runs nothing is written to that project (409); a job queued before
  writes to the new collection.

- The reader's step "Searching documents by meaning" (`search_passages`), off unless a version
  switches it on in Agents → Reader: the vector store's passages nearest in meaning to a text, of
  the other documents and the entries in the spaces the reader looks in, never the document it
  reads, of an entry's files only those of a field shown to agents, of a private space's
  documents only those read in Advanced mode. A draft saved before shows it off; published
  versions keep what they had.

- The MCP tool `search_passages`: the passages of the vector store nearest in meaning to a text,
  each with its similarity and the entry or document it is of, within what the agent may read.
  pacod-gw holds a new tool back until an administrator approves it at the gateway.
  The pipeline's `POST /query` takes `keyword: false` for it: the vector store alone, no keyword
  search and no reranking, `score_kind` `vector`.

- kb-api: every space offers the reading options (document type, conversion, language check,
  JSON conversion, skipping the security scan for kb's editors), in Basic and Advanced mode
  alike, and `vectors` (false: the document is indexed for keyword search alone, nothing of it
  in the vector store; documents show `vectors`). Web pages can be read in Advanced mode
  (`mode` on `POST /v1/spaces/{id}/pages`). In Advanced mode a document is converted by AI:
  `llm_convert=false` is refused (`ai_needed`). A private space's document goes to an AI provider
  when its owner chooses AI conversion, as in Advanced mode; with Auto it still goes to none.
  The space policy's `reading_options` switch is gone (`PATCH …/policy` refuses it; the column
  stays, unused).

- `vectors=false` on `/ingest/file`, `/ingest/url` and `/ingest/urls`: the document is indexed
  for keyword search alone, with no vectors in the vector store (nothing is embedded). Its front
  matter and manifest say `vectors: false`, which a reindex and a rebuild follow; ingesting it
  again with the switch changed indexes it again, even when its content is the same.

- kb-api `GET /v1/documents`, for kb's administrators: every space's documents, newest first,
  each with where it is (`where`: kind, name, organisation, a private space's owner) and whether
  they may open it (`may_read`); of a space they may not read, no path, error or reading.

- **Activity** (kb-ui, admins): a log of every AI call, search and AI agent's tool call, as runs
  (an ingest, a reading for entries across its turns, a search, a tool call) and their steps,
  with what each was sent and answered, its model, tokens, cost and time. Kept
  `KB_TRACE_RETENTION_DAYS` (90) days, changeable on the page. Erasing a document, an entry, a
  space or a project blanks what any run kept of it. Pipeline API: `GET /traces`,
  `/traces/{run}`, `/traces/{run}/steps/{id}`, `GET`/`PUT /traces/settings`, and for kb-api
  `POST /traces/steps`, `POST /traces/erase`; kb-api: `GET /v1/activity…`, for kb's admins.
  AI Management's calls link to their run. Readings for entries now write usage rows, so their
  cost shows in Usage & costs. A run is "error" only when one of its steps failed (`error`,
  `failed`); a check that found something to fix (`problems`) or a tool that refused does not
  fail it, so a reading whose checks found something to fix, and was saved, is "ok".
- Another AI gateway can be set in AI Management: its address, key, agent id and idle timeout,
  each the deployment's (`PACOD_GW_*`) until set, with Reset. Every call follows the change at
  once. A key or agent id goes only to the address it was given for; a saved key is encrypted
  under `PIPELINE_API_SECRET` and never shown. The panel names models in use that the gateway
  does not offer. Pipeline API: `GET`/`PUT`/`DELETE /ai/gateway/config`; `GET /ai/gateway` adds
  `models_missing` and reads the gateway's list once.
- Every document call can name its project instead of using the active one: `project` on
  `/ingest/url`, `/ingest/urls`, `/ingest/file`, `/rebuild`, `GET /documents`, and on a single
  document, where it answers 404 for another project's.
- `external_id`, a caller's own name for a document, unique in its project: ingesting it again
  replaces the document instead of adding one. The response then names the `doc_id` at once.
- `POST /ingest/text`: store a short text as a document, without the language check, the noise
  filter or any LLM call.
- `POST /query` takes `targets`: several projects searched as one index with one ranking, each
  whole or limited to listed documents. Results name their `project`.
- `POST /documents/{id}/copy`: copy a document into another project.
- `POST /documents/{id}/erase` and `POST /projects/{slug}/erase`: remove a document or a project
  with everything kept about it (saved uploads, job records, the text of logged LLM calls).
  They wait behind running jobs instead of being refused.
- `public_only` on URL ingests: never fetch from an internal address, whatever
  `WEB_FETCH_ALLOW_PRIVATE` says.
- Levels (docs/levels.md): what an organisation, a workspace or one person keeps, next to today's
  shared projects. A new service, **kb-api**, keeps them: it runs only with the compose profile
  `kb-levels`, and without it nothing changes. The UI gets **Spaces** and a search across them,
  for people with a role in an organisation or workspace; someone with such a role alone sees
  nothing else. The authorization manifest has their roles (`org_member`,
  `org_curator`, `ws_viewer`, `ws_editor`, `ws_curator`, `agent`); nobody gets one by this
  change, and the existing roles reach no level. The pipeline takes a second key,
  `PIPELINE_LEVELS_SECRET`, which alone reaches the projects that hold levels (`kbl_…`); to the
  ordinary key they do not exist. Blank by default, which turns levels off.
- Entries (docs/entries.md): besides documents, a level holds things with fields, such as
  suppliers or meetings, with links between them, files, a history, lists that are searched,
  filtered and sorted, and a place in the search. What fields there are is up to their type;
  types are made on screen, or come from a folder of YAML files (`KB_TYPES`).
- The installation's types of entries on screen: pacod-id's administrators make them, and change
  or remove those of the folder, under **Spaces**, **Types of entries**. With `KB_TYPES_MODE=rw`
  kb-api writes that into the folder's files, which the types go on following; otherwise, once
  the screen has changed one, kb-api no longer applies its file, and says so in its log at each
  start. The folder's files are read with numbers in their names as numbers.
- Sharing between levels (docs/levels.md): whoever may change an entry or a document proposes it
  to a workspace or the organisation, whose curators approve it as a copy, put it together with an
  entry that is there, or decline. Organisation curators can recover things from a private space
  for 30 days after its owner left, and erase an entry with all its copies on request.
- Views of entries: board, calendar, timeline and glossary, and **Explore**, which shows all one
  may read as a map, a graph of links and a calendar. D3's `d3-force` and `d3-hierarchy` are
  vendored (`scripts/vendor-d3.sh`).
- Import of entries from CSV files.
- Export and import of a space: its entries and their types as one JSON file, which another
  space, here or in another installation, takes in (docs/entries.md).
- Publications (docs/agents.md): an organisation's and a workspace's curators publish all of it or
  a part for AI agents. kb-api offers agents six tools to read that, at `POST /mcp`, behind
  pacod-gw; an agent's service account has the role `agent` at the space. With
  `KB_ANNOUNCE_URL`, `KB_ANNOUNCE_TOKEN` and `KB_MCP_URL` (blank by default) it announces what is
  published on pacod-broker.
- Private spaces for the AI agents of their owners (docs/agents.md): everyone may let the agents that
  work for them read their private space, with a switch that is off at first. pacod-gw says whom an
  agent works for; kb-api believes it once `KB_GATEWAY_URL` (blank by default) names the gateway.
- Watched pages (docs/entries.md): a web address in a field with `watched` is looked at once a
  day; paragraphs that are new on it are shown until someone has seen them.
- `no_ai` on `/ingest/url` and `/ingest/file`: send nothing of the document to an AI provider,
  neither to convert it nor for the security scan's second opinion.
- `PACOD_GW_AGENT_ID` names the agent kb's calls to the AI gateway are made as: `x-gw-agent-id`
  on every call, the model list included. It is blank by default, which sends none; set, it must
  be the agent the key is bound to at the gateway, which refuses a call naming another (403). A
  value that is not an agent id (`[A-Za-z0-9_.:-]`, at most 200) is not sent, with a warning.
- AI Management offers the AI gateway's templates (`@name`) after its models, as pacod-ap does:
  the picker labels each with the model it uses, the gateway panel shows `@name → model`, and
  the connection test counts models and templates apart. Saving a model or template the gateway
  does not list for kb's key is refused (`unknown_model`); an unchanged name is not checked.
- A **Broker** page (admins): pacod-broker, read only. It shows the reputation, price and status
  of the models kb uses (a template followed to its model) and of the gateway's models linked to
  broker resources, the broker's catalogue of models and embeddings marked usable through the
  gateway or not in it, and a search. The connection (`BROKER_URL`, `BROKER_TOKEN`,
  `BROKER_TIMEOUT_SECONDS`) can be overridden on the page with a connection test; a token saved
  there is encrypted and sent only to the address it was saved for. pacod-broker's Python client
  is vendored (`scripts/vendor-pacod-broker.sh`).
- **Advanced mode** of adding documents to a space (docs/entries.md, Reading documents for
  entries): the reader, an AI agent, reads each file, its name and its folders for entries of the
  space's types, the people it names and how they relate to the rest, and saves them. It works
  with tools, turn after turn, deciding itself what to do: it reads the document in parts, looks
  up entries (by words and by meaning, in the document's space and the spaces above it that
  whoever had it read may read), stages entries and relations each with the document's words,
  checks them with the code that saves, asks for a second opinion, and finishes; nothing is saved
  before. Each decision carries how sure it is: from 0.8 on it is saved, from 0.4 a person
  decides, below it is reported. An entry there already gets its empty fields filled, tags added
  (at most 30) and links added; a value other than its own, anything about an entry of a space
  above, and an unsure match wait for a person under **Waiting for you** on the document's page
  (Accept, Decline), and an entry's page says when something about it waits. An entry of a space
  above is linked to, never copied. A reading has a budget (60 turns, 1.00 USD) and stops at it
  saving what passed. The document's page reports what became of each entry and relation, how
  the reader went about it, its turns, tool calls, tokens (cached ones too) and cost; entries
  name the documents they were found in. A document there already can be read so from its page.
  kb-api: `mode` and `path` on `POST /v1/spaces/{id}/documents`, `POST
  /v1/documents/{id}/extract`, `GET /v1/documents/{id}/suggestions`, `POST
  /v1/suggestions/{id}/{accept,decline}`; the pipeline: `POST /reading/turn` (levels key), the
  model `LLM_EXTRACT_MODEL` (default `anthropic/claude-sonnet-5-5`) and `LLM_EXTRACT_MAX_TOKENS`,
  two prompts in AI Management (`reader_agent_system`, `reader_second_opinion_system`); the
  gateway: tool calls (`Gateway.converse`). In a private space, Advanced mode is what sends a
  file, and what the reader looks up, to the AI provider; Basic mode still sends nothing.
- Several entries erased at once: a type's list (table or cards) has a box for each entry and
  one for the whole page, then **Erase the chosen**. kb-api: `POST
  /v1/spaces/{id}/entries/erase`.
- Folders: a space's Documents page takes a whole folder, and each file keeps its folder path;
  files of the same name in different folders are different documents.
- More files are read, in both modes: pptx, xlsx, csv, eml, msg, epub, rtf, tex, adoc and images
  (OCR) through docling, odt, rst and org through pandoc. Any other file is read as text when it
  is text, otherwise kept with a short description instead of its bytes read as text.
- **Agent editor** (kb-ui, admins; sidebar after AI Management), laid out and behaving as
  pacod-ap's agent editor: a header with the state, prod and dev versions, the issues, Save,
  Deploy to dev and Publish (with a note); the reader's capabilities as a palette by kind and as
  cards on a canvas around the agent (pan, zoom, fit), each tool with its on/off switch, each
  card with its issue count; a side panel with the chosen one's settings (the model, reasoning
  effort, instructions and instructions by type; the second opinion and when it is required;
  the thresholds; the budget), each inherited, its value shown, or set here: Override starts from the
  inherited value, instructions included, Inherit goes back), the agent's name and description
  and what publishing would change, the versions (Roll back, Load into draft) with the
  deployment log, and the Test tab. Everything is edited in the page, checked as it is typed,
  and kept by Save ("● unsaved changes" until then, and a warning before leaving); Deploy to dev
  and Publish save first. Every change is made over the draft's revision the page showed: one
  made from a page left open while the draft changed is refused and said so. AI Management's
  note on a setting the reader sets links to it.
  Pipeline API: `GET /agents/registry`, `GET /agents/reader`, `PUT /agents/reader/draft`,
  `POST /agents/reader/validate`, `GET /agents/reader/effective?source=`, `POST
  /agents/reader/{deploy-dev,publish,rollback,draft/reset,adopt}`, `GET
  /agents/reader/{versions,versions/{id},deployments}`.
- **Test readings** (the Agent editor's Test tab): a kb admin reads a document of a space they may
  save in with the reader's dev version, turn after turn, and nothing is saved and nothing put to
  anyone: the report says what would have become of each entry and relation and how many
  decisions would wait for a person, with its cost, and Activity has its run (kind
  `reading_test`). It has a row of its own (kb-api migration 10, `extractions.test`): the
  document's own reading, and its mode, stay as they are. A private file added in Basic mode is
  not tested. kb-api: `POST /v1/documents/{id}/extract` takes `{"test": true}` (kb admins), and
  `GET /v1/documents/{id}` adds `test_reading` for them. Pipeline: `test` on `/reading/turn`
  runs the dev version (409 when there is none).
- **The Agent editor's assistant** (the AI assistant box of a capability with instructions): a
  kb admin says what they want, and it writes its instructions, and for the agent the
  instructions by type, or only the one text chosen (its ✦, or the box's list). Apply puts
  a suggestion in its setting, Apply all every one; nothing is saved until the draft is. A suggestion that is not a valid setting is sent back once with what is wrong. Its
  calls are a run in Activity (kind `editor_assist`), purpose `agent_editor_assist` in AI
  Management, where its model is chosen: "Agent editor's assistant", by default "The reading's
  model" (the one readings run with, the published version's if it sets one), unless
  `LLM_ASSIST_MODEL` names one. It is told the installation's types by key, so instructions by
  type go under the keys readings use, not a guess from a type's name. Pipeline:
  `POST /agents/reader/assist` (`types`: kb-ui's, from kb-api), and `assist_model` in
  `/llm-config` (blank: none of its own). kb-api: `GET /v1/types` is kb admins' too.

### Changed

- Third-party images are named by tag and digest (`python:3.13-slim@sha256:...`) in the Dockerfiles,
  the compose files and CI, so nobody can put another image under a tag. pacod-stack's
  `make pins-update` renews them. `.env.example`'s `QDRANT_IMAGE_TAG` has a digest too; a tag alone in
  an existing `.env` goes on working.

- `kb-pipeline` runs as its own user (uid 10001, as `kb-api` does) instead of root, and cannot
  change its code. The new one-shot `kb-volumes` gives it the data and the model cache an older
  image left as root's, before each start; directories of yours stay yours ([MIGRATIONS.md](MIGRATIONS.md)).

- Python packages with known vulnerabilities upgraded: Pillow 13, transformers 5.27, certifi,
  filelock, lxml-html-clean, opentelemetry-api, setuptools and soupsieve, and with them what held
  them back: docling 2.159, sentence-transformers 6.3 and huggingface-hub 2.8. `make audit` goes
  from 80 findings to one, in Pillow's `ImageMath` (CVE-2026-137940), which has no fixed release
  and which nothing here uses: `make audit` passes over it by name (`AUDIT_IGNORE` in the
  Makefile) until there is one. huggingface-hub's new HTTP client (`httpx2`) is logged as `httpx`
  is: its requests, with their URLs, at `LOG_LEVEL=debug` only.

- CI runs what `make` runs, in parallel jobs: lint, types and the eval's checks; the tests on
  four processes (`make test`, `WORKERS=n`; pytest-xdist is a new development dependency); every
  test's PostgreSQL case, on the stack's PostgreSQL 16 (`make test-pg`; before, 8 of the 33 files
  that have one, on 17); the UI; and each image, built and started (`make image-check
  IMAGE=ui|api|pipeline`). The dependency audit has a workflow of its own, weekly and when a lock
  file changes, and fails when it finds something: before, it stopped at torch's CPU build,
  checked nothing and passed.

- Advanced mode's default model is Claude Sonnet 5.6 (`anthropic/claude-sonnet-5-6`), Sonnet
  5.5's successor at the same price. A deployment that sets `LLM_EXTRACT_MODEL`, or a model
  chosen in AI Management, keeps its own.
- kb-ui's Ingest is one form for every space, private ones too: files, a folder and web pages
  together, with the same reading options in Basic and Advanced mode (Advanced: conversion by
  AI alone), and a box "Index in the vector store" (unticked: keyword search alone). It posts
  to `/kb/pipeline/ingest?where=<space>`, open to anyone who may add to a space (kb-api
  decides); a space's addresses of old (`/kb/spaces/<id>/files`, `/pages`) send the browser
  there, and no form is drawn at them. Documents kept out of the vector store say "Keyword
  search only". A space's Settings no longer have the reading options' switch.

- **The operator's tools add through kb-api** (docs/levels.md, The operator's tools): `kb ingest`,
  the dropzone and URL watches send to kb-api's `/v1/operator/…` routes with its operator key
  `KB_OPERATOR_SECRET` (`make setup` makes it; kb-pipeline holds it, kb-api checks it), into a
  shared project's space, as `op_cli`, `op_dropzone` or `op_watch`. The pipeline then takes
  documents from kb-api alone: the ordinary key (`PIPELINE_API_SECRET`) is refused the document
  writes (`/ingest/*`, `DELETE /documents/{id}`, a document's `erase` and `copy`) with 403, as
  kb-ui's key already was. `kb ingest --supersedes <doc-id>` is `--replaces <name>`, beside
  `--replace` and `--project`; `--source-version` and `--skip-index` are gone. A dropped file of
  a name the space has is a new version of it (it was a second document); a file kb-api refused
  goes to `failed/`, and one it could not be asked about stays. A watched page that went back to
  an earlier text is a new version with that text (the earlier one was reinstated). Rebuild the
  kb images before the `make up` that makes the key.
- **kb-ui is a SvelteKit app** (`ui/`, Node, port 3000 in its container) in place of the Python
  UI (`web/`, FastAPI, Jinja and htmx), at the same addresses under `/kb` and with the same
  client at pacod-id. It keeps no state: the session is a sealed cookie (everyone signs in
  again; a session lasts as long as pacod-id lets it refresh, up to 30 days), and kb-api says
  who is signed in. Its forms work without scripts too; the Agent editor is drawn with
  `@xyflow/svelte`; a Qdrant snapshot's restore is streamed, up to 2 GiB. `UI_SESSION_HTTPS_ONLY`,
  `UI_SESSION_MAX_AGE_SECS`, `UI_DB_PATH`, `UI_FORWARDED_ALLOW_IPS` and the volume `kb-ui-data`
  are gone; `platform/caddy/kb.caddy` sends `/` and `/favicon.ico` to `/kb/`
  ([MIGRATIONS.md](MIGRATIONS.md)).

- **One place to add documents, one list of them** (levels): Ingest's **Where** chooses the shared
  project that is active or a space the person may add to; a space's files, folders and web pages
  (Basic or Advanced) go through kb-api as before. A space's Documents tab keeps its list, and
  **Add documents** opens Ingest with the space chosen. **Documents** lists the shared project's
  documents and those of the spaces the person may read, with a Where column; kb's administrators
  see every space's, other people's private spaces' by name only. People with roles in spaces
  alone get Ingest and Documents too, for their spaces. kb-ui reads spaces' documents from
  kb-api only: the pipeline's ordinary key still reaches no space.
- **Advanced reading is an agent, the reader**, kept as versions in the pipeline's ledger
  (`agent_definitions`, `agent_versions`, `agent_deployments`): what it may use (its tools, each
  of which can be switched off) and the rules it works under (decisions, budget), with their
  settings, as a draft, versions that are only ever added, a published one and a dev one. It is
  adopted at the first start as a version that sets nothing of its own. A reading runs the
  version its first turn was given to its last (`/reading/turn` takes `agent_version` and
  answers `agent`, which kb-api keeps on the reading). While the published version sets the
  reading's model, token limit or prompts, AI Management shows its values and refuses to change
  them (409 `managed_by_agent_editor`). An installation that ran the fixed reader of a build
  before this one has the agent adopted in its place; the fixed reader's versions stay listed,
  retired (MIGRATIONS.md).
- A reading adds a tag to an entry only when the entry has it in no form: case and a plural
  count for nothing (link budget, Link budgets), and the entry keeps its own form. A word of
  fewer than three letters is never taken for a singular (IT is not ITS).
- The reader's instructions, as tested on made-up meeting notes, a project brief and a CV
  (the defaults of `reader_agent_system` and `reader_second_opinion_system`):
  - A person named only in part is looked up. A likely known entry is staged for a person to
    decide; someone nothing fits and the document gives no way to reach is named in the summary.
  - A role is the position a person holds, not their task or their subject.
  - The document's own event is recorded when a type fits it.
  - No date is made from a year or a month alone.
  - Topics and tags are only those named, each in one form.
  - What a document plainly says of a known entry is never left out to spare a person a
    decision.

  The second opinion checks these too. A text set in AI Management or by a reader's version is
  kept.
- **AI agents' tool calls are kept**, with what the agent asked and what it was given, in kb's
  log for kb's administrators (docs/agents.md). kb-api's own log still names only the tool, the
  agent and the outcome. The tools' definitions do not change.
- **The texts of AI calls made for organisations, workspaces and private spaces are kept** (the
  prompt and the answer), readable by kb's administrators in Activity and never with the
  ordinary key; AI Management still lists them without texts. They go when the log's runs do.
- pacod-id's internal listener is on `pacod-admin-net` only, an internal network shared by the pacod
  stacks, bound to its alias there, `pacod-id-internal:8071`; kb-ui joins it to call that
  address. `make network` creates the network (MIGRATIONS.md).
- The shared network pacod-net (pacod-stack/docs/NETWORK.md): every container joins it alone, under
  the convention's names (`kb-pipeline`, `kb-ui`; `pacod-qdrant`, `pacod-postgres`, `pacod-id`,
  `pacod-gw`, `pacod-mailpit`, `gw-mock`). `docker-compose.yml` holds kb's own services, the new
  `docker-compose.standalone.yml` its copies of the shared components. The bundled pacod-id keeps
  its database on `pacod-postgres` (one-shot `pacod-db-init`, `platform/postgres/kb-db.sh`). See
  MIGRATIONS.md.
- The `/data/...` bind mounts are variables (`KB_DATA`/`KB_ROOT`, `KB_MODEL_CACHE`,
  `KB_QDRANT_DATA`, `KB_POSTGRES_DATA`); a name is a Docker volume (macOS).
- `QDRANT_IMAGE_TAG` defaults to `v1.19.2`.
- A type's form on screen is shorter: a field is one line (name, kind, required); who sees it,
  its hint, choices and the rest open under it. The type shows its names and icon; its views,
  title and what it is for open under **More**. What is open stays open while the form changes.
- Logging follows the pacod convention (pacod-stack/docs/LOGGING.md): kb-pipeline and kb-ui (uvicorn's
  lines included) write one JSON event per line by default (`LOG_FORMAT=text` for a terminal;
  `LOG_LEVEL` takes `debug|info|warn|error`); request lines without the query string, health
  checks at debug; every compose service rotates its log (json-file, 5 × 10 MB). The UI now
  honours `LOG_LEVEL`. `kb.caddy`'s access log: `KB_CADDY_LOG_FORMAT`, more redaction.

### Added

- `EMBEDDINGS_URL`: embed through the shared embeddings service (tokenizer only in the pipeline).
- `RERANKER_URL`: rerank through the same service's `/rerank`.
- `KB_QDRANT_COLLECTION_PREFIX`: the UI's Qdrant pages show and touch only kb's collections.
- `platform/caddy/kb.caddy`: the UI behind the shared edge (`KB_SITE`).

### Fixed

- A Word file's title, a paragraph in its Title style, is the first heading of its Markdown and
  the document's title again. pandoc kept it apart from the text, so it was lost, and the first
  line of the text became the title.
- Notices in the UI have the colour of what they say again; all were in the neutral one.
- The same file in two projects is two documents. It was stored in the first only, yet indexed
  in both, so one project's search returned the other's text and deleting it emptied both.
- Ingesting a document's own content with `supersedes` naming it no longer hides it, and going
  back to an earlier version makes that version current again.
- Deleting or re-indexing a document, rebuilding, and restarting a job act on the project the
  document or job belongs to. They used the active project's index, which left vectors behind
  or rebuilt the wrong one.
- Watching a URL no longer supersedes another project's document of the same URL.
- With `WEB_FETCH_ALLOW_PRIVATE=false` a fetch connects to the address that was checked; the
  name was resolved a second time, which a hostile name server could answer differently.
- `02-migrate-kb-jobs-index.sql` no longer fails on an empty database; the pipeline creates the
  index with `kb_jobs`.

## 1.0.0 — 2026-10-18

First public release.

### Ingest

- Accepts PDF (docling), DOCX, HTML, Markdown, plain text and JSON.
- Sources: upload, a watched dropzone folder, URL fetch, and watched web sources with automatic
  supersession.
- Canonical Markdown with YAML front matter. Heading promotion for legal texts in 8 languages
  (en, de, bg, ru, sr, mk, hr, sl), papers and articles. Boilerplate and noise filtering.
- Optional LLM clean-up through the pacod-gw AI gateway. A failed conversion keeps the
  deterministic parse.
- Content security: a tiered prompt-injection and spam scan blocks or quarantines documents
  before they are indexed, and search results are fenced as untrusted data.
- OCR for scanned PDFs (`OCR_ENABLED`), with two-engine confidence scoring when tesseract is
  installed.

### Index and search

- BGE-M3 dense embeddings in Qdrant (embedded or server) plus BM25 keyword search (SQLite FTS5
  or PostgreSQL), fused by reciprocal rank fusion.
- Isolated projects, each with its own collection.
- Every document version is kept. Point-in-time (`as_of`) and historical queries are filtered
  inside both searches.
- Optional cross-encoder reranker (`BAAI/bge-reranker-v2-m3`, off by default) with a calibrated
  0–1 relevance score and `min_score`.
- Optional analysed keyword queries (`KEYWORD_QUERY_MODE`): stopwords, light stemming, article
  references.
- A priority gate puts searches ahead of ingest work. Ingest embeds length-sorted micro-batches
  and reuses the vectors of unchanged chunks on supersession and rebuild.

### Operate

- Pipeline REST API, CLI (`kb`), and a web UI (FastAPI + HTMX). Sign-in and roles (viewer,
  editor, admin) come from pacod-id.
- Jobs are queued and persisted. A ledger records AI usage and cost as priced by the gateway.
- Filesystem or PostgreSQL document storage. Docker Compose profiles for every service.
- Retrieval evaluation harness: a multilingual corpus, section-labelled golden queries, quality
  and latency metrics (`make eval`, docs/retrieval-eval.md).

[Unreleased]: https://github.com/pacod22/pacod-kb/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/pacod22/pacod-kb/releases/tag/v0.6.0
