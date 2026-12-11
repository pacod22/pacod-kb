# Entries

Besides documents, a space of the [levels](levels.md) holds **entries**: suppliers, machines,
meetings, whatever an installation keeps track of. Each entry has a **type**, which says what
its fields are.

An entry is in one space, and whoever may read or change that space may read or change it. It can
lead to other entries and have files, and it keeps its history.

## Types

A type is there in the space where it was made; one made in an organisation is there in its
workspaces and private spaces too. One from the installation's folder is there everywhere.

| Made | By | For |
|---|---|---|
| on screen: a space, then **Types** | an organisation's or workspace's curators; everyone in their private space | that space, and what is in it |
| in the folder of types | whoever runs the installation | every space |

### The folder

`KB_TYPES` in `.env` names a directory with one YAML file per type. kb-api reads it when it
starts, in the order of the files' names:

```yaml
# 10-suppliers.yaml
key: suppliers             # its name for good; links lead to it by this
name: Supplier             # of one
plural: Suppliers          # of many
icon: truck
about: Whom we buy from.
title_label: Company       # what an entry's title is called; "Title" if left out
views: [cards, table]      # the first is shown at first
fields:
  - {key: city, label: City, kind: text, required: true, in_lists: true}
  - {key: rating, label: Rating, kind: choice, choices: [Good, Fair, Poor], in_lists: true}
  - {key: contact, label: Contact, kind: link, to: [people]}
  - {key: terms, label: Terms, kind: text, long: true, shown_to: colleagues}
  - {key: thoughts, label: My thoughts, kind: text, shown_to: owner}
```

A file that is wrong is named in kb-api's log, with the reason; the type then stays as it was.
When a file is taken away, its type is **retired**: entries of it stay, new ones cannot be made,
and it is back with the file. The files must be readable for everyone (kb-api runs as uid 10001).

### Fields

| `kind` | Holds | Also |
|---|---|---|
| `text` | a line of up to 500 characters | `long: true`: several, up to 50,000 |
| `number` | a whole or decimal number | |
| `date` | a day | |
| `choice` | one of its `choices` | |
| `yes_no` | yes or no | |
| `link` | up to 100 other entries | `to`: the keys of the types it may lead to; left out, any |
| `web`, `email`, `phone` | a web address, an email address, a phone number | |
| `money` | an amount and its currency | |
| `tags` | up to 30 words or short phrases | |
| `file` | files, converted as any document is | |

Every field can also have:

- `required: true` (not for files and yes or no)
- `hint`: what the form says under it
- `in_lists: true`: lists show it. If no field of a type has this, they show the first few.
- `hidden: true`: no longer used; what it holds is kept, and found by nobody
- `shown_to`: who sees it
  - `agents` (the default): everyone who can read the entry, and AI agents
  - `colleagues`: everyone who can read the entry, but no agent
  - `owner`: the field is there in private spaces only

### What cannot change

What entries hold is never lost by a change to their type:

- A field that holds something can be hidden, but not removed, and its kind stays. On screen that
  is so for every field once it has been saved.
- A field that was for colleagues or agents and holds something cannot become the owner's alone.
- A type with entries can be retired, but not removed.

## Finding entries

- **A type's list** can be searched, filtered (by choice, yes or no, and tag) and sorted.
- **Search** goes through every space its user can read, in two ways: entries that have all the
  words, then entries and documents that are close in meaning. For the second, each entry is
  also kept in the pipeline as a short document, which may take some seconds after a change.
  Agents can be given that document, so it has only the fields shown to `agents`. A `colleagues`
  or `owner` field is found by its words alone. Linked entries and files are not in it either;
  files are documents of their own.
- The **security scan** reads entries as it does documents. One that looks like spam, or like
  text meant to mislead an AI, is held back from the search by meaning and from agents; its page
  says so.

## Links

A link is seen only by those who can read both entries. When someone else changes the entry, the
links they cannot see stay.

## Changing and erasing

- Saving an entry that someone else has changed meanwhile shows what they changed and asks again.
- The history shows who changed what. Changes to what its reader cannot see are left out.
- Erasing an entry erases its files, its history and the links to it, in both databases and in
  the search. That cannot be undone.
