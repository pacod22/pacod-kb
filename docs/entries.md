# Entries

Besides documents, a space of the [levels](levels.md) holds **entries**: suppliers, machines,
meetings, whatever an installation keeps track of. Each entry has a **type**, which says what
its fields are.

An entry is in one space, and whoever may read or change that space may read or change it. It can
lead to other entries and have files, and it keeps its history.

## Types

A type is there in the space where it was made; one made in an organisation is there in its
workspaces and private spaces too. The installation's are there everywhere: those of its folder,
and those made for it on screen.

| Made | By | For |
|---|---|---|
| on screen: a space, then **Types** | an organisation's or workspace's curators; everyone in their private space | that space, and what is in it |
| on screen: **Spaces**, then **Types of entries** | pacod-id's administrators | every space |
| in the folder of types | whoever runs the installation | every space |

### The folder

`KB_TYPES` in `.env` names a directory with one YAML file per type. kb-api reads it when it
starts, in the order of the files' names, with numbers in them read as numbers (`9-…` before
`10-…`, `90-…` before `100-…`):

```yaml
# 10-suppliers.yaml
key: suppliers             # its name for good; links lead to it by this
name: Supplier             # of one
plural: Suppliers          # of many
icon: truck
about: Whom we buy from.
title_label: Company       # what an entry's title is called; "Title" if left out
people: false              # true: its entries are people, whom agents can name to be asked
views: [cards, table]      # the first is shown at first; see Views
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

### Made and changed on screen

pacod-id's administrators can also make types for every space, and change and remove the
folder's, on screen: under **Spaces**, then **Types of entries**. What then happens to the files
depends on `KB_TYPES_MODE` in `.env`.

#### The files are written (`KB_TYPES_MODE=rw`)

kb-api mounts the folder so that it can write in it, and writes there what is done on screen:

- A new type gets a file after the others: a number ten more than the highest, and its key, such
  as `100-suppliers.yaml`.
- A changed type gets its file anew, one written by hand too. It is written as the example
  above, so that it says the same in as few lines as can be; comments in it are lost.
- A removed type loses its file. Its entries stay, and it is back with the file.

The types then follow their files as before. kb-api writes a file only once the change is kept,
replaces it whole, and reads it back first: it must say what the type says. A file is written as
whoever kb-api runs as (uid 10001), who must therefore be able to write in the folder; kb-api's
log says at start whether it can. New and changed files are changes to the folder, to be kept
wherever the folder is kept, such as in git.

A file that cannot be written, or a folder with a file kb-api cannot read (it may be the type's),
leaves the type to the screen, as below. The page says so, and kb-api's log says why. The next
change on screen that can be written makes it follow its file again.

#### The screen takes over (`KB_TYPES_MODE` left out, or `ro`)

The folder is mounted read-only. Once a type has been changed or removed on screen, kb-api no
longer applies its file, and says so in its log at each start:

- The type stays as the screen left it, and is not retired when its file goes.
- A type removed on screen stays retired, with its file or without it. Its entries stay.
- A file with the key of a type made on screen is left out in the same way.
- Files still add the types kb-api does not have yet. Those made on screen come after them.

The page says of each type whether it still follows its file. To have kb-api follow a file again,
set `on_screen` to false for its type in the table `entry_types` of kb-api's database (its id is
`std_` and the key), and restart kb-api. That is for a type that came from a file only: one made
on screen has none, and would be retired.

### Fields

| `kind` | Holds | Also |
|---|---|---|
| `text` | a line of up to 500 characters | `long: true`: several, up to 50,000 |
| `number` | a whole or decimal number | |
| `date` | a day | |
| `choice` | one of its `choices` | |
| `yes_no` | yes or no | |
| `link` | up to 100 other entries | `to`: the keys of the types it may lead to; left out, any |
| `web`, `email`, `phone` | a web address, an email address, a phone number | a web address with `watched: true`: the [page is looked at](#watched-pages) |
| `money` | an amount and its currency | |
| `tags` | up to 30 words or short phrases | |
| `file` | files, converted as any document is | |

Every field can also have:

- `required: true` (not for files and yes or no)
- `hint`: what the form says under it
- `in_lists: true`: lists show it. If no field of a type has this, they show the first few.
- `hidden: true`: no longer used; what it holds is kept, and found by nobody
- `shown_to`: who sees it
  - `agents` (the default): everyone who can read the entry, and [AI agents](agents.md), once the
    entry is published
  - `colleagues`: everyone who can read the entry, but no agent
  - `owner`: the field is there in private spaces only

### Views

`views` names the ways a list of the type's entries can be shown:

| View | Shows | Needs |
|---|---|---|
| `table`, `cards` | one entry per line, or per card | |
| `board` | a column for each choice of a field; a card that is moved to another one gets that choice | a `choice` field |
| `calendar` | a month | a `date` field |
| `timeline` | bars from the first to the last day; without a last day, the entries month by month | a `date` field |
| `glossary` | the entries by their first letter, with the first of their long texts | |
| `graph` | the entries and what they lead to, under Explore | |

One that needs a field the type does not have is left out. Three more settings say which fields
the views go by:

```yaml
board_by: rating           # the columns of a board; left out, the first choice field
starts: from               # the day of calendars and timelines; left out, the first date field
ends: until                # the last day, for what takes several; left out, there is none
```

### What cannot change

What entries hold is never lost by a change to their type:

- A field that holds something can be hidden, but not removed, and its kind stays. On screen that
  is so for every field once it has been saved.
- A field that was for colleagues or agents and holds something cannot become the owner's alone.
  On a type of the installation, no such field can, whatever it holds: pacod-id's administrators
  see nothing of what entries hold.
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

## Importing

A type's list has **Import**, for whoever may add entries there: it takes in a CSV file that a
spreadsheet or an address book exported, of up to 2,000 rows. The first line names the columns.
The page guesses which field each column goes to, shows what would be added or changed and what
would be left out, and does nothing until told to.

- **The title** can come from several columns, such as a first and a last name.
- **What is there already**: an entry of the type with the same title, in the same space. If both
  have an email address, it must be the same too. Such an entry stays as it is, or gets what the
  file says; what the file does not say stays.
- **What cannot be read is left out**, and listed with its line in the file. A row is left out if
  it has no title or lacks a field that is required.
- **Dates** can be written like 2026-03-31, 31.3.2026 or 31 March 2026. For 3/4/2026 the rest of
  the column decides whether the day or the month comes first; if it does not say, the date is
  left out. So is a number like 1,250, which is one thing in London and another in Berlin.
- **Links** are the titles of other entries, with semicolons between them.
- Files are not imported, nor, into a shared space, fields for the owner alone.

## Reading documents for entries

**Ingest**, with a space as **Where** (a space's **Documents** tab opens it so, with **Add
documents**), adds files, or a folder with everything in it, in one of two modes:

- **Basic**: each file is converted to Markdown and kept for searches. Nothing else happens.
- **Advanced**: the same, and then **the reader**, an AI agent, reads the file for entries of the
  space's types: the people it names, the projects, tenders and whatever else the types are
  for, with everything it says of them, and how they are related. A document that is there
  already can be read so later, from its page (**Read for entries**, then **Read it again for
  entries**), by whoever may change it. An entry's own files are not read for entries.

A file's folders, as the browser gives them for a picked folder, are kept with it: two files of
the same name in different folders are two documents. The reader is told the file's name and its
folders too, and may take what they say ("Clients/ACME/Tender 2026-03.pdf").

### How the reader works

The reader is not a fixed sequence of steps. It is given a goal (record everything the document
says as entries of the space's types, completing what the knowledge base has, with every relation
it states), a set of tools, and rules it works under, and it decides itself, turn after turn,
what to do next: what the document is and how to read it, whom and what to look up, whether a
person it names is one the knowledge base has, which relation goes in which field, when to ask
for a second opinion, and when it is done. A short e-mail takes a few turns; long meeting notes
take a plan, a lookup for each person, a check and a second opinion.

What it is given at the start:

- the file's name and folders;
- the space's types, without those no longer offered, with the fields that this kind of space
  shows, files left out, and for each type which link fields of other types lead to it;
- the document's Markdown, its first 30,000 characters; it reads on in parts as it needs. For a
  PDF with almost no text, the PDF itself.

Its tools:

- **read_document** and **find_in_document**: a part of the document, or the passages that hold
  some words;
- **find_entries** and **get_entry**: entries by their words and by meaning, and an entry's
  values, its links and what links to it;
- **search_passages**, off unless a version of the reader switches it on (Agents → Reader,
  "Searching documents by meaning"): the vector store's passages nearest in meaning to a text, of
  the other documents and the entries in the spaces below, each with its similarity;
- **put_entry**, **link** and **drop**: stage an entry with its values, each with the words of the
  document it took it from, stage a relation, or take one back. Each answers at once what saving
  would do (make it, complete one there, find it the same, see a value that differs);
- **check**: what saving would refuse or leave out (a date that cannot be read, a choice that is
  not offered, a link to nothing, a required field that is missing), known exactly because it is
  the same code that saves, and the values whose words are not in the document;
- **second_opinion**: another call to a model compares what is staged with the document: values
  that are wrong, missing or not in it, entries or relations that are missing;
- **finish**: it is done.

**What it is told.** Besides the goal and the tools, its instructions say how to read. It looks up
each person, organisation or project before staging one. It also looks up everyone named only in
part (a first name, initials, "Sam from finance"). When a known entry is likely one of them, it
stages that entry, and a person decides. Someone named only in part whom nothing fits, and whom
the document gives no way to reach, is named in the reading's summary, not made an entry. It
records what the document itself is when a type fits: meeting notes as an event, with its date
and who took part. A person's role is the position they hold. What they do in the matter is
recorded as a relation (a project's team, a meeting's attendees), and the subject they work in as
their expertise. A date is written only when the document gives its day: a year or a month alone
leaves the field empty. Topics and tags are those the document names, each in one form. Of an
entry the knowledge base has, it gives what the document adds or says otherwise, even when that
leaves a person to decide. The second opinion checks the same. Both texts can be changed in the
Agent editor, or in AI Management while the published version does not set them.

**Where it looks.** It finds and reads only entries the person who had the document read may
read, in the document's space and the spaces above it: from a private space, its organisation
and the workspaces the person reads; from a workspace, its organisation; from an organisation,
the organisation alone. It never sees someone else's private space, nor a workspace beside the
document's. Of an entry it sees only the fields shown to agents: it may write an email address
the document gives, but is never shown one a field for colleagues holds. Matching by email
address is kb's, not the model's. With **search_passages** on it also reads passages of the
other documents of these spaces: never the document it reads, of an entry's files only those of a
field shown to agents, of a private space's documents only those its owner had read in Advanced
mode (which went to the AI provider already), and nothing the security scan holds back. What
those documents say then goes to the AI provider too.

**Nothing is saved until it finishes.** What it stages is kept apart, then saved in one go.
**finish** is refused once while something staged cannot be saved, and once while a second opinion
the reader's version asks for is missing (by default, when a decision is unsure); after that it
saves what passes.

### What is saved, and what a person decides

Every decision of the reader carries how sure it is, from 0 to 1, and why: an entry and its type,
whether it is one the knowledge base has, each relation. From 0.8 on it is saved; from 0.4 up to
0.8 a person decides; below 0.4 it is only reported. The reader's version can move both
thresholds.

Which entry a staged one is:

1. The one the reader names as the same, with its reasons, when it is sure enough; less sure, a
   person decides.
2. Else one of its type in the document's space with the same email address, then one with the
   same title.
3. Else one of its type in a space above with that address or title, if there is just one: it is
   **linked to and left as it is**. Nothing is copied into the document's space. If several could
   be it, the reader is told to name the one.
4. Else a new entry, in the document's space, in the name of whoever added the file, as if they
   had typed it.

An entry the document's space has already gets what it lacks: its empty fields are filled in,
**tags are added** to its own (not one it has in another form, a plural or in capitals: link
budget and Link budgets are one; at most 30, the rest are reported), and links are added. **A
value other than its own is never written over**: a person decides. What is new about an entry of
a space above is a person's decision too. **Fields are read as Import reads them**
([Importing](#importing)): dates in many forms, sums with their currency, choices, yes and no.
Values and relations are saved only with their words found in the document, the file's name or its
folders.

What a person decides waits on the document's page under **Waiting for you**: a value that
differs from an entry's, an entry or a relation the reader was not sure enough of, a staged entry
that may be one the knowledge base has. Each comes with the document's words, how sure the reader
was and why. **Accept** saves it as a change by whoever accepts, with their rights at that moment;
a value is not accepted over one changed meanwhile. **Decline** leaves it. For a possible match,
the choice is "The same" (the known entry is completed) or "Not the same" (a new one is made). An
entry's page says when something about it waits, and where. Only those who may read the entry
see it; only those who may change the document's space decide. Erasing the document takes what
waits with it.

### The report, the budget and errors

The document's page then says what the reader made of it and how it went about it: what became
of each entry (made, completed, there already, linked to in a space above, waiting for a
decision, not saved, and why), the relations, the values left out, what the second opinion found,
and the turns, the tool calls, the model, the tokens (those from the prompt cache too) and the
cost. An entry's page names the documents it was found in. Reading a document again keeps the
entries; its report replaces the last one. Erasing it keeps them too. The reader's conversation
is kept only while it reads: once the reading ends, only Activity has its texts.

A reading has a **budget**: by default 60 turns and 1.00 USD. Near its end the reader is told to
finish; at the end, what passed the checks is saved and the report says the reading stopped. It
stops so too when the reader twice answers in words alone, without a tool, or when the
conversation grows too long.

A turn that fails, because the model's answer cannot be read or the AI provider cannot be
reached, is asked again, three times at most. A turn cut off at the model's output limit
(`LLM_EXTRACT_MAX_TOKENS`) is not asked again, since it would be cut off at the same place: the
page says so. Raise the limit in AI Management, or in the reader's version. When a reading ends
so, what was staged is saved all the same; with nothing staged it failed. A failed reading's page
shows what its calls cost too.

The model is `LLM_EXTRACT_MODEL` (Claude Sonnet 5.5 unless set), changed in AI Management, where
each call is listed with its cost. In a private space, choosing Advanced is what sends the file,
and what the reader finds of the entries it may read, to the AI provider
([levels.md](levels.md#private-spaces)).

### The reader's versions and the Agent editor

The reader is kept as versions: what it may use and the rules it works under, with their
settings. Each reading runs the version published when it began, to its last turn. A setting a
version leaves blank is AI Management's, or the environment's, or the default named here; one it
sets itself is shown in AI Management and cannot be changed there.

kb's administrators change the reader in the **Agent editor**, laid out as pacod-ap's: the
capabilities as cards on a canvas around the agent (the document it is given, the tools on its
left, staging, decisions and the budget on its right, saving below), and beside them the chosen
one's settings, each inherited (what it would be is shown) or set there with Override. A tool can
be switched off on its card; the agent then works without it. The settings include the model, its
instructions and reasoning effort, instructions by type (told with that type, whatever space has
it), the second opinion's model and when it is required (never, when a decision is unsure, when
much was staged, always), the two thresholds, and the budget. Changes stay in the page, checked as
they are typed, until **Save** keeps them in the draft; Deploy to dev and Publish save first.
Publishing the draft makes it a new version, which readings from then on run; the versions stay,
and the published one can be rolled back to an earlier one. A change made from a page left open
while someone else changed the draft is refused rather than undoing theirs. Versions of the fixed
reader that came before the agent are listed, marked retired: they no longer run, and cannot be
published or rolled back to.

Instructions can be written with the editor's **assistant**: the administrator says what they
want, and it suggests the instructions (for the agent, instructions by type too), or only the one
text chosen. A suggestion goes into the settings only when the administrator applies it, and is
kept only when the draft is saved. The assistant calls an AI model, which is billed: AI
Management's "Agent editor's assistant": by default the model readings run with, whatever
changes it, until another is chosen there. It is told the installation's types by their keys,
which instructions by type go under: a type's key is not always its name. Each request is a run
in Activity.

Before publishing, an administrator can try the draft: **Deploy to dev**, then on the editor's
Test tab read a document with that dev version. A test reading runs as a reading does, in a
space the administrator may save in, but saves nothing and puts nothing to anyone: its report
says what would have become of each entry and relation, how many decisions would wait for a
person, and what it cost. The document's own reading stays as it was. A file of a private space
added in Basic mode is not tested, as it goes to no AI provider.

Each reading is one run in kb's log (**Activity**, for kb's administrators): each turn with what
the model was sent and answered, each tool it called with the answer, and each decision at the
end with how sure the reader was and why. The document's page links to it for them.

**Which files are read**: PDF, Word (docx), PowerPoint (pptx), Excel (xlsx), CSV, e-mails (eml,
msg), EPUB, RTF, LaTeX, AsciiDoc, OpenDocument text (odt), reStructuredText, Org, HTML, JSON,
Markdown and text, and images, by OCR. Any other file is read as text if it is text; otherwise
the document says only its name, type and size, and in Advanced mode the reader still has its
name and folders. Old Word files (.doc) are refused: save them as .docx.

## Export and import of a space

A space's tab **Export and import** is for those who make its types of entries: its curators, or
the owner of a private space.

**Export** gives one JSON file with every entry in the space: its title, its values and the
entries it leads to, and the types they are of, the space's own included. It does not hold files,
documents, history, proposals or what watched pages said, nor who wrote what. A link to an entry
in another space is kept, with that entry's title, when the person exporting may read it. Whoever
has the file can read all of it.

**Import** takes such a file into a space, in this knowledge base or another. As with a CSV file,
the page first shows what would happen, and does nothing until told to.

- **Types**: an entry keeps its type when the space has it: the same type, or one with the same
  key. Otherwise the type is made there like the file's; in a shared space, without the fields
  that only an owner sees.
- **Values** go to the fields of the same key and kind. What does not fit, or cannot be read, is
  left out and listed.
- **What is there already**: the same entry, or one that came from it (an earlier import, or a
  copy); otherwise one of the type with the same title, and the same email address where both
  have one. It stays as it is, or gets what the file says. Two entries of the file are never taken
  for one.
- **Links** lead to the file's entries as they are in the space, and to entries elsewhere that the
  person importing may read. Others are left out. An entry whose required link field would lead
  nowhere is not added.
- An imported entry counts as a copy of the exported one when that is in the same organisation
  and the person importing may read it: erasing that one **everywhere** erases it too. From
  another organisation, it is an entry of its own.
- A file holds up to 10,000 entries, and 50 MB.

## Explore

**Explore** shows everything its user may read, across all spaces: how much is where, which
entries lead to which, and what is when. Each picture is also there as a list.

## Links

A link is seen only by those who can read both entries. When someone else changes the entry, the
links they cannot see stay.

## Watched pages

A web address in a field with `watched: true` is looked at once a day. Paragraphs that were not on
the page before are **news**: the entry's page shows them, and Review and the space's own page say
that there are some, until someone who may change the entry marks them as seen. Agents do not get
them. Only pages on public addresses are read, and what they say is shown as text.

## Changing and erasing

- Saving an entry that someone else has changed meanwhile shows what they changed and asks again.
- The history shows who changed what. Changes to what its reader cannot see are left out.
- Erasing an entry erases its files, its history and the links to it, in both databases and in
  the search. That cannot be undone.
- **Several at once**: in a type's list, as a table or as cards, whoever may change the entries
  ticks those to erase, or all on the page, then **Erase the chosen**. Each is erased as if by
  itself. One that cannot be, because a file is being added to it just now, is said why and
  the others go. kb-api: `POST /v1/spaces/{id}/entries/erase` with `{"entries": [ids]}`, at
  most 500, answers which were erased and which were not.
