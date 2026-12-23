# Levels

Beside the projects everyone with a kb role shares, the knowledge base can hold what belongs to
one organisation, one workspace, or one person.

| Level | What it is | Who reads it |
|---|---|---|
| **Shared** | Today's projects | Viewers, editors and admins of kb |
| **Organisation** | One of pacod-id's organisations, the same ones the other products use | Its members and curators |
| **Workspace** | A workspace of kb's own, inside an organisation | Its viewers, editors and curators, and the organisation's curators |
| **Private** | One space per person and organisation | Its owner, nobody else; kb's administrators see its documents' names in Documents |

The service `kb-api` keeps the levels and decides who reads them. The pipeline stores and
searches their documents.

A level holds documents and [entries](entries.md): things with fields, such as suppliers or
meetings. What is in one can be [shared](#sharing) with the one above. Of an organisation's and
a workspace's, AI agents read [what is published](agents.md).

## Running them

`kb-api` always runs, with kb-pipeline and kb-ui (`make up`); `make setup` fills in
`PIPELINE_LEVELS_SECRET`, its key to the pipeline. kb-ui finds it at `KB_API_URL`
(`http://kb-api:8000` when blank). Up to December 2026 it ran only with the profile `kb-levels`;
that name is still accepted in `COMPOSE_PROFILES`, and ignored.

`kb-api` keeps its data in a SQLite file in the volume `kb-api-data`, or in PostgreSQL when
`KB_API_DB_HOST` names a server. On the stack's own (`pacod-postgres`), `pacod-db-init` makes the
role and the database `kb_api` with the password `KB_API_DB_PASSWORD`; on another, make them
yourself. **Back it up with the pipeline's data**: without it, nobody can tell whose a level's
documents are.

The UI then shows **Spaces**, **Explore**, **Review** and **Search** to everyone with a role in an organisation or
workspace, and to pacod-id's administrators:

1. An administrator of pacod-id opens Spaces, adds an organisation, and names its first curator
   (or becomes one).
2. The curator creates workspaces and invites people.
3. Everybody finds their organisations, workspaces and private spaces under Spaces.

Someone with such a role, and none of kb's own (`viewer`, `editor`, `admin`), sees these pages,
and Documents and Ingest for their spaces alone, and nothing else.

## Adding documents, and the list of them

Documents are added in one place, **Ingest**, always to a space and through kb-api, as the
person: its **Where** offers every space the person may add to, the shared projects' among them
for kb's editors (the active project's chosen for them first). A space's **Documents** tab lists
what is in it, and its **Add documents** opens Ingest with the space chosen. Into a space go
files, a folder with everything in it, and web pages, one address a line, in one form, in Basic
mode (converted and indexed for searches) or, where the space's [policy](#a-spaces-policy) has
it, Advanced mode (then also read for entries of the space's types:
[entries.md](entries.md#reading-documents-for-entries)). Every space offers the same reading
options in both modes: document type, conversion (Auto, Deterministic or AI; in Advanced mode
always AI), the security scan (skipped by kb's editors alone), the language check, JSON
conversion, and whether the documents go into the vector store (off, they are indexed for
keyword search alone, and a search by meaning never finds them). A file's **New version** (on its
page) replaces that file whatever the new one's name; it keeps its own name and folders.

A document that **failed** is read again in its place when it is added again, without
**Replace**: a folder picked again re-reads its failed files alone, and leaves the others of the
same name as they are (Ingest says them in one line); in the mode of the new upload, so Advanced
mode has them read for entries too, by AI. When a restart of the pipeline cut a reading short,
the pipeline keeps the job with its copy of the file, the document says to read it again, and
**Read again** (on the document's page;
**Read the failed ones again** on the space's Documents tab, up to 200 at a time) reads it from
that copy (kb-api `POST /v1/documents/{id}/again`, `POST /v1/spaces/{id}/documents/again`;
audited `document.again`). Every other failure keeps nothing: reading the same file again would
fail the same way. A copy is forgotten once the document is read again, replaced or erased; one
the pipeline no longer has is said on the document ("Its file is no longer kept. Add it again.").

No one but kb-api writes a document to the pipeline: kb-ui sends people's, and the operator's tools
(the CLI, the dropzone, URL watches) send theirs to a shared project's space
([The operator's tools](#the-operators-tools)).

**Documents** lists the shared project's documents and those of every space the person may read,
each with **Where** it is. kb's administrators see every space's, other people's private spaces'
too: the name, where and how it stands, not what it holds, and opening one is refused to them as
to anyone who may not read the space (kb-api `GET /v1/documents`). kb-ui reads a space's
documents from kb-api, as the person, never from the pipeline
([below](#how-the-pipeline-keeps-levels-apart)).

Several documents are erased at once, as one is, by whoever may erase them (the space's
`editor`s, its curators, a private space's owner): on a space's **Documents** tab, chosen by
their boxes, or all, or **the failed ones** or **the held ones** at a click, then **Erase the
chosen** (asked first, with how many); and on **Documents**, where a space's row the person may
erase has a box beside the shared project's, and **Delete** erases those through kb-api, each
space's at once (kb-api `POST /v1/spaces/{id}/documents/erase`, up to 500 a time; each audited
`document.erased`). Both then name those being erased (the first three, then how many more); one
that cannot be erased (being sent just now, or no longer there) is said why, and leaves the others
be.

**Spaces** also lists the shared projects, under **Shared knowledge base**, for those with one of
kb's own roles: kb-api keeps a space of kind `shared` for each (`kb_api/shared.py`), with a
document for each current version of what is in the project, read from the pipeline every
minute: what was there before kb-api kept the space, or came back with an older backup, is
adopted that way, with no one as who added it. kb's roles count there as a level's do
([Roles](#roles)): its `viewer`s read it; its `editor`s add, replace and erase its documents
through kb-api like any space's, and write its entries; its `admin`s also make its types of
entries, publish it to [every agent](agents.md#the-shared-knowledge-base) and set its policy.
Nobody changes the space itself, its members or its lending to agents: it is the project's. An
entry's text goes to the project too, named by the entry, and is no document of the space. One
taken in from the project and replaced there keeps its history whatever the policy: it becomes
the first version's predecessor. Ingest's **Where** offers such a space to kb's editors, under
**Shared knowledge base**. Documents keeps listing the active shared project from the pipeline,
with each document's type, language and chunks, so none is listed twice; its **Delete** erases,
through kb-api, the shared space's document each is, with its past versions (a past version by
itself is history, and is not deleted alone), and **Re-index** reads one again at the pipeline,
as the operator's maintenance. (Phases 1 to 5 of pacod-main's `proposals/pacod-kb.md`.)

## A space's policy

Each space has two switches, on its page **Settings**, which its curators set: an
organisation's and a workspace's curators, kb's `admin`s for a shared space
(`PATCH /v1/spaces/{id}/policy`). A private space has no curator and keeps its kind's.

| Switch | On | A shared space | Any other |
|---|---|---|---|
| keep history | a replaced document becomes a new version, and the one before stays for `as_of` and `include_historical` ([metadata-contract.md](metadata-contract.md#document-ids)); off, it is replaced in place | on | off |
| Advanced | documents are read for entries, in Ingest's Advanced mode and from a document's page | off | on |

Skipping the security scan is kb's `editor`s' and `admin`s' alone, in any space, whatever the
policy. Files of entries are sent as the policy says too. (A third switch, whether Ingest offered
the reading options, is gone: every space offers them.)

## Roles

[authz/kb.yaml](../authz/kb.yaml) defines them;
[tests/authz/kb_vectors.yaml](../tests/authz/kb_vectors.yaml) pins what each may do.

| Role | Given at | May |
|---|---|---|
| `org_member` | an organisation | read the organisation's level, but not its workspaces |
| `org_curator` | an organisation | read, change, approve and publish there and in all its workspaces; make types of entries; export and import the spaces' entries; create workspaces; give the organisation's and the workspaces' roles; recover what someone who left has in their private space |
| `ws_viewer` | a workspace | read it |
| `ws_editor` | a workspace | also add, change and delete |
| `ws_curator` | a workspace | also approve and publish, make types of entries, export and import its entries, and give the workspace's roles |
| `agent` | an organisation or a workspace | for an AI agent's service account: reads [what is published](agents.md); counts only at exactly the level it was given at |

- Nobody has a role at a level unless someone gave it.
- kb's own `viewer`, `editor` and `admin` reach no level. They hold the shared spaces instead,
  in that order: they read, write, and also define, publish and set the policy
  ([above](#adding-documents-and-the-list-of-them)). Only pacod-id's administrators can name an
  organisation's first curator.
- No role opens a private space, because it is not a place a role can be given at. Once its
  owner has left, curators can [recover](#private-spaces) things from it for 30 days.
- In pacod-id, whoever may give an organisation's roles administers the organisation. An
  `org_curator` can therefore also manage the service accounts that belong to it, through
  pacod-id's own interface. kb does not offer that.

"Private" holds in the application. Whoever runs the server can read its databases.

## Organisations and workspaces

pacod-id's administrators add organisations to the knowledge base: one that another product
already uses, which keeps its name, or a new one. They see the names of all organisations in kb,
but nothing inside them, and they name each organisation's first curator. They also make and
change the installation's [types of entries](entries.md#types), which are there in every space.

An organisation's curators create its workspaces. Roles can be given at a new workspace once
pacod-id knows it, normally at once. When pacod-id cannot be reached, kb-api tells it later.

| To remove | Who | What happens |
|---|---|---|
| a workspace | the organisation's curators | everything in it is erased |
| an organisation | pacod-id's administrators | refused until it has no workspaces and no documents, in its members' private spaces included; other products keep the organisation |

## Sharing

Whoever may change an entry or a document can propose it to a level above its own: from a private
space to a workspace or the organisation, from a workspace to the organisation. The level's
curators find it under **Review**. When one of them approves, the level gets a **copy**.

What is proposed:

- is as it was at that moment; later changes have to be proposed again
- leaves out the fields that only the owner of a private space sees, and says so beforehand
- takes along the entry's files, but for those that whoever proposes it leaves out
- leads only to entries that are at the same level or the organisation's, or have a copy there

The curator can decline with a reason, or approve:

- **as a new entry**. If the level does not have the entry's type, approving adds the type too, or
  the curator chooses one that is there.
- **into an entry that is there**: the page names entries that look like the same thing, and the
  curator chooses field by field what to keep. If the level has a copy already, it is the one that
  gets the changes.

The original and the copy then live by themselves: changing or erasing one leaves the other. When
the original has changed in something that the copy's readers see, its page offers to propose the
changes. Nothing leaves a private space by itself.

### When someone asks to be forgotten

An organisation's curators can erase an entry **everywhere**: the entry, its copies and what it is
a copy of, in locked private spaces too, and every proposal of them. People who lose an entry from
their private space are told. The curator is told only that it is being erased, whether or not
there was any other. Entries about the same thing that people wrote by themselves are no copies:
kb cannot know of them, so ask.

## Private spaces

Everyone with a role in an organisation, or in one of its workspaces, has one there. kb's
administrators see the names of its documents in their list of every space's
([above](#adding-documents-and-the-list-of-them)), not what they hold. What is in
it is sent to no AI provider, neither to convert it nor for the security scan, unless its owner
asks for it: by choosing AI conversion, or Advanced mode, for what they add. Its owner alone can
let the AI agents that work for them read it, which does send what they read to the agents' provider
([agents.md](agents.md#private-spaces)). And a file they add in Advanced mode, or read for entries
later, goes to the AI provider to be read for entries ([entries.md](entries.md#reading-documents-for-entries)),
and so does what the reader looks up while it reads: entries of the private space itself, of its
organisation and of the workspaces its owner reads, with their fields for agents alone (a field
for colleagues or for the owner is never sent). Basic mode with Auto or Deterministic conversion
sends nothing. A reading of a document
in a workspace or an organisation looks up nothing in anyone's private space. What the AI is sent
and answers then, and what agents ask and are given, is kept in kb's log for kb's administrators
([below](#how-the-pipeline-keeps-levels-apart)).

**When its owner leaves** the organisation (they lose their last role there, or their account is
deleted):

- an empty space is removed at once;
- any other is locked: nobody can open it, its owner included. If they get a role there again
  within 30 days, it is as before. After that it is erased for good.

Until then the organisation's curators find it under **Who left**. They see what is in it, but
not the fields that only its owner saw, and can copy things into the organisation or a workspace.
kb-api's audit log keeps who looked and what they copied. Every private space's page says this
to its owner from the start.

A deleted account is reported to pacod-id as erased only once its last private space is gone.
That makes it kb-api's task.

## The operator's tools

The pipeline's CLI (`kb ingest`), its dropzone and its URL watches add to the shared projects
through kb-api too, at its `/v1/operator/…` routes, with kb-api's operator key
`KB_OPERATOR_SECRET` (in `X-KB-Operator-Key`, and the tool's name in `X-KB-Tool`). kb-pipeline
holds the key and kb-api checks it; `make setup` makes it. A request with it is the tool: in the
shared spaces alone (never an organisation's, a workspace's or a private space) it lists, adds,
replaces and erases documents as kb's administrators may, in Basic mode, as the space's
[policy](#a-spaces-policy) says (its history), with the reading options. It signs nobody in and
reaches no other route. What a tool adds names it as who added it: `op_cli`, `op_dropzone` or
`op_watch` (shown as The operator's CLI, The dropzone, A URL watch).

- **`kb ingest`** adds a file or a web page to the shared space of `--project` (the default
  project, when not given) and waits until it is read (`--no-wait` does not). `--replace` makes a
  document of the same name its earlier version, `--replaces <name>` the document of that name;
  `--doc-type` and `--trusted` are reading options.
- **The dropzone** sends each file to the active project's space. A name the space has already
  becomes a new version of it. A file moves to `done` once kb-api took it (how its reading went,
  the space's Documents say), to `failed` when kb-api refused it, and stays while kb-api cannot
  be asked.
- **A URL watch** (`watch.json`) reads each source again as a new version of its page in the
  active project's space; an unchanged page keeps its version. A page that went back to an
  earlier text becomes a new version with that text. `kb watch` waits and says, for each, new,
  updated, unchanged, review or error; a run from the Dashboard only sends, and the space's
  Documents say the rest.

Without the key, or while kb-api does not answer, the tools add nothing and say so (the
pipeline warns at start when the dropzone has no key). The ingest jobs kb-api queues at the
pipeline are its own: kb-ui's Jobs shows a dropzone scan or a watch run, and what each file or
page became is in the space's Documents.

## How the pipeline keeps levels apart

Each level is a pipeline project whose name starts with `kbl_`. Its Qdrant collection is
named after the space when it is made: `kbl_org_<organisation>_<id>`,
`kbl_ws_<organisation>_<workspace>_<id>` or `kbl_private_<organisation>_<person>_<id>`, the person
being their name, or else their e-mail address before the @, and the id the first six
characters of the project's. A renamed space keeps its collection's name. The pipeline has three keys:

| Key | Held by | Reaches |
|---|---|---|
| `PIPELINE_API_SECRET` | the operator's scripts | the shared projects, without adding, replacing, copying or removing a document |
| `PIPELINE_UI_SECRET` | kb-ui | the same as the scripts' |
| `PIPELINE_LEVELS_SECRET` | kb-api | everything; it alone writes documents |

Documents are added and removed through kb-api alone, for people and for
[the operator's tools](#the-operators-tools), so the other two keys are refused the pipeline's
document writes (`/ingest/*`, `DELETE /documents/{id}` and a document's `erase` and `copy`:
`DOCUMENT_WRITES` in `pipeline/levels.py`) with 403. The operator's maintenance stays theirs: a
URL watch's or the dropzone's run (which send to kb-api), a job's restart, re-indexing,
rebuilding, projects, settings and the Qdrant pages. `make setup` makes kb-ui's key; until there
is one, docker-compose.yml gives kb-ui the ordinary key, and the pipeline warns about it at
start: the two reach the same, but neither can then be changed without the other.

kb-api itself is reached only from the internal networks, and each request carries the signed-in
person's own access token, or an agent's at `/mcp`.

To a caller with the ordinary key a level does not exist: its project, documents, search results
and jobs answer 404 or are left out, and no project can be given such a name. kb-ui's Qdrant pages
show the `kbl_` collections to kb's administrators alone, under **Spaces' collections**, read
through kb-api (`/v1/collections…`, `kb.settings.manage` at the platform): they can browse, open a
point, search and export one, a private space's too, and change none (a space's points change
with its documents). Each look into a private space's collection is written to kb-api's audit
log (`vectors.read`, the administrator and the space).

- **The secrets must differ.** If the ordinary and the levels secret are the same, neither opens
  a level, and no document is written. If kb-ui's is the ordinary one, it is the ordinary one; if
  it is the levels one, kb-api reaches no level and writes no document. The pipeline says so in
  its log at start.
- **Without `PIPELINE_LEVELS_SECRET` there are no levels.** Levels that already exist stay hidden.
- **AI calls** made for a level (converting its documents, reading them for entries) are listed
  in AI Management with their cost, without their texts.
- **The log** (**Activity** in kb-ui): every AI call, search and AI agent's tool call is a step
  of a run, such as a reading or an agent's call, with what it was sent and what it answered.
  A run fails only when one of its steps failed: a check that found something to fix, or a tool
  that refused what it was asked, does not fail it.
  A level's runs, texts included, are shown to kb's administrators alone
  (`kb.settings.manage` at the platform), whose kb-ui reads them through kb-api
  (`GET /v1/activity`); the ordinary key reaches none of them. Runs are kept
  `KB_TRACE_RETENTION_DAYS` (90) days, which an administrator can change in Activity; the texts
  of a level's AI calls go with them. Erasing a document, an entry, a space or a project blanks
  what any run kept of it, and a deleted account's runs lose their texts.
- **The archive's Git history** (`GIT_AUTOCOMMIT`) never gets a level's documents: a commit would
  outlive the erasing of a document.

`tests/test_levels_confinement.py` calls every route of the pipeline with the ordinary key, and
`tests/test_pipeline_ui_key.py` with kb-ui's. A new route makes it fail until the route is added
to one of its lists. `tests/test_kb_api_access.py`
does the same for kb-api, with every kind of person at every level.
