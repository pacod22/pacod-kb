# The Python kb-ui's routes, and where the new UI has each

The port's checklist (see CLAUDE.md, "The SvelteKit UI"): every route of `web/`, by the phase
that ports it. Fill in **New UI** as a phase ports a route: the route folder under
`src/routes/`, a form action (`folder ?/name`), or what replaced it; or say why it went.

**Gate** is what `web/` asked of the person, from its FastAPI dependencies
(`src/lib/web-routes.json`, written by `scripts/web_routes.py`). `src/lib/gates.ts` asks the same
before any page, form action or endpoint runs, by area; a `write-admin` route must also call
`needRole(locals, 'admin')` itself (`src/lib/server/clients.ts`).

## Phase 1: the skeleton

| Method | Path                | Router      | Gate   | New UI                                    |
| ------ | ------------------- | ----------- | ------ | ----------------------------------------- |
| GET    | `/kb/login`         | auth_routes | open   | `login/`                                  |
| GET    | `/kb/auth/callback` | auth_routes | open   | @pacod/id-sveltekit                       |
| POST   | `/kb/logout`        | auth_routes | open   | @pacod/id-sveltekit, at `/kb/auth/logout` |
| GET    | `/kb/healthz`       | auth_routes | open   | `lib/server/handles.ts` (`health`)        |
| GET    | `/kb`               | app         | person | `(app)/+page.svelte` (at `/kb/`)          |

## Phase 2: spaces, entries and types, Explore

| Method | Path                                                                        | Router      | Gate   | New UI                                                                                                                                                |
| ------ | --------------------------------------------------------------------------- | ----------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/kb/spaces/explore`                                                        | explore     | person | `spaces/explore/` (the treemap is `Treemap.svelte`)                                                                                                   |
| GET    | `/kb/spaces/explore/links`                                                  | explore     | person | `spaces/explore/links/` (the graph is `ForceGraph.svelte`)                                                                                            |
| GET    | `/kb/spaces/explore/calendar`                                               | explore     | person | `spaces/explore/calendar/`                                                                                                                            |
| GET    | `/kb/spaces/{space_id}/export`                                              | exporting   | person | `spaces/[space_id=id]/export/`                                                                                                                        |
| GET    | `/kb/spaces/{space_id}/export/file`                                         | exporting   | person | `spaces/[space_id=id]/export/file/+server.ts` (a download)                                                                                            |
| POST   | `/kb/spaces/{space_id}/import`                                              | exporting   | person | `spaces/[space_id=id]/export/` (its default action; in a browser sent as the form changes)                                                            |
| GET    | `/kb/spaces/{space_id}/entries/import`                                      | importing   | person | `spaces/[space_id=id]/entries/import/`                                                                                                                |
| POST   | `/kb/spaces/{space_id}/entries/import`                                      | importing   | person | `spaces/[space_id=id]/entries/import/` (its default action, the type in `?type=`; in a browser sent as the form changes)                              |
| GET    | `/kb/spaces/{space_id}/entries`                                             | entries     | person | `spaces/[space_id=id]/entries/`                                                                                                                       |
| POST   | `/kb/spaces/{space_id}/entries/erase`                                       | entries     | person | `spaces/[space_id=id]/entries/ ?/erase`                                                                                                               |
| POST   | `/kb/spaces/{space_id}/entries/move`                                        | entries     | person | `spaces/[space_id=id]/entries/ ?/move`                                                                                                                |
| GET    | `/kb/spaces/entries/choices`                                                | entries     | person | `spaces/entries/choices/+server.ts` (JSON)                                                                                                            |
| GET    | `/kb/spaces/entries/chosen`                                                 | entries     | person | merged: the form's chooser (`LinkPicker.svelte`) has the entry already                                                                                |
| GET    | `/kb/spaces/entries/{entry_id}`                                             | entries     | person | `spaces/entries/[entry_id=id]/`                                                                                                                       |
| GET    | `/kb/spaces/entries/{entry_id}/files`                                       | entries     | person | merged: `spaces/entries/[entry_id=id]/` reloads itself while files are on their way                                                                   |
| GET    | `/kb/spaces/entries/{entry_id}/history`                                     | entries     | person | `spaces/entries/[entry_id=id]/history/+server.ts` (JSON, when opened)                                                                                 |
| POST   | `/kb/spaces/entries/{entry_id}/files`                                       | entries     | person | `spaces/entries/[entry_id=id]/ ?/files`                                                                                                               |
| POST   | `/kb/spaces/entries/{entry_id}/erase`                                       | entries     | person | `spaces/entries/[entry_id=id]/ ?/erase`                                                                                                               |
| GET    | `/kb/spaces/{space_id}/entries/new`                                         | entries     | person | `spaces/[space_id=id]/entries/new/`                                                                                                                   |
| GET    | `/kb/spaces/entries/{entry_id}/edit`                                        | entries     | person | `spaces/entries/[entry_id=id]/edit/`                                                                                                                  |
| POST   | `/kb/spaces/{space_id}/entries`                                             | entries     | person | `spaces/[space_id=id]/entries/new/` (its default action)                                                                                              |
| POST   | `/kb/spaces/entries/{entry_id}`                                             | entries     | person | `spaces/entries/[entry_id=id]/edit/` (its default action)                                                                                             |
| GET    | `/kb/spaces/types`                                                          | entry_types | person | `spaces/types/`                                                                                                                                       |
| GET    | `/kb/spaces/types/new`                                                      | entry_types | person | `spaces/types/new/`                                                                                                                                   |
| GET    | `/kb/spaces/types/{type_id}`                                                | entry_types | person | `spaces/types/[type_id=id]/`                                                                                                                          |
| POST   | `/kb/spaces/types`                                                          | entry_types | person | `spaces/types/new/`, `spaces/types/[type_id=id]/` (their default action; in a browser the form's buttons change it there)                             |
| POST   | `/kb/spaces/types/{type_id}/remove`                                         | entry_types | person | `spaces/types/ ?/remove`                                                                                                                              |
| GET    | `/kb/spaces/{space_id}/types`                                               | entry_types | person | `spaces/[space_id=id]/types/`                                                                                                                         |
| GET    | `/kb/spaces/{space_id}/types/new`                                           | entry_types | person | `spaces/[space_id=id]/types/new/`                                                                                                                     |
| GET    | `/kb/spaces/{space_id}/types/{type_id}`                                     | entry_types | person | `spaces/[space_id=id]/types/[type_id=id]/`                                                                                                            |
| POST   | `/kb/spaces/{space_id}/types`                                               | entry_types | person | `spaces/[space_id=id]/types/new/`, `spaces/[space_id=id]/types/[type_id=id]/` (their default action; in a browser the form's buttons change it there) |
| POST   | `/kb/spaces/{space_id}/types/{type_id}/remove`                              | entry_types | person | `spaces/[space_id=id]/types/ ?/remove`                                                                                                                |
| GET    | `/kb/spaces`                                                                | spaces      | person | `spaces/`                                                                                                                                             |
| GET    | `/kb/spaces/add-organisation`                                               | spaces      | person | `spaces/add-organisation/`                                                                                                                            |
| POST   | `/kb/spaces/add-organisation`                                               | spaces      | person | `spaces/add-organisation/` (its default action)                                                                                                       |
| GET    | `/kb/spaces/search`                                                         | spaces      | person | `spaces/search/`                                                                                                                                      |
| GET    | `/kb/spaces/documents/{document_id}`                                        | spaces      | person | `spaces/documents/[document_id=id]/`                                                                                                                  |
| POST   | `/kb/spaces/documents/{document_id}/suggestions/{suggestion_id}/{decision}` | spaces      | person | `spaces/documents/[document_id=id]/ ?/decide`                                                                                                         |
| GET    | `/kb/spaces/documents/{document_id}/{kind}`                                 | spaces      | person | `spaces/documents/[document_id=id]/[kind=download]/+server.ts`                                                                                        |
| POST   | `/kb/spaces/documents/{document_id}/extract`                                | spaces      | person | `spaces/documents/[document_id=id]/ ?/extract`                                                                                                        |
| POST   | `/kb/spaces/documents/{document_id}/erase`                                  | spaces      | person | `spaces/documents/[document_id=id]/ ?/erase`                                                                                                          |
| GET    | `/kb/spaces/{space_id}`                                                     | spaces      | person | `spaces/[space_id=id]/`                                                                                                                               |
| GET    | `/kb/spaces/{space_id}/documents`                                           | spaces      | person | `spaces/[space_id=id]/documents/`                                                                                                                     |
| GET    | `/kb/spaces/{space_id}/documents/table`                                     | spaces      | person | merged: `spaces/[space_id=id]/documents/` reloads itself while documents are read                                                                     |
| POST   | `/kb/spaces/{space_id}/workspaces`                                          | spaces      | person | `spaces/ ?/workspace` (it goes on to its members page, 3a)                                                                                            |
| GET    | `/kb/spaces/{space_id}/settings`                                            | spaces      | person | `spaces/[space_id=id]/settings/`                                                                                                                      |
| POST   | `/kb/spaces/{space_id}/rename`                                              | spaces      | person | `spaces/[space_id=id]/settings/ ?/rename`                                                                                                             |
| POST   | `/kb/spaces/{space_id}/remove`                                              | spaces      | person | `spaces/[space_id=id]/settings/ ?/remove`                                                                                                             |

## Phase 3: sharing, publishing and members

| Method | Path                                                            | Router        | Gate   | New UI                                                                                                                                                                                                |
| ------ | --------------------------------------------------------------- | ------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/kb/users`                                                     | members       | admin  | `users/` (Python's former local accounts, offered for invitation, are not ported: Phase 7)                                                                                                            |
| POST   | `/kb/users/invite`                                              | members       | admin  | `users/` `?/invite`                                                                                                                                                                                   |
| POST   | `/kb/users/{principal}/role`                                    | members       | admin  | `users/` `?/role`                                                                                                                                                                                     |
| POST   | `/kb/users/{principal}/remove`                                  | members       | admin  | `users/` `?/remove`                                                                                                                                                                                   |
| POST   | `/kb/users/invitations/{invitation}/revoke`                     | members       | admin  | `users/` `?/revoke`                                                                                                                                                                                   |
| POST   | `/kb/users/invitations/{invitation}/resend`                     | members       | admin  | `users/` `?/resend`                                                                                                                                                                                   |
| GET    | `/kb/spaces/{space_id}/members`                                 | space_members | person | `spaces/[space_id=id]/members/`                                                                                                                                                                       |
| POST   | `/kb/spaces/{space_id}/members/invite`                          | space_members | person | `spaces/[space_id=id]/members/` `?/invite`                                                                                                                                                            |
| POST   | `/kb/spaces/{space_id}/members/{principal}/role`                | space_members | person | `spaces/[space_id=id]/members/` `?/role`                                                                                                                                                              |
| POST   | `/kb/spaces/{space_id}/members/become-curator`                  | space_members | person | `spaces/[space_id=id]/members/` `?/becomeCurator`                                                                                                                                                     |
| POST   | `/kb/spaces/{space_id}/members/{principal}/remove`              | space_members | person | `spaces/[space_id=id]/members/` `?/remove`                                                                                                                                                            |
| POST   | `/kb/spaces/{space_id}/members/invitations/{invitation}/{what}` | space_members | person | `spaces/[space_id=id]/members/` `?/revoke`, `?/resend` (any other `what` is no action: 404)                                                                                                           |
| GET    | `/kb/spaces/{space_id}/published`                               | publishing    | person | `spaces/[space_id=id]/published/`                                                                                                                                                                     |
| GET    | `/kb/spaces/{space_id}/published/new`                           | publishing    | person | `spaces/[space_id=id]/published/new/`                                                                                                                                                                 |
| GET    | `/kb/spaces/publications/{publication_id}`                      | publishing    | person | `spaces/publications/[publication_id=id]/`                                                                                                                                                            |
| GET    | `/kb/spaces/publications/{publication_id}/edit`                 | publishing    | person | `spaces/publications/[publication_id=id]/edit/`                                                                                                                                                       |
| POST   | `/kb/spaces/{space_id}/published/preview`                       | publishing    | person | `spaces/[space_id=id]/published/preview/+server.ts` (JSON; the form's load gives the first)                                                                                                           |
| POST   | `/kb/spaces/{space_id}/published`                               | publishing    | person | `spaces/[space_id=id]/published/new/ ?/save`; with an id, `spaces/publications/[publication_id=id]/edit/ ?/save` (the id from the address)                                                            |
| POST   | `/kb/spaces/publications/{publication_id}/end`                  | publishing    | person | `spaces/publications/[publication_id=id]/ ?/end`                                                                                                                                                      |
| GET    | `/kb/spaces/{space_id}/agents`                                  | publishing    | person | `spaces/[space_id=id]/agents/`                                                                                                                                                                        |
| POST   | `/kb/spaces/{space_id}/agents`                                  | publishing    | person | `spaces/[space_id=id]/agents/ ?/switch`                                                                                                                                                               |
| POST   | `/kb/spaces/publications/{publication_id}/items`                | publishing    | person | `spaces/publications/[publication_id=id]/ ?/items` (posted from an entry's and a document's pages)                                                                                                    |
| POST   | `/kb/spaces/entries/{entry_id}/seen`                            | publishing    | person | `spaces/entries/[entry_id=id]/ ?/seen` (2c: its button is on the entry page)                                                                                                                          |
| GET    | `/kb/spaces/entries/{source_id}/share`                          | sharing       | person | `spaces/entries/[entry_id=id]/share/`                                                                                                                                                                 |
| GET    | `/kb/spaces/documents/{source_id}/share`                        | sharing       | person | `spaces/documents/[document_id=id]/share/` (a document without a title is named by its name, where Python showed a blank)                                                                             |
| POST   | `/kb/spaces/{kind}/{source_id}/share`                           | sharing       | person | each share page's default action (the same address); another `kind` is no route: 404                                                                                                                  |
| POST   | `/kb/spaces/proposals/{proposal_id}/withdraw`                   | sharing       | person | `spaces/proposals/[proposal_id=id]/ ?/withdraw` (posted from an entry's and a document's pages and Review; a `to` that is no id is refused before anything is withdrawn, where Python withdrew first) |
| GET    | `/kb/spaces/review`                                             | sharing       | person | `spaces/review/`                                                                                                                                                                                      |
| GET    | `/kb/spaces/proposals/{proposal_id}`                            | sharing       | person | `spaces/proposals/[proposal_id=id]/` (`?type=`, `?into=`)                                                                                                                                             |
| GET    | `/kb/spaces/proposals/{proposal_id}/files/{document_id}`        | sharing       | person | `spaces/proposals/[proposal_id=id]/files/[document_id=id]/+server.ts`                                                                                                                                 |
| POST   | `/kb/spaces/proposals/{proposal_id}/approve`                    | sharing       | person | `spaces/proposals/[proposal_id=id]/ ?/approve` (a 409 or 422 comes back with the proposal asked for again, for the form's type and entry)                                                             |
| POST   | `/kb/spaces/proposals/{proposal_id}/decline`                    | sharing       | person | `spaces/proposals/[proposal_id=id]/ ?/decline`                                                                                                                                                        |
| POST   | `/kb/spaces/entries/{entry_id}/erase-everywhere`                | sharing       | person | `spaces/entries/[entry_id=id]/ ?/erase-everywhere` (on the entry page, for an organisation's curators)                                                                                                |
| POST   | `/kb/spaces/notices/read`                                       | sharing       | person | `spaces/ ?/noticesRead` (2b: the notices are on all spaces)                                                                                                                                           |
| GET    | `/kb/spaces/{space_id}/leavers`                                 | sharing       | person | `spaces/[space_id=id]/leavers/`                                                                                                                                                                       |
| GET    | `/kb/spaces/leavers/{space_id}`                                 | sharing       | person | `spaces/leavers/[leaver_id=id]/`                                                                                                                                                                      |
| POST   | `/kb/spaces/leavers/{space_id}`                                 | sharing       | person | `spaces/leavers/[leaver_id=id]/` default action (the same address)                                                                                                                                    |

## Phase 4: shared knowledge (the pipeline)

| Method | Path                                                     | Router   | Gate        | New UI |
| ------ | -------------------------------------------------------- | -------- | ----------- | ------ |
| GET    | `/kb/pipeline/ingest`                                    | ingest   | person      |        |
| GET    | `/kb/pipeline/documents`                                 | ingest   | person      |        |
| GET    | `/kb/pipeline/documents/spaces`                          | ingest   | person      |        |
| GET    | `/kb/pipeline/`                                          | pipeline | write       |        |
| POST   | `/kb/pipeline/settings/security`                         | pipeline | write-admin |        |
| POST   | `/kb/pipeline/settings/converter`                        | pipeline | write-admin |        |
| POST   | `/kb/pipeline/settings/language`                         | pipeline | write       |        |
| POST   | `/kb/pipeline/settings/collection`                       | pipeline | write       |        |
| POST   | `/kb/pipeline/settings/project`                          | pipeline | write       |        |
| GET    | `/kb/pipeline/projects`                                  | pipeline | write       |        |
| GET    | `/kb/pipeline/projects/new`                              | pipeline | write       |        |
| GET    | `/kb/pipeline/projects/{slug}/edit`                      | pipeline | write       |        |
| POST   | `/kb/pipeline/projects`                                  | pipeline | write       |        |
| POST   | `/kb/pipeline/projects/{slug}/activate`                  | pipeline | write       |        |
| POST   | `/kb/pipeline/projects/{slug}/edit`                      | pipeline | write       |        |
| POST   | `/kb/pipeline/projects/{slug}/delete`                    | pipeline | write-admin |        |
| GET    | `/kb/pipeline/documents/{doc_id}`                        | pipeline | write       |        |
| GET    | `/kb/pipeline/documents/{doc_id}/download/original`      | pipeline | write       |        |
| GET    | `/kb/pipeline/documents/{doc_id}/download/markdown`      | pipeline | write       |        |
| DELETE | `/kb/pipeline/documents/{doc_id}`                        | pipeline | write       |        |
| POST   | `/kb/pipeline/documents/delete-bulk`                     | pipeline | write       |        |
| POST   | `/kb/pipeline/ingest`                                    | pipeline | write       |        |
| POST   | `/kb/pipeline/ingest/urls`                               | pipeline | write       |        |
| GET    | `/kb/pipeline/query`                                     | pipeline | write       |        |
| POST   | `/kb/pipeline/query`                                     | pipeline | write       |        |
| POST   | `/kb/pipeline/reindex/{doc_id}`                          | pipeline | write       |        |
| POST   | `/kb/pipeline/rebuild`                                   | pipeline | write       |        |
| POST   | `/kb/pipeline/dropzone/scan`                             | pipeline | write       |        |
| POST   | `/kb/pipeline/watch`                                     | pipeline | write       |        |
| GET    | `/kb/pipeline/jobs/{job_id}`                             | pipeline | write       |        |
| GET    | `/kb/pipeline/jobs/{job_id}/view`                        | pipeline | write       |        |
| GET    | `/kb/pipeline/projects/{slug}/view`                      | pipeline | write       |        |
| GET    | `/kb/pipeline/jobs`                                      | pipeline | write       |        |
| POST   | `/kb/pipeline/jobs/{job_id}/restart`                     | pipeline | write       |        |
| POST   | `/kb/pipeline/jobs/{job_id}/delete`                      | pipeline | write       |        |
| GET    | `/kb/pipeline/export`                                    | pipeline | write       |        |
| GET    | `/kb/pipeline/export/sources`                            | pipeline | write       |        |
| GET    | `/kb/pipeline/export/sources/csv`                        | pipeline | write       |        |
| POST   | `/kb/pipeline/projects/{slug}/regenerate-from-vector-db` | pipeline | write       |        |
| POST   | `/kb/pipeline/projects/{slug}/convert-without-index`     | pipeline | write       |        |
| POST   | `/kb/spaces/{space_id}/files`                            | ingest   | person      |        |
| POST   | `/kb/spaces/{space_id}/pages`                            | ingest   | person      |        |

## Phase 5: AI admin

| Method | Path                                                   | Router   | Gate        | New UI |
| ------ | ------------------------------------------------------ | -------- | ----------- | ------ |
| GET    | `/kb/pipeline/ai-management`                           | pipeline | write-admin |        |
| GET    | `/kb/pipeline/settings/llm-config`                     | pipeline | write-admin |        |
| POST   | `/kb/pipeline/settings/llm-config`                     | pipeline | write-admin |        |
| POST   | `/kb/pipeline/ai/ping`                                 | pipeline | write-admin |        |
| POST   | `/kb/pipeline/ai/gateway/config`                       | pipeline | write-admin |        |
| POST   | `/kb/pipeline/ai/gateway/config/reset`                 | pipeline | write-admin |        |
| POST   | `/kb/pipeline/settings/llm-prompts/{prompt_id}`        | pipeline | write-admin |        |
| GET    | `/kb/pipeline/usage/summary`                           | pipeline | write-admin |        |
| GET    | `/kb/pipeline/ai-interactions`                         | pipeline | write-admin |        |
| GET    | `/kb/pipeline/ai-interactions/detail/{interaction_id}` | pipeline | write-admin |        |
| GET    | `/kb/broker`                                           | broker   | admin       |        |
| GET    | `/kb/broker/overview`                                  | broker   | admin       |        |
| GET    | `/kb/broker/catalogue`                                 | broker   | admin       |        |
| GET    | `/kb/broker/search`                                    | broker   | admin       |        |
| POST   | `/kb/broker/config`                                    | broker   | admin       |        |
| POST   | `/kb/broker/config/reset`                              | broker   | admin       |        |
| POST   | `/kb/broker/test`                                      | broker   | admin       |        |
| GET    | `/kb/activity`                                         | activity | admin       |        |
| GET    | `/kb/activity/of-call/{interaction_id}`                | activity | admin       |        |
| GET    | `/kb/activity/runs/{run_id}`                           | activity | admin       |        |
| GET    | `/kb/activity/runs/{run_id}/steps/{step_id}`           | activity | admin       |        |
| POST   | `/kb/activity/retention`                               | activity | admin       |        |
| GET    | `/kb/agents`                                           | agents   | admin       |        |
| GET    | `/kb/agents/reader`                                    | agents   | admin       |        |
| GET    | `/kb/agents/reader/versions`                           | agents   | admin       |        |
| GET    | `/kb/agents/reader/test`                               | agents   | admin       |        |
| POST   | `/kb/agents/reader/test`                               | agents   | admin       |        |
| GET    | `/kb/agents/reader/test/result`                        | agents   | admin       |        |
| POST   | `/kb/agents/reader/save`                               | agents   | admin       |        |
| POST   | `/kb/agents/reader/check`                              | agents   | admin       |        |
| POST   | `/kb/agents/reader/assist/{node_id}`                   | agents   | admin       |        |
| POST   | `/kb/agents/reader/publish`                            | agents   | admin       |        |
| POST   | `/kb/agents/reader/deploy-dev`                         | agents   | admin       |        |
| POST   | `/kb/agents/reader/rollback`                           | agents   | admin       |        |
| POST   | `/kb/agents/reader/load`                               | agents   | admin       |        |
| POST   | `/kb/agents/reader/adopt`                              | agents   | admin       |        |

## Phase 6: Qdrant admin

| Method | Path                                                | Router | Gate        | New UI |
| ------ | --------------------------------------------------- | ------ | ----------- | ------ |
| GET    | `/kb/qdrant/`                                       | qdrant | write       |        |
| POST   | `/kb/qdrant/`                                       | qdrant | write       |        |
| GET    | `/kb/qdrant/{collection}`                           | qdrant | write       |        |
| GET    | `/kb/qdrant/{collection}/browse`                    | qdrant | write       |        |
| GET    | `/kb/qdrant/{collection}/points/{point_id}`         | qdrant | write       |        |
| GET    | `/kb/qdrant/{collection}/export`                    | qdrant | write       |        |
| DELETE | `/kb/qdrant/{collection}/points/{point_id}`         | qdrant | write       |        |
| POST   | `/kb/qdrant/{collection}/delete`                    | qdrant | write       |        |
| POST   | `/kb/qdrant/{collection}/search`                    | qdrant | write       |        |
| DELETE | `/kb/qdrant/{collection}`                           | qdrant | write-admin |        |
| POST   | `/kb/qdrant/{collection}/rename`                    | qdrant | write-admin |        |
| POST   | `/kb/qdrant/{collection}/snapshots`                 | qdrant | write       |        |
| DELETE | `/kb/qdrant/{collection}/snapshots/{name}`          | qdrant | write-admin |        |
| GET    | `/kb/qdrant/{collection}/snapshots/{name}/download` | qdrant | write       |        |
| POST   | `/kb/qdrant/{collection}/snapshots/restore`         | qdrant | write-admin |        |

## Phase 7: the switch

| Method | Path           | Router | Gate | New UI                 |
| ------ | -------------- | ------ | ---- | ---------------------- |
| GET    | `/`            | app    | open | Caddy's, at the switch |
| GET    | `/favicon.ico` | app    | open | Caddy's, at the switch |
