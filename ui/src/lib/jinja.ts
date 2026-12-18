/**
 * What the Python UI's templates made of a JSON value, where a page shows one as they did: Jinja's
 * `{% if value %}` (Python's truthiness), `{{ value }}` (Python's str), `==`, `| int` and `| tojson`.
 * Pure, and held to Jinja's own answers in the tests.
 *
 * The values come from JSON, so only its kinds are covered. A number read in the browser has lost
 * whether Python had it as an int or a float: 1.0 shows as 1 here, as 1.0 there. The pipeline's
 * counts and sizes are ints.
 */
import * as py from './python.ts';

/** `{% if value %}`: None, False, 0, '' and an empty list or dict are false. */
export function truthy(value: unknown): boolean {
	if (value === null || value === undefined || value === false || value === 0 || value === '')
		return false;
	if (Array.isArray(value)) return value.length > 0;
	if (typeof value === 'object') return Object.keys(value).length > 0;
	return true;
}

/**
 * `{{ value }}`: Python's str of it. A key the dict does not have is Jinja's Undefined, shown as
 * nothing; None, True and False are spelt as Python spells them; a number with a fraction as
 * Python's repr ("1e-05"). A whole number is written as an int (JSON.parse cannot tell 1 from
 * 1.0). A list or dict, which Python shows in its own notation, is shown as JSON: the pipeline
 * puts none where a page shows one.
 */
export function shown(value: unknown): string {
	if (value === undefined) return '';
	if (value === null) return 'None';
	if (value === true) return 'True';
	if (value === false) return 'False';
	if (typeof value === 'string') return value;
	if (typeof value === 'number')
		return Number.isInteger(value) ? String(value) : py.floatRepr(value);
	return JSON.stringify(value);
}

/**
 * `{{ value | urlencode }}`: a string quoted with `/` kept; a dict as a query (`k=v&…`, each part
 * quoted whole, a space as `+`); a list as one of its pairs; None, a bool or a number as `{{ }}`
 * writes it, quoted; a missing key nothing. It throws where Jinja raised (a list of no pairs).
 */
export function urlencode(value: unknown): string {
	if (value === undefined) return '';
	if (typeof value === 'string') return py.quote(value);
	const part = (x: unknown) =>
		py.quote(typeof x === 'string' ? x : shown(x), '').replaceAll('%20', '+');
	let pairs: [unknown, unknown][];
	if (Array.isArray(value)) {
		pairs = value.map((pair) => {
			const items = typeof pair === 'string' ? [...pair] : Array.isArray(pair) ? pair : [];
			if (items.length !== 2) throw new TypeError('not a pair');
			return [items[0], items[1]];
		});
	} else if (value !== null && typeof value === 'object') pairs = Object.entries(value);
	else return py.quote(shown(value));
	return pairs.map(([k, v]) => `${part(k)}=${part(v)}`).join('&');
}

/**
 * `{{ value | join(sep) }}`: what iterating it gives (a list's items, a string's characters, a
 * dict's keys; a missing key nothing), each shown as `{{ }}` shows it, between `sep`. Anything else
 * (None, a number) is nothing here, where Python raised.
 */
export function joined(value: unknown, sep: string): string {
	const items =
		typeof value === 'string'
			? [...value]
			: Array.isArray(value)
				? value
				: value !== null && typeof value === 'object'
					? Object.keys(value)
					: [];
	return items.map(shown).join(sep);
}

/**
 * `{% if a == b %}`: Python's equality of JSON values. True is 1 and False is 0; a list or dict is
 * equal to one with equal items (a dict's in any order); a missing key (Jinja's Undefined) only to
 * another.
 */
export function equal(a: unknown, b: unknown): boolean {
	const x = typeof a === 'boolean' ? Number(a) : a;
	const y = typeof b === 'boolean' ? Number(b) : b;
	if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return x === y;
	if (Array.isArray(x) || Array.isArray(y)) {
		if (!Array.isArray(x) || !Array.isArray(y) || x.length !== y.length) return false;
		return x.every((item, i) => equal(item, y[i]));
	}
	const keys = Object.keys(x);
	return (
		keys.length === Object.keys(y).length &&
		keys.every((key) =>
			equal((x as Record<string, unknown>)[key], (y as Record<string, unknown>)[key])
		)
	);
}

/**
 * `{{ value | int }}`: Python's int() of it, else int() of its float() (so "3.7" is 3), else 0 (so
 * are "nan", "inf" and None). A key the dict does not have failed the Python UI's page; it is 0 here.
 */
export function int(value: unknown): bigint {
	const whole = py.int(value);
	if (whole !== null) return whole;
	const read = typeof value === 'string' ? py.float(value) : null;
	return read !== null && Number.isFinite(read) ? BigInt(Math.trunc(read)) : 0n;
}

const BACKSLASH = String.fromCharCode(92);
const ESCAPES: Record<string, string> = {
	'"': '"',
	[BACKSLASH]: BACKSLASH,
	'\n': 'n',
	'\r': 'r',
	'\t': 't',
	'\b': 'b',
	'\f': 'f'
};

/** `\uXXXX`, as Python writes one: four lowercase hex digits. */
function unit(code: number): string {
	return `${BACKSLASH}u${code.toString(16).padStart(4, '0')}`;
}

/** json.dumps' string, ensure_ascii as by default: anything but printable ASCII as \uXXXX, a
 * character beyond U+FFFF as its two UTF-16 units. */
function quoted(text: string): string {
	let out = '"';
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		const code = text.charCodeAt(i);
		if (c in ESCAPES) out += BACKSLASH + ESCAPES[c];
		else if (code < 0x20 || code > 0x7e) out += unit(code);
		else out += c;
	}
	return `${out}"`;
}

function dumped(value: unknown, indent: number, depth: number): string {
	if (value === null || value === undefined) return 'null';
	if (value === true) return 'true';
	if (value === false) return 'false';
	if (typeof value === 'number') return String(value);
	if (typeof value === 'string') return quoted(value);
	const inner = ' '.repeat(indent * (depth + 1));
	const outer = ' '.repeat(indent * depth);
	if (Array.isArray(value)) {
		if (value.length === 0) return '[]';
		const items = value.map((item) => inner + dumped(item, indent, depth + 1));
		return `[\n${items.join(',\n')}\n${outer}]`;
	}
	const keys = Object.keys(value as object).sort(py.compare);
	if (keys.length === 0) return '{}';
	const items = keys.map(
		(key) =>
			`${inner}${quoted(key)}: ${dumped((value as Record<string, unknown>)[key], indent, depth + 1)}`
	);
	return `{\n${items.join(',\n')}\n${outer}}`;
}

/**
 * `{{ value | tojson(indent=2) }}`: json.dumps with its keys sorted (Jinja's default) and the
 * characters HTML minds (`<`, `>`, `&`, `'`) written as \uXXXX, which a page shows as they are.
 */
export function tojson(value: unknown, indent = 2): string {
	return dumped(value, indent, 0)
		.replaceAll('<', unit(0x3c))
		.replaceAll('>', unit(0x3e))
		.replaceAll('&', unit(0x26))
		.replaceAll("'", unit(0x27));
}
