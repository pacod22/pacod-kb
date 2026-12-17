/**
 * What goes from one space to another, in the forms and pages that do it (web/routers/sharing.py):
 * what the share form offers, what its forms send to kb-api, and how an entry's or document's
 * sharing stands. Forms are read as Starlette read them for the Python UI: one value, the last
 * sent; lists, all of them.
 */
import type {
	DocumentRow,
	EntryBrief,
	EntryField,
	SharingTarget,
	SpaceKind
} from '#lib/api/levels.ts';
import { here } from '#lib/entries/fields.ts';
import { compare } from '#lib/python.ts';
import { isId } from './ids.ts';
import type { Place } from './places.ts';
import { lastText, versionOf } from './publishing.ts';

/** What the share page shows of an entry or a document. */
export interface Source {
	id: string;
	title: string;
	sharing: SharingTarget[];
}

/** Where something goes, as kb-api names the space (`to`). */
export function toWhom(space: { kind: SpaceKind; name: string }): string {
	return space.kind === 'organisation' ? `Everyone in ${space.name}` : space.name;
}

/** Where the share form proposes it at first: the first space that lacks it as it is now. */
export function firstOf(sharing: SharingTarget[]): string {
	return sharing.find((x) => !x.copied || x.behind)?.space ?? '';
}

/** What of an entry the share form tells about (`_share`). */
export interface Along {
	/** The entries it leads to in its own space, to be proposed too. */
	along: EntryBrief[];
	/** Whether it leads to entries in other spaces as well. */
	elsewhere: boolean;
	/** The labels of the fields only its owner sees that hold something: those stay. */
	staying: string[];
	/** Its files that go along, each to be left out. */
	files: DocumentRow[];
}

export interface Shareable {
	type: { fields: EntryField[] };
	values: Record<string, unknown>;
	links: Record<string, EntryBrief[]>;
	files: DocumentRow[];
}

export function alongOf(entry: Shareable, place: { id: string; kind: SpaceKind }): Along {
	const fields = here(entry.type.fields, place.kind);
	const linked = new Map<string, EntryBrief>();
	for (const found of Object.values(entry.links)) for (const x of found) linked.set(x.id, x);
	const along = [...linked.values()].filter((x) => x.space === place.id);
	const staying = fields
		.filter(
			(f) =>
				f.shown_to === 'owner' &&
				(Object.hasOwn(entry.values, f.key) ||
					(Object.hasOwn(entry.links, f.key) && entry.links[f.key].length > 0) ||
					entry.files.some((d) => d.field === f.key))
		)
		.map((f) => f.label);
	const theirs = new Set(fields.filter((f) => f.shown_to !== 'owner').map((f) => f.key));
	const files = entry.files.filter(
		(d) => d.field !== null && theirs.has(d.field) && d.status === 'ok'
	);
	return { along, elsewhere: linked.size > along.length, staying, files };
}

function allOf(form: FormData, name: string): string[] {
	return form.getAll(name).map(String);
}

/** The files shown on a form (`files_shown`) that were not ticked (`file`), in Python's order. */
export function leftOut(form: FormData): string[] {
	const along = new Set(allOf(form, 'file'));
	return [...new Set(allOf(form, 'files_shown'))].filter((x) => !along.has(x)).sort(compare);
}

/** What the share form asks kb-api for (POST /v1/proposals). */
export function proposalOf(form: FormData, source: string) {
	return {
		source,
		space: lastText(form, 'space'),
		note: lastText(form, 'note'),
		leave_out: leftOut(form),
		also: allOf(form, 'also')
	};
}

export type Typed = ReturnType<typeof proposalOf>;

/** What was chosen of each field that differs (`pick.<key>`): the last of each, in the order the
 * keys first came. A Map, so that no key is taken for something of an object's own. */
export function picksOf(form: FormData): Record<string, string> {
	const picks = new Map<string, string>();
	for (const [name, value] of form)
		if (name.startsWith('pick.')) picks.set(name.slice(5), String(value));
	return Object.fromEntries(picks);
}

/** What approving asks kb-api for (POST /v1/proposals/{id}/approve). */
export function approvalOf(form: FormData) {
	return {
		revision: versionOf(lastText(form, 'revision')),
		type: lastText(form, 'type'),
		into: lastText(form, 'into'),
		version: versionOf(lastText(form, 'version')),
		picks: picksOf(form),
		leave_out: leftOut(form),
		replace: lastText(form, 'replace') !== ''
	};
}

/** What copying out of a leaver's space asks for (POST /v1/leavers/{id}/recover). */
export function recoveryOf(form: FormData) {
	return { space: lastText(form, 'to'), ids: allOf(form, 'id') };
}

/** Where withdrawing goes back to: the entry's or the document's page it was done on (`to`), or
 * Review; null when `to` names one but is no id. */
export function withdrawnTo(to: string): string | null {
	const kind = to.startsWith('ent_') ? 'entries' : to.startsWith('doc_') ? 'documents' : '';
	if (!kind) return '/review';
	return isId(to) ? `/${kind}/${to}` : null;
}

/** How an entry's or document's sharing stands (`standing`): the spaces where something is or
 * was, and its copies and originals that are not one of those. */
export function standingOf(source: {
	sharing: SharingTarget[];
	copies?: EntryBrief[];
	originals?: EntryBrief[];
}) {
	const rows = source.sharing.filter((x) => x.copied || x.proposal || x.declined);
	const shown = new Set(source.sharing.map((x) => x.copy).filter((x) => x));
	const copies = (source.copies ?? []).filter((x) => !shown.has(x.id));
	return { rows, copies, originals: source.originals ?? [] };
}

/** Where what someone left can be copied to: the organisation's spaces the person writes in. */
export function targetsOf(places: Place[], organisation: string): Place[] {
	return places.filter(
		(p) => p.kind !== 'private' && p.organisation.id === organisation && p.space.may.write
	);
}
