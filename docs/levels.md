# Levels

Beside the projects everyone with a kb role shares, the knowledge base can hold what belongs to
one organisation, one workspace, or one person.

| Level | What it is | Who reads it |
|---|---|---|
| **Shared** | Today's projects | Viewers, editors and admins of kb |
| **Organisation** | One of pacod-id's organisations, the same ones the other products use | Its members and curators |
| **Workspace** | A workspace of kb's own, inside an organisation | Its viewers, editors and curators, and the organisation's curators |
| **Private** | One space per person and organisation | Its owner, nobody else |

The service `kb-api` keeps the levels and decides who reads them. The pipeline stores and
searches their documents.

A level holds documents and [entries](entries.md): things with fields, such as suppliers or
meetings.

## Turning them on

Levels are off unless an installation asks for them:

1. Add `kb-levels` to `COMPOSE_PROFILES` in `.env`.
2. `make setup`, which fills in `PIPELINE_LEVELS_SECRET` and `KB_API_URL`.
3. `make up`.

`kb-api` keeps its data in a SQLite file in the volume `kb-api-data`, or in PostgreSQL when
`KB_API_DB_HOST` names a server. On the stack's own (`pacod-postgres`), `pacod-db-init` makes the
role and the database `kb_api` with the password `KB_API_DB_PASSWORD`; on another, make them
yourself. **Back it up with the pipeline's data**: without it, nobody can tell whose a level's
documents are.

The UI then shows **Spaces** and **Search** to everyone with a role in an organisation or
workspace, and to pacod-id's administrators:

1. An administrator of pacod-id opens Spaces, adds an organisation, and names its first curator
   (or becomes one).
2. The curator creates workspaces and invites people.
3. Everybody finds their organisations, workspaces and private spaces under Spaces.

Someone with such a role, and none of kb's own (`viewer`, `editor`, `admin`), sees these pages
and nothing else.

## Roles

[web/authz/kb.yaml](../web/authz/kb.yaml) defines them;
[tests/authz/kb_vectors.yaml](../tests/authz/kb_vectors.yaml) pins what each may do.

| Role | Given at | May |
|---|---|---|
| `org_member` | an organisation | read the organisation's level, but not its workspaces |
| `org_curator` | an organisation | read, change, approve and publish there and in all its workspaces; make types of entries; create workspaces; give the organisation's and the workspaces' roles |
| `ws_viewer` | a workspace | read it |
| `ws_editor` | a workspace | also add, change and delete |
| `ws_curator` | a workspace | also approve and publish, make types of entries, and give the workspace's roles |
| `agent` | an organisation or a workspace | for an AI agent's service account; counts only at exactly the level it was given at |

- Nobody has a role at a level unless someone gave it.
- kb's own `viewer`, `editor` and `admin` reach no level. Only pacod-id's administrators can name
  an organisation's first curator.
- No role opens a private space, because it is not a place a role can be given at.
- In pacod-id, whoever may give an organisation's roles administers the organisation. An
  `org_curator` can therefore also manage the service accounts that belong to it, through
  pacod-id's own interface. kb does not offer that.

"Private" holds in the application. Whoever runs the server can read its databases.

## Organisations and workspaces

pacod-id's administrators add organisations to the knowledge base: one that another product
already uses, which keeps its name, or a new one. They see the names of all organisations in kb,
but nothing inside them, and they name each organisation's first curator.

An organisation's curators create its workspaces. Roles can be given at a new workspace once
pacod-id knows it, normally at once. When pacod-id cannot be reached, kb-api tells it later.

| To remove | Who | What happens |
|---|---|---|
| a workspace | the organisation's curators | everything in it is erased |
| an organisation | pacod-id's administrators | refused until it has no workspaces and no documents, in its members' private spaces included; other products keep the organisation |

## Private spaces

Everyone with a role in an organisation, or in one of its workspaces, has one there. What is in
it is sent to no AI provider, neither to convert it nor for the security scan.

**When its owner leaves** the organisation (they lose their last role there, or their account is
deleted):

- an empty space is removed at once;
- any other is locked: nobody can open it, its owner included. If they get a role there again
  within 30 days, it is as before. After that it is erased for good.

A deleted account is reported to pacod-id as erased only once its last private space is gone.
That makes it kb-api's task. kb-ui, which does it on an installation without levels, leaves it
alone when `KB_API_URL` is set.

## How the pipeline keeps levels apart

Each level is a pipeline project whose name starts with `kbl_`. The pipeline has two keys:

| Key | Held by | Reaches |
|---|---|---|
| `PIPELINE_API_SECRET` | kb-ui, scripts | the shared projects |
| `PIPELINE_LEVELS_SECRET` | kb-api | everything |

kb-api itself is reached only from the internal networks, and each request carries the signed-in
person's own access token.

To a caller with the ordinary key a level does not exist: its project, documents, search results
and jobs answer 404 or are left out, and no project can be given such a name. kb-ui's Qdrant pages
leave the `kbl_` collections out too, for admins as well.

- **The two secrets must differ.** If they are the same, neither opens a level and the pipeline
  says so in its log at start.
- **Without `PIPELINE_LEVELS_SECRET` there are no levels.** Levels that already exist stay hidden.
- **AI calls** made while converting a level's document are still listed in AI Management with
  their cost, without their texts.
- **The archive's Git history** (`GIT_AUTOCOMMIT`) never gets a level's documents: a commit would
  outlive the erasing of a document.

`tests/test_levels_confinement.py` calls every route of the pipeline with the ordinary key. A new
route makes it fail until the route is added to one of its lists. `tests/test_kb_api_access.py`
does the same for kb-api, with every kind of person at every level.
