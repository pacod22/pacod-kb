# What AI agents read

An AI agent reads what is **published** of the [levels](levels.md). While it works for a person who
allows that, it also reads their **private space**. It reads nothing else, and it only reads: the
knowledge base offers agents no way to change anything.

- [Publishing](#publishing)
- [The shared knowledge base](#the-shared-knowledge-base)
- [Private spaces](#private-spaces)
- [The tools](#the-tools)
- [Connecting agents](#connecting-agents)
- [Announcing on pacod-broker](#announcing-on-pacod-broker)

## Publishing

An organisation and each of its workspaces has a page **Published**. Its curators publish there:

- **everything** in the space, also what is added later, or
- **a part** of it: types of entries, tags, its documents, single entries and documents; and
  single ones that stay out.

The form shows what agents would get before anything is published. An entry's and a document's
page say under **For AI agents** whether it is published, and by what.

| An agent gets | It does not get |
|---|---|
| the fields of an entry that are shown to `agents` | fields for `colleagues` or the `owner` alone, not even that they exist |
| links to entries it gets too | links to others, or their number |
| files and documents that were read successfully | what the security scan holds back, or has not seen yet |
| | private spaces: nothing in them can be published (but see [below](#private-spaces)) |

Unpublishing, like erasing, counts from the next question an agent asks. What it read before, it
has read: that may be in its conversations, and its AI provider has seen it.

## The shared knowledge base

A shared project's space ([levels.md](levels.md#adding-documents-and-the-list-of-them)) has a
page Published too, where kb's `admin`s publish as curators do. What they publish there every
agent of every organisation reads, after what its own levels publish: kb's common knowledge. No
role at pacod-id is needed for it, and none can keep an agent from it. The documents taken in from
the project are published like the others, those added with the security scan skipped
(`--trusted`) or switched off among them: kb does not know them apart, and kb's administrators
decide what is published. In the tools' answers its publications come `from`
"Shared knowledge base / *the project's space*" and are marked `common`. On
[pacod-broker](#announcing-on-pacod-broker) everyone signed in finds them.

## Private spaces

Everyone's private space has a page **AI agents**, with a switch that is off at first. Switched on,
the agents that work for that person read the space too, as if all of it were published to them
alone: the same fields, links and files as in the table above. What comes from there is marked
`private` in the tools' answers.

| An agent asks | It reads |
|---|---|
| for a person whose switch is on | what is published, and that person's private space in the organisations the agent is connected to |
| for a person whose switch is off, or who has left the organisation | what is published |
| for nobody: on a schedule, in the background, or from an application that does not say | what is published |

Only the owner sees and uses the switch; kb-api's audit log keeps when. It goes off when the space
is locked because its owner left.

What an agent has read leaves the space: its AI provider gets it, it stays in the conversation,
which the administrators of that application may be able to read, and in the gateway's records, if
those keep what agents read. kb keeps it too, in its log ([below](#the-tools)). The page says so.

It needs a gateway that says whom an agent works for: [below](#whom-an-agent-works-for).

## The tools

kb-api offers them at `POST /mcp` (the Model Context Protocol, revisions 2026-07-28 and
2025-11-25; no sessions and no streams):

| Tool | Answers |
|---|---|
| `catalogue` | what there is: publications, categories (types of entries) and their fields |
| `search` | what fits a question, by words and by meaning |
| `search_passages` | the vector store's passages nearest in meaning to a text, each with its similarity and what it is of |
| `list` | the entries of a category, filtered and sorted, with their number |
| `get` | one entry in full, or the text of a document |
| `related` | what an entry leads to, what leads to it, and its files |
| `who_to_ask` | people who know about a topic, and why |

`search_passages` searches the vector store alone: documents added with the vector store switched
off are found by `search`, by their words, and not by it.

`who_to_ask` goes by the types whose entries are people: `people: true` in a type's file, or the
switch on its page.

The tools are the same on every installation. Categories and publications are ordinary text
arguments, because a gateway has to approve a tool again when its definition changes.

Each call is kept in kb's log (**Activity** in kb-ui) with what the agent asked, what it was
given, the agent, the person it worked for and how long it took, for `KB_TRACE_RETENTION_DAYS`
(90) days. Only kb's administrators read it ([levels.md](levels.md#how-the-pipeline-keeps-levels-apart)).
Erasing an entry, a document or a space blanks what the log kept of it. kb-api's own log names
the tool, the agent and the outcome, never what was asked or given.

## Connecting agents

Agents reach the tools through [pacod-gw](https://github.com/pacod22/pacod-gw), which
keeps the token and decides which of its callers may use them. An administrator connects one
workspace of the gateway at a time:

1. **An account.** At pacod-id, make a service account, give it the role `kb.agent` at the space,
   and make it a token. The space's page Published says which scope that is.

   | Role at | Reads what is published of |
   |---|---|
   | a workspace | that workspace, and its organisation |
   | an organisation | the organisation; none of its workspaces |

   The role counts at exactly that level. Any other role of the account counts for nothing here.
   Every agent reads the [shared knowledge base](#the-shared-knowledge-base)'s publications too.
2. **A tool server.** At the gateway, register `http://kb-api:8000/mcp` as a tool server
   of the organisation, with the header `authorization` and the prefix `Bearer `, open to the
   workspaces that are to have it. The gateway must be allowed to reach that private address
   (`PGW_TOOL_EGRESS_ALLOW_PRIVATE=kb-api`).
3. **Credentials.** Give the tool server the account's token, as the credential of that workspace.
   Its organisation credential is for the workspaces without one of their own: use an account
   with the role at the organisation, so that none of them sees a workspace's publications.
4. **Approval.** Let the gateway probe the server, and approve its tools. An update of kb that
   changes a tool says so in the changelog; the gateway holds it back until it is approved again.
5. **Bundles.** Make a tool bundle that allows `mcp:<the server's name>/*`, and give it to the
   keys and agents that may use it.

Everyone with such a key reads what is published, whether or not they have a role in kb.

### Whom an agent works for

For [private spaces](#private-spaces) kb-api has to know which person an agent works for. An
application that signs people in with the same pacod-id, such as pacod-ap, tells the gateway with
each call; the gateway makes sure, and tells kb-api in a statement it signs. To set that up:

1. **kb-api** gets the gateway's address, where it reads the key the statements are signed with:
   `KB_GATEWAY_URL`, for example `http://pacod-gw:8080`. Without it, statements count for nothing.
   If the tool server is registered by another address than `http://kb-api:8000/mcp`, `KB_TOOLS_URL`
   is that address, to the letter.
2. **The tool server** at the gateway gets the setting `identify_users`.
3. **The key** the application calls the gateway with gets `user_token_audiences`: the audience of
   the tokens the application holds, `pacod-api` for pacod-ap.
4. **The application** is told to send them: `GATEWAY_USER_TOKENS=true` for pacod-ap.

The gateway's runbook says what it checks (section 21.5). A statement counts only for the address in
it, for a minute, and with the service account's token it was made for. One that does not hold is
refused, with 403; an agent that comes without one gets what is published.

## Announcing on pacod-broker

With these three set, kb-api announces on [pacod-broker](https://github.com/pacod22/pacod-broker)
what is published, so that people and agents can find it:

| Variable | Holds |
|---|---|
| `KB_ANNOUNCE_URL` | the broker, for example `http://pacod-broker:8060` |
| `KB_ANNOUNCE_TOKEN` | the token of a service account with the role `broker.provider` at the platform |
| `KB_MCP_URL` | where agents reach the tools: the gateway's public address, ending in `/mcp` |

For each organisation that publishes something there is one `mcp_server`, the tools, and one
`dataset` for each publication, with its title, its summary and the categories that are in it.
Entries and documents are never named. Only that organisation's accounts find them at the broker:
those whose role there, such as `broker.consumer`, is at the organisation. Administrators of the
broker see all of them. What kb's administrators publish of the
[shared knowledge base](#the-shared-knowledge-base) has an `mcp_server` and datasets of its own,
titled "Shared knowledge base", with the visibility `platform`: every agent reads it, so everyone
signed in at the broker finds it.

Finding something on the broker connects no agent. What is announced says where the gateway is;
whoever runs that connects agents.

The page Published says whether the broker has a publication, and why not if it refuses one. What
is announced is renewed every 40 seconds and is gone two minutes after kb-api is.
