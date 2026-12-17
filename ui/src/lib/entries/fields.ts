// The fields of an entry on screen: reading a form into values, and showing values
// (web/entry_fields.py).
//
// A field's control is named `f.` and the field's key; an amount of money has two, `….amount` and
// `….currency`; a link field has one hidden control for each entry it leads to, and a blank one, so
// that a form always says which fields it had.
import type {
	EntryField,
	EntryType,
	FieldKind,
	ShownTo,
	SpaceKind,
	View
} from '#lib/api/levels.ts';
import type { IconName } from '#lib/components/Icon.svelte';
import { fromIso, type Day } from './days.ts';

/** What the kinds of field are called. */
export const KINDS: Record<FieldKind, string> = {
	text: 'Text',
	number: 'Number',
	date: 'Date',
	choice: 'Choice',
	yes_no: 'Yes or no',
	link: 'Link to other entries',
	web: 'Web address',
	email: 'Email',
	phone: 'Phone',
	money: 'Amount of money',
	tags: 'Tags',
	file: 'Files'
};

/** The ways a list of entries is shown: what each is called, and its icon. */
/** Who sees a field, as a type's form offers it (web/entry_fields.py SHOWN_TO). */
export const SHOWN_TO: Record<ShownTo, string> = {
	agents: 'Everyone and agents',
	colleagues: 'Everyone, but no agents',
	owner: 'Only the owner of a private space'
};

export const VIEWS: Record<View, [string, IconName]> = {
	table: ['Table', 'table'],
	cards: ['Cards', 'layout-grid'],
	board: ['Board', 'square-kanban'],
	calendar: ['Calendar', 'calendar'],
	timeline: ['Timeline', 'chart-gantt'],
	glossary: ['Glossary', 'a-large-small'],
	graph: ['Links', 'waypoints']
};

/** The fields an entry has in a space of this kind (as kb_api/fields.py says too). */
export function here(fields: EntryField[], kind: SpaceKind): EntryField[] {
	return fields.filter((f) => !f.hidden && (f.shown_to !== 'owner' || kind === 'private'));
}

/** The fields a list of entries shows. */
export function columns(of: EntryType, kind: SpaceKind): EntryField[] {
	const fields = here(of.fields, kind).filter((f) => !f.long && f.kind !== 'file');
	const named = fields.filter((f) => f.in_lists);
	return named.length ? named : fields.slice(0, 4);
}

/** The fields with the first and the last day; blank without one. */
function dates(of: EntryType, kind: SpaceKind): [string, string] {
	const keys = here(of.fields, kind)
		.filter((f) => f.kind === 'date')
		.map((f) => f.key);
	const ends = keys.includes(of.ends) ? of.ends : '';
	const starts = keys.includes(of.starts) ? of.starts : '';
	return [starts || (keys.find((key) => key !== ends) ?? ''), ends];
}

export function starts(of: EntryType, kind: SpaceKind): string {
	return dates(of, kind)[0];
}

/** Whether its entries have a last day too. */
export function lasts(of: EntryType, kind: SpaceKind): boolean {
	return Boolean(dates(of, kind)[1]);
}

/** The first and the last day of an entry (as kb_api/fields.py says too); null without one. */
export function span(
	of: EntryType,
	kind: SpaceKind,
	values: Record<string, unknown>
): [Day, Day] | null {
	const [first, last] = dates(of, kind).map((key) => values[key]);
	const begins = fromIso(first);
	if (begins === null) return null;
	const ends = fromIso(last);
	return [begins, ends === null ? begins : Math.max(begins, ends)];
}

/** The field whose choices are the columns of a board. */
export function columnsBy(of: EntryType, kind: SpaceKind): EntryField | null {
	const choices = here(of.fields, kind).filter((f) => f.kind === 'choice');
	return choices.find((f) => f.key === of.board_by) ?? choices[0] ?? null;
}

/** The field that says what an entry is, for a glossary. */
export function mainText(of: EntryType, kind: SpaceKind): EntryField | null {
	const texts = here(of.fields, kind).filter((f) => f.kind === 'text');
	return texts.find((f) => f.long) ?? texts[0] ?? null;
}

/** The ways a list of them can be shown, in the order of the type. */
export function views(of: EntryType, kind: SpaceKind): View[] {
	const impossible = new Set<View>();
	if (columnsBy(of, kind) === null) impossible.add('board');
	if (!starts(of, kind)) for (const v of ['calendar', 'timeline'] as const) impossible.add(v);
	const found = of.views.filter((v) => Object.hasOwn(VIEWS, v) && !impossible.has(v));
	return found.some((v) => v !== 'graph') ? found : ['table', ...found];
}

/** A form's value as text: the last given, as Starlette's form[name]; a file is none. */
function last(form: FormData, name: string): string {
	const given = form.getAll(name).at(-1);
	return typeof given === 'string' ? given : '';
}

/** What was filled in, for the fields that were in the form. */
export function fromForm(form: FormData, fields: EntryField[]): Record<string, unknown> {
	const values: Record<string, unknown> = {};
	for (const field of fields) {
		const name = `f.${field.key}`;
		if (field.kind === 'money') {
			if (form.has(`${name}.amount`))
				values[field.key] = {
					amount: last(form, `${name}.amount`),
					currency: last(form, `${name}.currency`)
				};
		} else if (field.kind === 'file' || !form.has(name)) {
			continue;
		} else if (field.kind === 'link') {
			values[field.key] = form
				.getAll(name)
				.filter((x): x is string => typeof x === 'string' && x !== '');
		} else if (field.kind === 'yes_no') {
			values[field.key] = { yes: true, no: false }[last(form, name)] ?? null;
		} else {
			values[field.key] = last(form, name);
		}
	}
	return values;
}

/** A number with its thousands apart: 1250000.5 as 1,250,000.5 (kb-api keeps numbers as plain
 * decimals, like -12.5). */
export function grouped(amount: unknown): string {
	const text = String(amount);
	const found = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(text);
	if (!found || !(found[2] || found[3])) return text;
	const whole = (found[2] || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return (found[1] === '-' ? '-' : '') + whole + (found[3] ? `.${found[3]}` : '');
}

/** The part of a web address a person goes by. */
export function site(url: string): string {
	try {
		return (new URL(url).hostname || url).replace(/^www\./, '');
	} catch {
		return url;
	}
}

/** Whether an entry has something in a field: a value, or entries it leads to. */
export function holds(
	field: EntryField,
	entry: { values: Record<string, unknown>; links: Record<string, unknown[]> }
): boolean {
	return field.kind === 'link'
		? (entry.links[field.key]?.length ?? 0) > 0
		: Object.hasOwn(entry.values, field.key);
}

/** As Jinja's truncate: text longer than `length` (and a little leeway) is cut at a word, with
 * "..." after it. */
export function truncate(text: string, length = 255, leeway = 5): string {
	const letters = [...text];
	if (letters.length <= length + leeway) return text;
	const cut = letters.slice(0, length - 3).join('');
	const space = cut.lastIndexOf(' ');
	return `${space === -1 ? cut : cut.slice(0, space)}...`;
}
