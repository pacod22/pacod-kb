# What AI agents read

An AI agent reads what is **published** of the [levels](levels.md), and nothing else. It reads:
the knowledge base offers agents no way to change anything.

- [Publishing](#publishing)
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
| | private spaces: nothing in them can be published |

Unpublishing, like erasing, counts from the next question an agent asks. What it read before, it
has read: that may be in its conversations, and its AI provider has seen it.

## The tools

kb-api offers them at `POST /mcp` (the Model Context Protocol, revisions 2026-07-28 and
2025-11-25; no sessions and no streams):

| Tool | Answers |
|---|---|
| `catalogue` | what there is: publications, categories (types of entries) and their fields |
| `search` | what fits a question, by words and by meaning |
| `list` | the entries of a category, filtered and sorted, with their number |
| `get` | one entry in full, or the text of a document |
| `related` | what an entry leads to, what leads to it, and its files |
| `who_to_ask` | people who know about a topic, and why |

`who_to_ask` goes by the types whose entries are people: `people: true` in a type's file, or the
switch on its page.

The tools are the same on every installation. Categories and publications are ordinary text
arguments, because a gateway has to approve a tool again when its definition changes.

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
broker see all of them.

Finding something on the broker connects no agent. What is announced says where the gateway is;
whoever runs that connects agents.

The page Published says whether the broker has a publication, and why not if it refuses one. What
is announced is renewed every 40 seconds and is gone two minutes after kb-api is.
