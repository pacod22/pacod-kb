/**
 * Python's str.strip(), str.split(), str.splitlines() and str.casefold(), its order of strings,
 * and Jinja's truncate, where the UI reads, sorts or shows what the Python UI did with them:
 * JavaScript's trim() and split() take other characters for spaces and line ends, its
 * toLowerCase() folds case otherwise, and its < and lengths go by UTF-16 units.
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

/** Python's order of two strings, by code point: JavaScript's < puts U+E000 to U+FFFF after the
 * characters beyond U+FFFF, whose UTF-16 units come before them. */
export function compare(a: string, b: string): number {
	const [x, y] = [[...a], [...b]];
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
		if (d) return d;
	}
	return x.length - y.length;
}

/** Jinja's truncate filter as the Python UI's templates used it (`end` '...', leeway 5): `text`
 * cut to `length` characters, at the last space before. Characters are code points, as Python
 * counts them. */
export function truncate(text: string, length: number): string {
	const chars = [...text];
	if (chars.length <= length + 5) return text;
	const head = chars.slice(0, length - 3).join('');
	const space = head.lastIndexOf(' ');
	return (space < 0 ? head : head.slice(0, space)) + '...';
}

// What Python 3.13's str.upper() (Unicode 15.1) leaves as it is, though JavaScript's (Unicode 16
// on) gives it a capital: ƛ and ɤ, and letters Python does not know yet.
const NO_CAPITAL =
	/[\u019B\u0264\u1C8A\uA7CD\uA7CF\uA7D3\uA7D5\uA7DB\u{10D70}-\u{10D85}\u{16EBB}-\u{16ED3}]/u;

/** str.upper() as Python 3.13 has it. (Checked against it for every character.) */
export function upper(text: string): string {
	let out = '';
	for (const c of text) out += NO_CAPITAL.test(c) ? c : c.toUpperCase();
	return out;
}
