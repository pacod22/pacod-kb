/**
 * What kb-api answers about the levels (spaces, documents, entries, search), as TypeScript.
 *
 * Written by hand: kb-api builds these answers as dicts (kb_api/shown.py, kb_api/app.py and the
 * modules they call), so its OpenAPI document leaves them untyped, and declaring pydantic
 * response models there would drop any key a model forgot, for the Python UI and the MCP tools
 * that read the same answers. When kb-api's answer changes, change it here with it.
 *
 * The clients (#lib/server/api.ts) still type each path, its parameters and its body.
 */

/** What a person may do in a space (kb_api/access.py ACTIONS). */
export type Action = 'read' | 'write' | 'define' | 'curate' | 'members';

/** `shared`: one of kb's shared projects, which kb's roles at the platform read (kb_api/shared.py). */
export type SpaceKind = 'organisation' | 'workspace' | 'private' | 'shared';

/** shown.space */
export interface Space {
	id: string;
	kind: SpaceKind;
	organisation_id: string;
	name: string;
	/** False until pacod-id knows it: nobody can be given a role there yet. */
	ready: boolean;
	/** A private space: whether the agents that work for its owner read it. */
	for_agents: boolean;
	may: Record<Action, boolean>;
	/** What its curators set (kb_api/spaces.py); absent from an older kb-api: {@link policyOf}. */
	policy?: Policy;
}

/** A space's policy: a replaced document's history kept, Advanced mode (documents read for
 * entries). Every space offers the reading options. */
export interface Policy {
	keep_history: boolean;
	advanced: boolean;
}

/** The space's policy, or its kind's as kb-api starts it (kb_api/spaces.py POLICIES). */
export function policyOf(space: Pick<Space, 'kind' | 'policy'>): Policy {
	if (space.policy) return space.policy;
	return space.kind === 'shared'
		? { keep_history: true, advanced: false }
		: { keep_history: false, advanced: true };
}

/** A space with how much is in it (null for those who may not read it), in GET /v1/spaces. */
export interface CountedSpace extends Space {
	documents: number | null;
	entries: number | null;
	/** Proposals this person decides on. */
	waiting: number;
}

export interface OrganisationNode extends CountedSpace {
	workspaces: CountedSpace[];
	private: CountedSpace | null;
	/** People who left something behind that this person may recover. */
	leavers: number;
}

/** GET /v1/spaces */
export interface SpaceTree {
	organisations: OrganisationNode[];
	/** An administrator of pacod-id's accounts. */
	id_admin: boolean;
	/** Reads kb's shared projects. */
	shared: boolean;
	/** kb's shared projects as spaces, which kb's editors add to; absent from an older kb-api. */
	shared_spaces?: SharedSpace[];
}

/** A shared space in GET /v1/spaces: one of kb's shared projects. */
export interface SharedSpace extends CountedSpace {
	kind: 'shared';
	/** The pipeline's project. */
	project: string;
}

/** GET /v1/organisations: pacod-id's that the knowledge base does not have yet. */
export interface AvailableOrganisation {
	id: string;
	name: string;
	slug: string;
}

/** GET /v1/notices */
export interface Notice {
	id: number;
	at: string;
	code: string;
}

export interface Someone {
	sub: string;
	/** Their name, or their e-mail address when they gave none; blank when unknown. */
	name: string;
}

/** The kinds of field (kb_api/fields.py Kind). */
export type FieldKind =
	| 'text'
	| 'number'
	| 'date'
	| 'choice'
	| 'yes_no'
	| 'link'
	| 'web'
	| 'email'
	| 'phone'
	| 'money'
	| 'tags'
	| 'file';

/** Who sees a field: the owner alone (only in private spaces), everyone, or agents too. */
export type ShownTo = 'owner' | 'colleagues' | 'agents';

/** The ways a list of entries is shown (kb_api/fields.py View). */
export type View = 'table' | 'cards' | 'board' | 'calendar' | 'timeline' | 'glossary' | 'graph';

/** One field of a type (kb_api/fields.py FieldDef). */
export interface EntryField {
	key: string;
	label: string;
	kind: FieldKind;
	required: boolean;
	shown_to: ShownTo;
	/** Lists show it; if none of a type's is, they show the first few. */
	in_lists: boolean;
	/** No longer used; what entries hold in it is kept. */
	hidden: boolean;
	hint: string;
	/** Text: several lines. */
	long: boolean;
	/** Choice: what there is to choose from. */
	choices: string[];
	/** Link: the types' keys it may lead to; none: any. */
	to: string[];
	/** Web: the page is looked at every day, for what is new on it. */
	watched: boolean;
}

/** A type of entry (kb_api/types.py shown, with the count GET /v1/spaces/{id}/types adds). */
export interface EntryType {
	id: string;
	key: string;
	/** Where it was made; null: in the folder of types. */
	space: string | null;
	retired: boolean;
	version: number;
	name: string;
	plural: string;
	about: string;
	icon: string;
	people: boolean;
	title_label: string;
	fields: EntryField[];
	/** The first is shown at first. */
	views: View[];
	board_by: string;
	starts: string;
	ends: string;
	/** In GET /v1/spaces/{id}/types: how many entries of it are there. */
	entries?: number;
	/** One of the installation's, in GET /v1/types: whether the screen decides it, not a file. */
	on_screen?: boolean;
}

/** GET /v1/spaces/{id}/types, GET /v1/types (the latter with writes_files). */
export interface TypeList {
	types: EntryType[];
	/** Whether kb-api writes the installation's types into its folder of types. */
	writes_files?: boolean;
}

/** What saving or removing one of the installation's types says of its file, when it failed. */
export interface TypeFileTold {
	file_problem?: string;
}

/** An entry named somewhere: as a link, or as something to choose (entries.Reader.brief). */
export interface EntryBrief {
	id: string;
	title: string;
	space: string;
	type: { id: string; key: string; name: string; icon: string };
}

/** An entry with its values and links (entries.Reader.many). */
export interface EntryRow extends EntryBrief {
	version: number;
	values: Record<string, unknown>;
	links: Record<string, EntryBrief[]>;
	/** Whether searches by meaning find it: not while it is new or held back. */
	search: 'held' | 'ready' | 'new';
	created_at: string;
	created_by: Someone;
	changed_at: string;
	changed_by: Someone;
}

/** GET /v1/spaces/{id}/entries: a page of them, and how many there are in all. */
export interface EntryList {
	entries: EntryRow[];
	total: number;
}

/** One of an entry's web pages that is looked at for news (kb_api/watching.py of_entry). */
export interface Watched {
	field: string;
	label: string;
	url: string;
	looked_at: string;
	error: string;
	news: string[];
	news_at: string;
}

/** GET /v1/entries/{id} (kb_api/shown.py entry). */
export interface EntryDetail extends EntryRow {
	type: EntryType;
	/** Its files, as documents of its space. */
	files: DocumentRow[];
	/** The entries that lead here, and by which field. */
	linked_from: (EntryBrief & { by: string })[];
	/** The documents of its space it was made or completed from. */
	sources: { document: string; name: string; path: string; what: string; at: string }[];
	may_write: boolean;
	/** Its copies elsewhere, and what it is a copy of; of those the person may read. */
	copies: EntryBrief[];
	originals: EntryBrief[];
	/** Where it can be proposed, and how that stands; empty for who may not change it. */
	sharing: SharingTarget[];
	watched: Watched[];
	/** Documents whose reading left something about it to a person. */
	waiting: { document: string; name: string; count: number }[];
	may_publish: boolean;
	/** The publications of its space, and whether it is in each (none in a private space). */
	publications: Standing[];
}

/** A save of an entry, with what it changed of what the person sees (entries.history). */
export interface EntryVersion {
	version: number;
	title: string;
	at: string;
	by: Someone;
	changes: { field: string; before: string; after: string }[];
}

/** POST /v1/spaces/{id}/entries/erase */
/** POST /v1/spaces/{id}/documents/erase */
export interface ErasedDocuments {
	erased: { id: string; name: string }[];
	refused: { id: string; code: string; message: string }[];
}

export interface ErasedMany {
	erased: { id: string; title: string }[];
	refused: { id: string; code: string; message: string }[];
}

export type ExtractionStatus = 'waiting' | 'asking' | 'done' | 'failed';

/** A document's last reading for entries, in brief (extracting.shown). */
export interface ExtractionBrief {
	id: string;
	status: ExtractionStatus;
	round: number;
	turns: number;
	error: string | null;
	started_at: string | null;
	finished_at: string | null;
	test: boolean;
}

/** What a reading made of one entry it found. */
export interface ReportEntry {
	entry: EntryBrief | null;
	title?: string;
	type_name: string;
	what: string;
	where?: string;
	suggested?: Record<string, string>;
	left_out?: Record<string, string>;
	doubts?: Record<string, string>;
	note?: string;
	why?: string;
	confidence?: number;
}

/**
 * A reading's report (kb_api/extracting.py report()): the reader as an agent (`agent`), or the
 * fixed reader before it, which read in rounds.
 */
export interface Report {
	agent?: boolean;
	test?: boolean;
	summary?: string;
	stopped?: string;
	error?: string;
	plan?: string;
	calls?: number;
	entries?: ReportEntry[];
	links?: { source: string; field_label: string; target: string; what: string; note?: string }[];
	suggestions?: number;
	issues?: { entry?: string; field?: string; detail: string }[];
	routed?: { by: string; widened?: boolean; types: { name: string; why?: string }[] };
	missing?: string[];
	truncated?: boolean;
	review_error?: string;
}

/** A reading in full (shown.extraction). */
export interface Extraction extends ExtractionBrief {
	model: string | null;
	input_tokens: number | null;
	output_tokens: number | null;
	cached_tokens: number | null;
	cost: string | number | null;
	currency: string | null;
	report: Report | null;
}

export type DocumentStatus = 'sending' | 'reading' | 'ok' | 'held' | 'failed' | 'erasing';

/** shown.document */
export interface DocumentRow {
	id: string;
	space: string;
	/** The entry it is a file of. */
	entry: string | null;
	field: string | null;
	name: string;
	path: string;
	title: string;
	/** A web page: `name` is its address. */
	web: boolean;
	mode: string;
	/** False: indexed for keyword search alone, nothing of it in the vector store; absent from an
	 * older kb-api. */
	vectors?: boolean;
	status: DocumentStatus;
	error: string | null;
	added_at: string;
	added_by: Someone;
	read_for_entries: ExtractionBrief | null;
	/** It failed, and the pipeline may keep its file: it can be read again from it (a space's
	 * list and a document's page; absent elsewhere, and from an older kb-api). */
	may_read_again?: boolean;
	/** Whether they may erase it, on a space's list (absent elsewhere). */
	may_erase?: boolean;
}

/** Which space a document is in, on a list of every space's (kb_api/shown.py `where`): a
 * private space's owner by name, `mine` when it is the person's own. */
export interface DocumentPlace {
	id: string;
	kind: SpaceKind;
	name: string;
	organisation: string;
	owner: string;
	mine: boolean;
}

/** A document of `GET /v1/documents` (kb's administrators': every space's), or of a space the
 * person reads, with where it is; `may_read`: whether they may open it (an administrator may not
 * open other people's private spaces' documents, and sees their names only). */
export interface PlacedDocument extends DocumentRow {
	where: DocumentPlace;
	may_read: boolean;
}

/** GET /v1/documents/{id} */
export interface DocumentDetail extends DocumentRow {
	extraction: Extraction | null;
	test_reading: Extraction | null;
	may_write: boolean;
	/** Whether they may have it read for entries: not in a shared space, which has no types. */
	may_read_for_entries: boolean;
	/** Where it can be proposed, and how that stands; empty for who may not change it. */
	sharing: SharingTarget[];
	may_publish: boolean;
	/** The publications of its space, and whether it is in each (none in a private space). */
	publications: Standing[];
	/** Its text, as read; blank while it has none. */
	text: string;
}

/** What a reading left to a person (kb_api/suggestions.py), of what they may see. */
export interface Suggestion {
	id: string;
	kind: 'value' | 'relation' | 'same_as' | 'entry';
	confidence: number;
	why: string | null;
	quote: string | null;
	made_at: string;
	entry: EntryBrief | null;
	/** value: the field's label; relation: the link field's label. */
	field?: string;
	value?: string;
	before?: string | null;
	/** relation: the entry it leads to. */
	to?: EntryBrief;
	/** entry, same_as: the staged entry. */
	type?: string;
	type_name?: string;
	title?: string;
	values?: Record<string, string>;
	links?: number;
	may_decide: boolean;
}

/** A passage found by meaning (POST /v1/search). */
export interface SearchHit {
	text: string;
	heading_path: string[];
	score: number;
	/** A space's, or a shared project's (then `project`). */
	space: string | null;
	project: string | null;
	document: string | null;
	entry: EntryBrief | null;
	title?: string;
}

/** POST /v1/search */
export interface SearchAnswer {
	/** Entries with every one of the words in them. */
	entries: EntryRow[];
	results: SearchHit[];
}

/** What became of a row or an entry taken in: `same`, nothing to change; `skip`, there already. */
export type Taken = 'add' | 'change' | 'same' | 'skip' | 'wrong';

/** A row of a table taken in (kb_api/importing.py's Outcome): what of it was left out, by field
 * (`title`: of the title), and why. */
export interface RowTaken {
	what: Taken;
	title: string;
	left_out: Record<string, string>;
}

/** POST /v1/spaces/{id}/import */
export interface TableTaken {
	counts: Partial<Record<Taken, number>>;
	rows: RowTaken[];
}

/** POST /v1/spaces/{id}/import/space (kb_api/exporting.py's Taken): what each type of the file
 * is here, and what became of each entry (`type`: the key of its type here). */
export interface SpaceTaken {
	counts: Partial<Record<Taken, number>>;
	types: { name: string; key: string; made: boolean }[];
	entries: (RowTaken & { type: string })[];
}

/** GET /v1/overview (kb_api/explore.py overview): how much each space the person may read
 * holds, by the types of its entries (`name`: the plural; `published`: how many AI agents may
 * read), and its documents. */
export interface Overview {
	spaces: {
		space: string;
		types: {
			id: string;
			key: string;
			name: string;
			icon: string;
			entries: number;
			published: number;
		}[];
		documents: number;
		documents_published: number;
	}[];
}

/** GET /v1/graph (kb_api/explore.py graph): entries and what they lead to, by which field
 * (`by`: its label). `chosen`: one of the entries asked for, not only at the end of a link;
 * `alone`: how many of those have no links; `left_out`: how many more there were. */
export interface Graph {
	nodes: (EntryBrief & { chosen: boolean })[];
	links: { source: string; target: string; by: string }[];
	alone: number;
	left_out: number;
}

/** GET /v1/calendar: the entries on the days asked for or between them, with their own first and
 * last day (ISO). */
export interface CalendarFound {
	entries: (EntryBrief & { first: string; last: string })[];
}

/** One of kb's roles as a page offers it (kb_api/members.py shown_roles): what it lets one do. */
export interface RoleShown {
	role: string;
	label: string;
	hint: string;
}

/** Someone with one of kb's roles (kb_api/members.py): `role` without `kb.`, '' for none here. */
export interface Member {
	principal: string;
	name: string;
	email: string;
	status: string;
	/** The person who asks. */
	me: boolean;
	role: string;
	label: string;
}

/** Someone in a space: also the roles that reach it from the organisation (`above`), and
 * whether they hold one in a workspace below it. */
export interface SpaceMember extends Member {
	above: { role: string; label: string }[];
	below: boolean;
}

/** An invitation waiting to be taken up (kb_api/members.py invitation). */
export interface Invitation {
	id: string;
	email: string;
	role: string;
	label: string;
	expires_at: string | null;
	expired: boolean;
}

/** GET /v1/members: kb's roles at the platform. `grantable`: those the person may give. */
export interface MemberList {
	members: Member[];
	invitations: Invitation[];
	roles: RoleShown[];
	grantable: string[];
}

/** GET /v1/spaces/{id}/members. `may_change_own`: pacod-id's administrators, who can always
 * undo it; `can_become_curator`: whether they may name themselves the organisation's curator. */
export interface SpaceMemberList {
	members: SpaceMember[];
	invitations: Invitation[];
	roles: RoleShown[];
	may_change_own: boolean;
	can_become_curator: boolean;
}

/** POST …/members/invitations: `link`, when one was asked for instead of pacod-id's mail, is
 * answered this once. */
export interface Invited {
	invitation: Invitation;
	link: string | null;
}

// ---- What AI agents may read (kb_api/publications.py, kb_api/own_agents.py) --------------------

/** Which part of its space a publication is (kb_api/publications.py Rule): everything, or
 * entries of these types with one of these tags (either may be left out), and the documents;
 * besides, single entries and documents (`items`); never those in `without`. */
export interface Rule {
	whole: boolean;
	types: string[];
	tags: string[];
	documents: boolean;
	items: string[];
	without: string[];
}

/** What agents get of a publication; `waiting`: what is in it that they do not get, since the
 * security scan holds it back or has not seen it yet. */
export interface Counted {
	entries: number;
	documents: number;
	waiting: number;
}

/** An entry, or a document (`type` null), as a publication names it. */
export interface Item {
	id: string;
	title: string;
	space: string;
	type: EntryBrief['type'] | null;
}

/** What agents get, or would get: some of it, each type's count with the fields they never get
 * (`kept_back`), and how many in all. */
export interface Contents extends Counted {
	types: { id: string; name: string; icon: string; entries: number; kept_back: string[] }[];
	some: (Item & { ready: boolean; held: boolean })[];
	all: number;
}

/** A publication as its space's list shows it. */
export interface PublicationLine extends Counted {
	id: string;
	space: string;
	title: string;
	summary: string;
	rule: Rule;
	version: number;
	changed_at: string;
}

/** GET /v1/spaces/{id}/publications. `may`: the person looks after them; `scope`: where, at
 * pacod-id, an agent's account gets its role to read them (for those who may); `announced`:
 * whether the broker has them (`off`: there is no broker); `refused`: why it refuses one. */
export interface PublicationList {
	publications: (PublicationLine & { refused: string })[];
	may: boolean;
	scope: string;
	announced: 'off' | 'waiting' | 'announced';
}

/** GET /v1/publications/{id}: one, with what is in it; `named`: what its rule names one by one. */
export interface Publication extends PublicationLine, Contents {
	may: boolean;
	made_at: string;
	made_by: Someone;
	changed_by: Someone;
	named: Item[];
}

/** GET /v1/spaces/{id}/agents: whether the agents that work for the person read their private
 * space, and what they get or would get; `possible`: whether kb-api is told whom an agent works
 * for at all. */
export interface OwnAgents extends Contents {
	on: boolean;
	possible: boolean;
}

/** On an entry's or a document's page: a publication of its space, and whether it is in it. */
export interface Standing {
	id: string;
	title: string;
	in: boolean;
}

// ---- sharing (kb_api/sharing.py, kb_api/leavers.py) ---------------------------------------------

/** A proposal in a list (sharing._line). */
export interface ProposalLine {
	id: string;
	/** Where it is proposed to. */
	space: string;
	kind: 'entry' | 'document';
	title: string;
	note: string;
	/** Why it was declined. */
	reason: string;
	status: 'open' | 'approved' | 'declined';
	revision: number;
	made_at: string;
	made_by: Someone;
	decided_at: string | null;
}

/** Where an entry or a document can be proposed, and how that stands (sharing.state). */
export interface SharingTarget {
	space: string;
	kind: SpaceKind;
	name: string;
	/** Whether the person decides there. */
	decides: boolean;
	/** Whether there is a copy there. */
	copied: boolean;
	/** The copy's id, when the person may read it. */
	copy: string | null;
	/** Whether this one changed since it was copied. */
	behind: boolean;
	/** The proposal that waits. */
	proposal: ProposalLine | null;
	/** The last one declined, when none waits. */
	declined: ProposalLine | null;
}

/** An entry's type in a list of proposals. */
export interface TypeLine {
	name: string;
	icon: string;
}

/** GET /v1/proposals: those that wait for the person, and those they made. */
export interface ProposalList {
	to_decide: (ProposalLine & { type: TypeLine | null })[];
	mine: (ProposalLine & {
		type: TypeLine | null;
		/** The entry or document proposed. */
		source: string;
		to: { kind: SpaceKind; name: string };
	})[];
}

/** One of the files proposed with an entry; `stale`: changed since, so it does not come along. */
export interface ProposedFile {
	id: string;
	name: string;
	field: string | null;
	stale: boolean;
}

/** Where what is proposed and the entry it goes into differ (sharing._compare); a link field's
 * sides are the entries it leads to. */
export interface Compared {
	key: string;
	now: unknown;
	proposed: unknown;
	pick: 'now' | 'proposed' | 'both';
	/** Whether both can be kept (tags, links). */
	both: boolean;
}

/** GET /v1/proposals/{id}, of an entry, for who decides on it (sharing.show). */
export interface ProposedEntry extends ProposalLine {
	kind: 'entry';
	/** The type it is to have there; with a blank id, the one that comes with it. */
	type: EntryType;
	/** Whether the space has its type. */
	type_there: boolean;
	/** Those it can have there instead, when it would otherwise bring its own. */
	types: { id: string; name: string }[];
	chosen: string;
	entry: {
		title: string;
		values: Record<string, unknown>;
		links: Record<string, EntryBrief[]>;
		files: ProposedFile[];
	};
	/** The entries it leads to that are proposed there as well. */
	also: { id: string; title: string }[];
	/** Entries there that may be the same thing, the likeliest first. */
	alike: EntryBrief[];
	/** Whether it is there already, and this is a change of it. */
	copied: boolean;
	/** The entry there it goes into. */
	into: EntryRow | null;
	compare: Compared[];
}

/** GET /v1/proposals/{id}, of a document. */
export interface ProposedDocument extends ProposalLine {
	kind: 'document';
	document: { id: string; name: string; web: boolean };
	/** Changed since it was proposed. */
	stale: boolean;
	/** Another document of its name is there. */
	taken: boolean;
	copied: boolean;
}

export type Proposed = ProposedEntry | ProposedDocument;

/** POST /v1/proposals */
export interface MadeProposals {
	proposals: string[];
	/** Whether the person decides there. */
	decides: boolean;
}

/** POST /v1/proposals/{id}/approve: what is there now. */
export interface Approved {
	kind: 'entry' | 'document';
	id: string;
}

/** GET /v1/watched: entries with news on the web pages they lead to. */
export interface WatchedList {
	entries: (EntryBrief & { since: string; news: number })[];
}

/** Someone who left the organisation with something in their private space (leavers._line). */
export interface Leaver {
	/** Their private space. */
	id: string;
	person: Someone;
	locked_at: string | null;
	erase_after: string | null;
	entries: number;
	documents: number;
}

/** GET /v1/leavers/{id}: what is in it, as colleagues would see it (leavers.look). */
export interface LeaverDetail extends Omit<Leaver, 'entries' | 'documents'> {
	organisation: string;
	entries: {
		id: string;
		title: string;
		type: { id: string; name: string; icon: string };
		changed_at: string;
		values: { label: string; text: string }[];
		/** The spaces it was copied to. */
		taken: string[];
	}[];
	documents: {
		id: string;
		name: string;
		title: string;
		added_at: string;
		status: DocumentStatus;
		taken: string[];
	}[];
}
