/**
 * What AI agents may read of a space, in words and from a form, as web/routers/publishing.py and
 * publishing/_macros.html had it: how much a publication holds, which part of its space its rule
 * takes, the rule the form asks for, and kb-api's refusal of a field said by the field's name.
 */
import type { Counted, Item, Rule } from '#lib/api/levels.ts';
import { strip, upper } from '#lib/python.ts';

/** What the publication form shows: a publication as it is, or as the form sent it. */
export interface Shown {
	/** Blank: a new one. */
	id: string;
	version: number;
	title: string;
	summary: string;
	rule: Rule;
	/** The entries and documents its rule names one by one. */
	named: Item[];
}

/** A publication that takes nothing yet: the new one's form. */
export const BLANK: Rule = {
	whole: false,
	types: [],
	tags: [],
	documents: false,
	items: [],
	without: []
};

/** "2 entries, 1 document": what agents get. */
export function amountOf({ entries: n, documents: m }: Pick<Counted, 'entries' | 'documents'>) {
	return `${n} ${n === 1 ? 'entry' : 'entries'}, ${m} ${m === 1 ? 'document' : 'documents'}`;
}

/**
 * Which part of a space a rule takes, in words. `names`: the plurals of the types there are, by
 * their ids; a type the rule names that is not among them is left out of the words.
 */
export function partOf(rule: Rule, names: Record<string, string>): string {
	const told: string[] = [];
	if (rule.whole) told.push('everything');
	else {
		const kinds = rule.types.filter((x) => Object.hasOwn(names, x)).map((x) => names[x]);
		if (kinds.length || rule.tags.length)
			told.push(
				(kinds.length ? kinds.join(', ') : 'entries of every type') +
					(rule.tags.length ? ` tagged ${rule.tags.join(' or ')}` : '')
			);
		if (rule.documents) told.push('all documents');
		if (rule.items.length) told.push(`${rule.items.length} chosen one by one`);
	}
	// The first character a capital, as Python counts characters.
	const [first = '', ...rest] = told.join('; ');
	const but = rule.without.length ? `, but for ${rule.without.length}` : '';
	return upper(first) + rest.join('') + but;
}

/** Whether a rule also takes what is added to the space later: all but what it names one by one. */
export function laterToo(rule: Rule): boolean {
	return rule.whole || rule.types.length > 0 || rule.tags.length > 0 || rule.documents;
}

/** What a form sent under `name`, as Starlette's `form.get` read it: the last one sent. */
export function lastText(form: FormData, name: string): string {
	const value = form.getAll(name).at(-1);
	return value === undefined ? '' : String(value);
}

/** Which part of the space the form asks for (`_rule`): the ids ticked (a blank one left out),
 * the tags between commas. */
export function ruleOf(form: FormData): Rule {
	const all = (name: string) =>
		form
			.getAll(name)
			.map(String)
			.filter((x) => strip(x) !== '');
	return {
		whole: lastText(form, 'part') === 'whole',
		types: all('types'),
		tags: lastText(form, 'tags').split(',').map(strip).filter(Boolean),
		documents: form.has('documents'),
		items: all('items'),
		without: all('without')
	};
}

/** The version the form was made from; anything but a number of up to nine digits is 0. */
export function versionOf(given: string): number {
	return /^[0-9]{1,9}$/.test(given) ? Number(given) : 0;
}

const FIELD_NAMES: Record<string, string> = { title: 'Title', summary: 'Summary' };

/** kb-api's refusal, with what is wrong in which field when it says so (one line each). */
export function worded(refused: { error: string; fields: Record<string, string> }): string {
	const fields = Object.entries(refused.fields);
	if (!fields.length) return refused.error;
	return fields
		.map(([k, v]) => `${Object.hasOwn(FIELD_NAMES, k) ? FIELD_NAMES[k] : k}: ${v}`)
		.join('\n');
}
