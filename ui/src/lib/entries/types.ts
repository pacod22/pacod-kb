/**
 * A type's form (web/routers/entry_types.py): what is in it, what its buttons do to it, and what
 * kb-api is sent when it is saved. While someone builds a type everything is in the form, and
 * nothing is kept until it is saved. The form's controls are named `field.` + number + `.` +
 * what they say; what most types never need is folded away, and whether a fold is open is in the
 * form too (`fold.` + its name, `field.` + number + `.open`).
 *
 * In a browser the form changes itself; without one, each of its buttons posts it whole and gets
 * it back changed, as the Python UI did: the same functions do both.
 */
import type { EntryType, FieldKind, View } from '#lib/api/levels.ts';
import { TYPE_ICONS } from '#lib/levels/icons.ts';
import { KINDS, VIEWS } from './fields.ts';

export const FIELDS_MAX = 60;

export type Mark = 'board_by' | 'starts' | 'ends';
const MARK_NAMES: readonly Mark[] = ['board_by', 'starts', 'ends'];
/** What a field of each kind can be marked as: some views go by it. */
const MARKS: Partial<Record<string, readonly Mark[]>> = {
	choice: ['board_by'],
	date: ['starts', 'ends']
};

/** One of the type's fields, as the form has it. */
export interface FormField {
	/** Blank until kb-api has kept it: kb-api gives it one from its name. */
	key: string;
	label: string;
	kind: FieldKind;
	required: boolean;
	/** As the form sent it: kb-api says whether it is one it knows. */
	shown_to: string;
	hidden: boolean;
	hint: string;
	long: boolean;
	choices: string[];
	to: string[];
	in_lists: boolean;
	watched: boolean;
	/** What a view takes it for (`board_by`, `starts`, `ends`), or nothing. */
	marks: Mark | '';
	/** Whether what most fields never need is shown. */
	open: boolean;
}

/** A type, as the form has it. */
export interface Draft {
	name: string;
	plural: string;
	about: string;
	icon: string;
	title_label: string;
	/** The first is the one its lists open as. */
	views: View[];
	people: boolean;
	fields: FormField[];
}

/** Whether the type's own folds are open: its icons, and the rest of what it is. */
export interface Folds {
	icons: boolean;
	more: boolean;
}

/** What the form has, as a page shows it: from the type, or as the form was sent back. */
export interface Shown {
	of: Draft;
	/** Blank for a new one. */
	typeId: string;
	/** The one the form was made from: kb-api refuses to save over a later one. */
	version: number;
	/** One of the installation's that its file still decides: saving it here takes it over. */
	followsFile: boolean;
	folds: Folds;
}

export function blankField(): FormField {
	return {
		key: '',
		label: '',
		kind: 'text',
		required: false,
		shown_to: 'agents',
		hidden: false,
		hint: '',
		long: false,
		choices: [],
		to: [],
		in_lists: false,
		watched: false,
		marks: '',
		open: false
	};
}

export function blankType(): Draft {
	return {
		name: '',
		plural: '',
		about: '',
		icon: 'tag',
		title_label: 'Title',
		views: ['table', 'cards'],
		people: false,
		fields: [blankField()]
	};
}

// Python's str.strip(), str.splitlines() and str.casefold(), as the Python UI read the form with
// them: JavaScript's trim() and split() take other characters for spaces and line ends.
const SPACE =
	'\\t\\n\\v\\f\\r \\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const STRIPPED = new RegExp(`^[${SPACE}]+|[${SPACE}]+$`, 'g');
const LINE_END = /\r\n|[\n\v\f\r\x1c\x1d\x1e\x85\u2028\u2029]/;

export function strip(text: string): string {
	return text.replace(STRIPPED, '');
}

/** Near enough Python's casefold() for telling two choices apart: ß is ss, as there. */
export function folded(text: string): string {
	return text.toUpperCase().toLowerCase();
}

const has = (record: object, key: string) => Object.hasOwn(record, key);

/** The type as it is in the form. A name sent more than once counts as its last value. */
export function read(form: FormData): Draft {
	const text = (name: string) => {
		const value = form.getAll(name).at(-1);
		return typeof value === 'string' ? strip(value) : '';
	};
	const fields: FormField[] = [];
	for (let n = 0; form.has(`field.${n}.kind`) && n < FIELDS_MAX; n++) {
		const at = `field.${n}.`;
		const kind = text(`${at}kind`);
		const marks = text(`${at}marks`);
		fields.push({
			key: text(`${at}key`),
			label: text(`${at}label`),
			kind: has(KINDS, kind) ? (kind as FieldKind) : 'text',
			required: form.has(`${at}required`) && kind !== 'file' && kind !== 'yes_no',
			shown_to: text(`${at}shown_to`) || 'agents',
			hidden: form.has(`${at}hidden`),
			hint: text(`${at}hint`),
			long: form.has(`${at}long`) && kind === 'text',
			choices:
				kind === 'choice'
					? text(`${at}choices`)
							.split(LINE_END)
							.map(strip)
							.filter((x) => x)
					: [],
			to:
				kind === 'link'
					? form.getAll(`${at}to`).filter((x): x is string => typeof x === 'string')
					: [],
			in_lists: form.has(`${at}in_lists`),
			watched: form.has(`${at}watched`) && kind === 'web',
			marks: (has(MARKS, kind) ? MARKS[kind]! : []).includes(marks as Mark) ? (marks as Mark) : '',
			open: form.has(`${at}open`)
		});
	}
	// In the order they came: the form has them in the type's, which its lists show them in.
	const ticked = [
		...new Set(
			form.getAll('views').filter((v): v is View => typeof v === 'string' && has(VIEWS, v))
		)
	];
	const view = text('view');
	const first: View = has(VIEWS, view) ? (view as View) : (ticked[0] ?? 'table');
	return {
		name: text('name'),
		plural: text('plural'),
		about: text('about'),
		icon: text('icon') || 'tag',
		title_label: text('title_label') || 'Title',
		views: [first, ...ticked.filter((v) => v !== first)],
		people: form.has('people'),
		fields
	};
}

/**
 * What a button of the form does to it: `add`, or `up`, `down` or `drop` and the number of a
 * field. Anything else does nothing; a field kb-api keeps already is never dropped (it can be
 * marked as no longer used).
 */
export function apply(of: Draft, what: string): void {
	move(of.fields, what, blankField);
}

/** `apply` on any list of fields, the form's in a browser too; `blank` makes a new one. */
export function move<F extends { key: string }>(fields: F[], what: string, blank: () => F): void {
	if (what === 'add') {
		if (fields.length < FIELDS_MAX) fields.push(blank());
		return;
	}
	const dash = what.indexOf('-');
	const verb = dash < 0 ? what : what.slice(0, dash);
	const digits = dash < 0 ? '' : what.slice(dash + 1);
	if (!/^[0-9]+$/.test(digits) || Number(digits) >= fields.length) return;
	const n = Number(digits);
	if (verb === 'drop' && !fields[n].key) fields.splice(n, 1);
	else if (verb === 'up' && n > 0) [fields[n - 1], fields[n]] = [fields[n], fields[n - 1]];
	else if (verb === 'down' && n < fields.length - 1)
		[fields[n + 1], fields[n]] = [fields[n], fields[n + 1]];
}

/** A choice with nothing to choose from, or two choices alike, is shown open: it wants something. */
export function opened(of: Draft): Draft {
	for (const f of of.fields) {
		const choices = f.choices.map(folded);
		if (f.kind === 'choice' && (!choices.length || new Set(choices).size < choices.length))
			f.open = true;
	}
	return of;
}

/** What is missing, said as whoever fills in the form needs to hear it. */
export function problems(of: Draft): string[] {
	const told: string[] = [];
	if (!of.name || !of.plural) told.push('The type needs a name, for one and for many.');
	if (of.fields.some((f) => !f.label)) told.push('Every field needs a name.');
	for (const f of of.fields)
		if (f.kind === 'choice' && !f.choices.length)
			told.push(`“${f.label}” needs something to choose from.`);
	return told;
}

/**
 * The type as kb-api keeps it: it names the fields marked for something, those without a key yet
 * by their number (`#2`). What only the form has (marks, folds) is left out.
 */
export function kept(of: Draft) {
	const named = Object.fromEntries(
		MARK_NAMES.map((what) => {
			const n = of.fields.findIndex((f) => f.marks === what);
			return [what, n < 0 ? '' : of.fields[n].key || `#${n}`];
		})
	) as Record<Mark, string>;
	return {
		name: of.name,
		plural: of.plural,
		about: of.about,
		icon: of.icon,
		title_label: of.title_label,
		views: of.views,
		people: of.people,
		...named,
		fields: of.fields.map((f) => ({
			key: f.key,
			label: f.label,
			kind: f.kind,
			required: f.required,
			shown_to: f.shown_to,
			hidden: f.hidden,
			hint: f.hint,
			long: f.long,
			choices: f.choices,
			to: f.to,
			in_lists: f.in_lists,
			watched: f.watched
		}))
	};
}

/** A type kb-api keeps, for the form: its fields marked for what its views take them for. */
export function marked(type: EntryType): Draft {
	const marks = new Map<string, Mark>();
	for (const what of MARK_NAMES) if (type[what]) marks.set(type[what], what);
	return {
		name: type.name,
		plural: type.plural,
		about: type.about,
		icon: type.icon,
		title_label: type.title_label,
		views: type.views,
		people: type.people,
		fields: type.fields.map((f) => ({
			key: f.key,
			label: f.label,
			kind: f.kind,
			required: f.required,
			shown_to: f.shown_to,
			hidden: f.hidden,
			hint: f.hint,
			long: f.long,
			choices: f.choices,
			to: f.to,
			in_lists: f.in_lists,
			watched: f.watched,
			marks: marks.get(f.key) ?? '',
			open: false
		}))
	};
}

/** What a list of types says of each after its title: the fields still used, by name. */
export function fieldsOf(type: EntryType): string {
	if (!type.fields.length) return '';
	return `, ${type.fields
		.filter((f) => !f.hidden)
		.map((f) => f.label)
		.join(', ')}`;
}

/** The views in the order the form offers them: the type's own first, in its order. */
export function viewOrder(views: View[]): View[] {
	const all = Object.keys(VIEWS) as View[];
	return [...views.filter((v) => all.includes(v)), ...all.filter((v) => !views.includes(v))];
}

/** The icon the form shows as chosen: one the UI does not have is a tag, and is saved as one. */
export function iconOf(name: string): string {
	return (TYPE_ICONS as readonly string[]).includes(name) ? name : 'tag';
}
