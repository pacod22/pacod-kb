/**
 * Python's str.strip(), str.split(), str.splitlines() and str.casefold(), where the UI reads what
 * the Python UI read with them: JavaScript's trim() and split() take other characters for spaces
 * and line ends, and its toLowerCase() folds case otherwise.
 */
const SPACE =
	'\\t\\n\\v\\f\\r \\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const STRIPPED = new RegExp(`^[${SPACE}]+|[${SPACE}]+$`, 'g');
const SPACES = new RegExp(`[${SPACE}]+`);

/** Where str.splitlines() ends a line. */
export const LINE_END = /\r\n|[\n\v\f\r\x1c\x1d\x1e\x85\u2028\u2029]/;

export function strip(text: string): string {
	return text.replace(STRIPPED, '');
}

/** str.split() with no separator: the words between spaces. */
export function words(text: string): string[] {
	return text.split(SPACES).filter(Boolean);
}

// What casefold() leaves as it is, though JavaScript's cases would change it; and Cherokee, which it
// folds to its capitals.
const KEPT = new Set(['ı']);
const CHEROKEE = /[Ꭰ-Ᏽᏸ-ᏽꭰ-ꮿ]/;

/**
 * str.casefold(), one character at a time as it is: ß and ẞ are ss, ς is σ, ı stays ı. (Checked
 * against Python 3.13's for every character of Unicode 15.1.)
 */
export function casefold(text: string): string {
	let out = '';
	for (const c of text)
		out += KEPT.has(c)
			? c
			: CHEROKEE.test(c)
				? c.toUpperCase()
				: c.toLowerCase().toUpperCase().toLowerCase();
	return out;
}
