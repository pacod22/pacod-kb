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

export type SpaceKind = 'organisation' | 'workspace' | 'private';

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
	copies: EntryBrief[];
	originals: EntryBrief[];
	/** Where it can be proposed, and how that stands (Phase 3). */
	sharing: unknown[];
	watched: Watched[];
	/** Documents whose reading left something about it to a person. */
	waiting: { document: string; name: string; count: number }[];
	may_publish: boolean;
	publications: unknown[];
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
	status: DocumentStatus;
	error: string | null;
	added_at: string;
	added_by: Someone;
	read_for_entries: ExtractionBrief | null;
}

/** GET /v1/documents/{id} */
export interface DocumentDetail extends DocumentRow {
	extraction: Extraction | null;
	test_reading: Extraction | null;
	may_write: boolean;
	/** Where it can be proposed, and how that stands (Phase 3 draws it). */
	sharing: unknown[];
	may_publish: boolean;
	publications: unknown[];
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
