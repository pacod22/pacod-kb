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

## Roles

[web/authz/kb.yaml](../web/authz/kb.yaml) defines them;
[tests/authz/kb_vectors.yaml](../tests/authz/kb_vectors.yaml) pins what each may do.

| Role | Given at | May |
|---|---|---|
| `org_member` | an organisation | read the organisation's level, but not its workspaces |
| `org_curator` | an organisation | read, change, approve and publish there and in all its workspaces; create workspaces; give the organisation's and the workspaces' roles |
| `ws_viewer` | a workspace | read it |
| `ws_editor` | a workspace | also add, change and delete |
| `ws_curator` | a workspace | also approve and publish, and give the workspace's roles |
| `agent` | an organisation or a workspace | for an AI agent's service account; counts only at exactly the level it was given at |

- Nobody has a role at a level unless someone gave it.
- kb's own `viewer`, `editor` and `admin` reach no level. Only pacod-id's administrators can name
  an organisation's first curator.
- No role opens a private space, because it is not a place a role can be given at.

"Private" holds in the application. Whoever runs the server can read its databases.

## How the pipeline keeps levels apart

Each level is a pipeline project whose name starts with `kbl_`. The pipeline has two keys:

| Key | Held by | Reaches |
|---|---|---|
| `PIPELINE_API_SECRET` | kb-ui, scripts | the shared projects |
| `PIPELINE_LEVELS_SECRET` | kb-api | everything |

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
route makes it fail until the route is added to one of its lists.
