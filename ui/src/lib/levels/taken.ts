/**
 * What a file taken in did, or would do, as the pages say it (web/templates/entries/_import.html
 * and spaces/_import.html): a table's rows, or the entries of a file a space was exported as.
 */
import type { RowTaken, Taken } from '#lib/api/levels.ts';

/** What can become of a row or an entry, in the order said, with its words and its tone. */
export const OUTCOMES: [Taken, string, string][] = [
	['add', 'to add', 'good'],
	['change', 'to change', 'info'],
	['same', 'stay the same', 'neutral'],
	['skip', 'there already', 'neutral'],
	['wrong', 'cannot be added', 'bad']
];

/** What was done: "2 added, 1 changed." */
export function doneSentence(counts: Partial<Record<Taken, number>>): string {
	let said = `${counts.add ?? 0} added`;
	if (counts.change) said += `, ${counts.change} changed`;
	if (counts.same) said += `, ${counts.same} the same as before`;
	if (counts.skip) said += `, ${counts.skip} there already`;
	if (counts.wrong) said += `, ${counts.wrong} not added`;
	return `${said}.`;
}

/** A row or an entry of which something was left out, as the table of them says it. */
export interface LeftOut {
	/** A table's row: the line of the file it begins on. */
	line?: number;
	/** An entry of a space's file: its type's name there. */
	type?: string;
	title: string;
	/** None of it is taken in. */
	all: boolean;
	/** What is left out, by its label. */
	what: string[];
	/** Why, each with its label when there is more than one, or none of it is taken in. */
	why: string[];
}

export function leftOut(
	x: RowTaken,
	labels: Record<string, string>,
	more: { line?: number; type?: string }
): LeftOut {
	const named = (key: string) => (Object.hasOwn(labels, key) ? labels[key] : key);
	const keys = Object.keys(x.left_out);
	const all = x.what === 'wrong';
	return {
		...more,
		title: x.title,
		all,
		what: keys.map(named),
		why: keys.map((key) => `${all || keys.length > 1 ? `${named(key)}: ` : ''}${x.left_out[key]}`)
	};
}
