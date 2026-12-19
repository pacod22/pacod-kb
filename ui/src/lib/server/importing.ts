/**
 * Many entries at once, from a table that another program exported (web/routers/importing.py):
 * what a file would add, or (with the button `import`) added. The page is one form, sent whole
 * whenever something in it changes; nothing is kept on the way.
 */
import { createHash } from 'node:crypto';
import { error } from '@sveltejs/kit';
import type { EntryType, TableTaken } from '#lib/api/levels.ts';
import {
	NotATable,
	TITLE,
	guess,
	read,
	rows,
	sample,
	type Field,
	type Table
} from '#lib/entries/csv.ts';
import { here } from '#lib/entries/fields.ts';
import type { Place } from '#lib/levels/places.ts';
import { leftOut, type LeftOut } from '#lib/levels/taken.ts';
import { UPLOAD, type KbApi } from './api.ts';
import { formFields, typeOf } from './entries.ts';
import { NOT_ALLOWED, NOT_FOUND, attempt, lastOf } from './levels.ts';

const SHOWN = 8; // rows, as an example
const TOLD = 50; // rows of which something is left out

/** What becomes of what is there already: it stays, or is changed to what the file says. */
export type Existing = 'skip' | 'update';

export const existingOf = (form: FormData): Existing =>
	lastOf(form, 'existing') === 'update' ? 'update' : 'skip';

/** A field, as a column can be sent to it. */
export type Target = Pick<Field, 'key' | 'label'>;

/** What a table would do, or (`real`) did; nothing while no file is chosen. */
export interface TableLook {
	problem?: string;
	/** Says for which columns those chosen were chosen: another file may have others. */
	signature?: string;
	/** How many rows the file has. */
	rows?: number;
	columns?: { name: string; sample: string; going: string }[];
	fields?: Target[];
	/** The fields that only the owner of a private space sees, which are not here. */
	own?: string[];
	existing?: Existing;
	titled?: boolean;
	real?: boolean;
	counts?: TableTaken['counts'];
	/** The first rows of which something is left out, and how many more there are. */
	wrong?: LeftOut[];
	more?: number;
	/** The first rows, as kb-api takes them in, with the fields any column goes to. */
	examples?: { title: string; cells: Record<string, string>; leftOut: string[] }[];
	shown?: Target[];
}

/** The type entries are added to, in a space where the person may add them. */
export async function importingTo(
	kb: KbApi,
	place: Place,
	typeId: string | null
): Promise<EntryType> {
	if (!place.space.may.write) error(403, NOT_ALLOWED);
	const of = await typeOf(kb, place.id, typeId);
	if (of.retired) error(404, NOT_FOUND);
	return of;
}

/** What a column can go to, in a space of this kind. */
function targets(of: EntryType, kind: Place['kind']): Field[] {
	return formFields(here(of.fields, kind));
}

export function signatureOf(table: Table): string {
	return createHash('sha256').update(table.columns.join('\0')).digest('hex').slice(0, 16);
}

/** What the file in the form would add, or with `do` `import`, adds. */
export async function lookAtTable(
	kb: KbApi,
	place: Place,
	of: EntryType,
	form: FormData
): Promise<TableLook> {
	const upload = lastOf(form, 'file');
	if (!(upload instanceof File) || !upload.name) return {};
	let table: Table;
	try {
		table = read(new Uint8Array(await upload.arrayBuffer()));
	} catch (e) {
		if (e instanceof NotATable) return { problem: e.message };
		throw e;
	}
	const fields = targets(of, place.kind);
	// Those that only the owner of a private space sees.
	const own = targets(of, 'private').filter((f) => !fields.some((g) => g.key === f.key));
	const going = goingOf(table, fields, own, of, form);
	const existing = existingOf(form);
	const look: TableLook = {
		signature: signatureOf(table),
		rows: table.rows.length,
		columns: table.columns.map((name, n) => ({ name, sample: sample(table, n), going: going[n] })),
		fields: fields.map(({ key, label }) => ({ key, label })),
		own: own.map((f) => f.label),
		existing,
		titled: going.includes(TITLE)
	};
	if (!look.titled) return look;
	const sent = rows(table, going, fields);
	const real = lastOf(form, 'do') === 'import';
	const answer = await attempt<TableTaken>(
		kb.POST('/v1/spaces/{space_id}/import', {
			...UPLOAD,
			params: { path: { space_id: place.id } },
			body: { type: of.id, rows: sent, existing, dry: !real }
		})
	);
	if (!answer.ok) {
		if (answer.status !== 422) error(answer.status, answer.refused.error);
		return { problem: answer.refused.error };
	}
	const labels: Record<string, string> = {
		title: of.title_label,
		...Object.fromEntries(fields.map((f) => [f.key, f.label]))
	};
	const told = answer.data.rows.map((outcome, n) => ({
		outcome,
		line: table.lines[n],
		cells: sent[n].cells
	}));
	const wrong = told.filter((x) => Object.keys(x.outcome.left_out).length);
	const used = new Set(sent.flatMap((row) => Object.keys(row.cells)));
	return {
		...look,
		real,
		counts: answer.data.counts,
		wrong: wrong.slice(0, TOLD).map((x) => leftOut(x.outcome, labels, { line: x.line })),
		more: Math.max(0, wrong.length - TOLD),
		examples: told.slice(0, SHOWN).map((x) => ({
			title: x.outcome.title,
			cells: x.cells,
			leftOut: Object.keys(x.outcome.left_out)
		})),
		shown: fields.filter((f) => used.has(f.key)).map(({ key, label }) => ({ key, label }))
	};
}

/** Where each column goes: as the form chose, for the same columns; else as guessed. */
function goingOf(
	table: Table,
	fields: Field[],
	own: Field[],
	of: EntryType,
	form: FormData
): string[] {
	const known = new Set(['', TITLE, ...fields.map((f) => `f.${f.key}`)]);
	// What would go to a private field goes nowhere else: others would see it there.
	let chosen = guess(table.columns, [...own, ...fields], of.title_label);
	if (lastOf(form, 'signature') === signatureOf(table))
		chosen = table.columns.map((_, n) => {
			const value = lastOf(form, `column.${n}`);
			return typeof value === 'string' ? value : '';
		});
	return chosen.map((x) => (known.has(x) ? x : ''));
}
