/**
 * Python's str.strip(), str.split(), str.splitlines(), str.casefold() and str.upper(), its order
 * of strings, its len() of one, its int() and float() of a value, and its round() and repr() of a
 * float, where the UI reads, sorts or shows what the Python UI did with them: JavaScript's trim()
 * and split() take other characters for spaces and line ends, its toLowerCase() and toUpperCase()
 * fold case otherwise, its < and length go by UTF-16 units, its Number() reads other strings, and
 * it rounds and writes numbers otherwise.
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

// What Python 3.13's str.lower() (Unicode 15.1) leaves as it is, though JavaScript's (Unicode 16
// on) gives it a small letter: letters Python does not know yet.
const NO_SMALL =
	/([\u1C89\uA7CB\uA7CC\uA7CE\uA7D2\uA7D4\uA7DA\uA7DC\u{10D50}-\u{10D65}\u{16EA0}-\u{16EB8}])/u;

/** str.lower() as Python 3.13 has it: Σ is ς at a word's end, as in Python. (Checked against it
 * for every character, and for Σ among letters, marks and spaces.) */
export function lower(text: string): string {
	// Lowered a run at a time, so that Σ sees its neighbours: a letter Python does not know is no
	// letter to it, as the end of a run is none to JavaScript.
	return text
		.split(NO_SMALL)
		.map((part, i) => (i % 2 ? part : part.toLowerCase()))
		.join('');
}

// The decimal digits Python 3.13 (Unicode 15.1) reads beyond ASCII, as runs of whole tens from a
// zero (JavaScript's \p{Nd} knows digits Python does not yet); and the spaces int() and float()
// allow around a number: ASCII's six, and those beyond ASCII (not \x1c to \x1f, as strip() does).
// prettier-ignore
const DIGITS: [number, number][] = [
	[0x660, 0x669], [0x6f0, 0x6f9], [0x7c0, 0x7c9], [0x966, 0x96f], [0x9e6, 0x9ef],
	[0xa66, 0xa6f], [0xae6, 0xaef], [0xb66, 0xb6f], [0xbe6, 0xbef], [0xc66, 0xc6f],
	[0xce6, 0xcef], [0xd66, 0xd6f], [0xde6, 0xdef], [0xe50, 0xe59], [0xed0, 0xed9],
	[0xf20, 0xf29], [0x1040, 0x1049], [0x1090, 0x1099], [0x17e0, 0x17e9], [0x1810, 0x1819],
	[0x1946, 0x194f], [0x19d0, 0x19d9], [0x1a80, 0x1a89], [0x1a90, 0x1a99], [0x1b50, 0x1b59],
	[0x1bb0, 0x1bb9], [0x1c40, 0x1c49], [0x1c50, 0x1c59], [0xa620, 0xa629], [0xa8d0, 0xa8d9],
	[0xa900, 0xa909], [0xa9d0, 0xa9d9], [0xa9f0, 0xa9f9], [0xaa50, 0xaa59], [0xabf0, 0xabf9],
	[0xff10, 0xff19], [0x104a0, 0x104a9], [0x10d30, 0x10d39], [0x11066, 0x1106f],
	[0x110f0, 0x110f9], [0x11136, 0x1113f], [0x111d0, 0x111d9], [0x112f0, 0x112f9],
	[0x11450, 0x11459], [0x114d0, 0x114d9], [0x11650, 0x11659], [0x116c0, 0x116c9],
	[0x11730, 0x11739], [0x118e0, 0x118e9], [0x11950, 0x11959], [0x11c50, 0x11c59],
	[0x11d50, 0x11d59], [0x11da0, 0x11da9], [0x11f50, 0x11f59], [0x16a60, 0x16a69],
	[0x16ac0, 0x16ac9], [0x16b50, 0x16b59], [0x1d7ce, 0x1d7ff], [0x1e140, 0x1e149],
	[0x1e2f0, 0x1e2f9], [0x1e4f0, 0x1e4f9], [0x1e950, 0x1e959], [0x1fbf0, 0x1fbf9]
];
const WIDE_SPACE = /[\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/;
const ASCII_SPACE = /^[ \t\n\v\f\r]+|[ \t\n\v\f\r]+$/g;

/** What int() and float() read of a string: its digits as ASCII, its spaces as ' ', then stripped
 * of ASCII's spaces (CPython's _PyUnicode_TransformDecimalAndSpaceToASCII); null when it has
 * anything else beyond ASCII, which neither reads. */
function numeral(text: string): string | null {
	let out = '';
	for (const c of text) {
		const code = c.codePointAt(0)!;
		if (code < 127) out += c;
		else if (WIDE_SPACE.test(c)) out += ' ';
		else {
			const run = DIGITS.find(([first, last]) => first <= code && code <= last);
			if (!run) return null;
			out += String((code - run[0]) % 10);
		}
	}
	return out.replace(ASCII_SPACE, '');
}

const INTEGER = /^[+-]?\d(?:_?\d)*$/;
const DECIMAL = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const NAMED = /^([+-]?)(inf|infinity|nan)$/i;

/** float() of a string, or null where it raises ValueError (an underscore only between digits). */
export function float(text: string): number | null {
	const read = numeral(text);
	if (read === null || /(?:^|\D)_|_(?:\D|$)/.test(read)) return null;
	const plain = read.replaceAll('_', '');
	const named = NAMED.exec(plain);
	if (named) {
		if (named[2].toLowerCase() === 'nan') return NaN;
		return named[1] === '-' ? -Infinity : Infinity;
	}
	return DECIMAL.test(plain) ? Number(plain) : null;
}

/**
 * int() of a JSON value: a bool is 0 or 1, a number is cut to its whole part, a string is read in
 * base 10 (Python's spaces around it, an underscore between digits, any digit Python knows). Null
 * where Python raises: None, a list or dict, any other string.
 */
export function int(value: unknown): bigint | null {
	if (typeof value === 'boolean') return value ? 1n : 0n;
	if (typeof value === 'number') return Number.isFinite(value) ? BigInt(Math.trunc(value)) : null;
	if (typeof value !== 'string') return null;
	const read = numeral(value);
	return read !== null && INTEGER.test(read) ? BigInt(read.replaceAll('_', '')) : null;
}

const WHITE_SPACE =
	/^[\t\n\v\f\r \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\t\n\v\f\r \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/g;
const LAX_INTEGER = /^[+-]?\d(?:_?\d)*(?:\.0+)?$/;

/**
 * pydantic's int of a string (lax mode: what FastAPI made of a form field typed `int`): Unicode's
 * White_Space trimmed (not Python's \x1c to \x1f), a sign, ASCII digits with an underscore only
 * between two, and a fraction of zeros allowed ("5.0", not "5."). Null where pydantic refused it,
 * and also where it read a run of leading zeros leniently ("0-5" as -5, "0__5" as 5): no form
 * sends such text (a number field sends a number or nothing).
 */
export function laxInt(text: string): bigint | null {
	const read = text.replace(WHITE_SPACE, '');
	if (!LAX_INTEGER.test(read)) return null;
	return BigInt(read.replace(/\.0+$/, '').replaceAll('_', ''));
}

/**
 * urllib.parse.quote(text, safe): UTF-8, percent-encoded but for letters, digits, `_.-~` and the
 * ASCII characters of `safe` (Python leaves out the others; encodeURIComponent() also spares
 * `!'()*`), a code point at a time. It throws where Python raised: a lone surrogate.
 */
export function quote(text: string, safe = '/'): string {
	let out = '';
	for (const c of text)
		out +=
			c < '\x80' && safe.includes(c)
				? c
				: encodeURIComponent(c).replace(
						/[!'()*]/g,
						(x) => `%${x.charCodeAt(0).toString(16).toUpperCase()}`
					);
	return out;
}

// What Python 3.13's str.isprintable() (Unicode 15.1) says no to: the categories it escapes in a
// repr (other, separator but the space), and the characters it does not know yet, which
// JavaScript (Unicode 16 on) prints.
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]/u;
const NOT_YET =
	/[\u088F\u0897\u0C5C\u0CDC\u1ACF-\u1ADD\u1AE0-\u1AEB\u1B4E-\u1B4F\u1B7F\u1C89-\u1C8A\u20C1\u2427-\u2429\u2B96\u31E4-\u31E5\uA7CB-\uA7CF\uA7D2\uA7D4\uA7DA-\uA7DC\uA7F1\uFBC3-\uFBD2\uFD90-\uFD91\uFDC8-\uFDCE\u{105C0}-\u{105F3}\u{10940}-\u{10959}\u{10D40}-\u{10D65}\u{10D69}-\u{10D85}\u{10D8E}-\u{10D8F}\u{10EC2}-\u{10EC7}\u{10ED0}-\u{10ED8}\u{10EFA}-\u{10EFC}\u{11380}-\u{11389}\u{1138B}\u{1138E}\u{11390}-\u{113B5}\u{113B7}-\u{113C0}\u{113C2}\u{113C5}\u{113C7}-\u{113CA}\u{113CC}-\u{113D5}\u{113D7}-\u{113D8}\u{113E1}-\u{113E2}\u{116D0}-\u{116E3}\u{11B60}-\u{11B67}\u{11BC0}-\u{11BE1}\u{11BF0}-\u{11BF9}\u{11DB0}-\u{11DDB}\u{11DE0}-\u{11DE9}\u{11F5A}\u{13460}-\u{143FA}\u{16100}-\u{16139}\u{16D40}-\u{16D79}\u{16EA0}-\u{16EB8}\u{16EBB}-\u{16ED3}\u{16FF2}-\u{16FF6}\u{187F8}-\u{187FF}\u{18CFF}\u{18D09}-\u{18D1E}\u{18D80}-\u{18DF2}\u{1CC00}-\u{1CCFC}\u{1CD00}-\u{1CEB3}\u{1CEBA}-\u{1CED0}\u{1CEE0}-\u{1CEF0}\u{1E5D0}-\u{1E5FA}\u{1E5FF}\u{1E6C0}-\u{1E6DE}\u{1E6E0}-\u{1E6F5}\u{1E6FE}-\u{1E6FF}\u{1F6D8}\u{1F777}-\u{1F77A}\u{1F8B2}-\u{1F8BB}\u{1F8C0}-\u{1F8C1}\u{1F8D0}-\u{1F8D8}\u{1FA54}-\u{1FA57}\u{1FA89}-\u{1FA8A}\u{1FA8E}-\u{1FA8F}\u{1FABE}\u{1FAC6}\u{1FAC8}\u{1FACD}\u{1FADC}\u{1FADF}\u{1FAE9}-\u{1FAEA}\u{1FAEF}\u{1FBCB}-\u{1FBEF}\u{1FBFA}\u{2B73A}-\u{2B73F}\u{2CEA2}-\u{2CEAD}\u{323B0}-\u{33479}]/u;

/** repr() of a string: in single quotes, or double ones when it has a single quote and no double
 * one; backslashes, the quote, tabs and line ends escaped, and what Python does not print as
 * \xNN, \uNNNN or \UNNNNNNNN. (Checked against it for every character.) */
export function reprText(text: string): string {
	const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
	let out = quote;
	for (const c of text) {
		if (c === quote || c === '\\') out += '\\' + c;
		else if (c === '\t') out += '\\t';
		else if (c === '\n') out += '\\n';
		else if (c === '\r') out += '\\r';
		else if (c !== ' ' && (UNPRINTABLE.test(c) || NOT_YET.test(c))) {
			const code = c.codePointAt(0)!;
			const [mark, width] = code < 0x100 ? ['x', 2] : code < 0x10000 ? ['u', 4] : ['U', 8];
			out += '\\' + mark + code.toString(16).padStart(width, '0');
		} else out += c;
	}
	return out + quote;
}

/** repr() of a JSON value: None, True and False; a whole number as an int (JSON.parse cannot tell
 * 1 from 1.0); a list or dict in Python's notation. */
export function repr(value: unknown): string {
	if (value === null || value === undefined) return 'None';
	if (value === true) return 'True';
	if (value === false) return 'False';
	if (typeof value === 'string') return reprText(value);
	if (typeof value === 'number') return Number.isInteger(value) ? String(value) : floatRepr(value);
	if (Array.isArray(value)) return '[' + value.map(repr).join(', ') + ']';
	return (
		'{' +
		Object.entries(value as Record<string, unknown>)
			.map(([key, item]) => reprText(key) + ': ' + repr(item))
			.join(', ') +
		'}'
	);
}

/** str() of a JSON value: a string as it is, anything else as repr() writes it. */
export function str(value: unknown): string {
	return typeof value === 'string' ? value : repr(value);
}

/** text[:n]: the first n characters, as Python counts them (code points, not UTF-16 units). */
export function head(text: string, n: number): string {
	let out = '';
	let taken = 0;
	for (const c of text) {
		if (taken === n) break;
		out += c;
		taken += 1;
	}
	return out;
}

/** len(text): its characters, as Python counts them (code points, not UTF-16 units). */
export function length(text: string): number {
	let n = 0;
	for (const _ of text) n += 1;
	return n;
}

/** len(text.splitlines()): a line end after the last line starts none, and '' has none. */
export function lineCount(text: string): number {
	if (text === '') return 0;
	const parts = text.split(LINE_END);
	return parts.at(-1) === '' ? parts.length - 1 : parts.length;
}

/** A finite float as exactly what it is: ±mantissa × 2^exponent. */
function exactly(x: number): { negative: boolean; mantissa: bigint; exponent: number } {
	const view = new DataView(new ArrayBuffer(8));
	view.setFloat64(0, x);
	const bits = view.getBigUint64(0);
	const biased = Number((bits >> 52n) & 0x7ffn);
	const fraction = bits & ((1n << 52n) - 1n);
	return {
		negative: bits >> 63n === 1n,
		mantissa: biased === 0 ? fraction : fraction | (1n << 52n),
		exponent: (biased === 0 ? 1 : biased) - 1075
	};
}

/**
 * round(x, digits) of a float: the nearest number with that many decimals to x's exact binary
 * value, a tie to the even one (1.125 is 1.12, where toFixed() gives 1.13), read back as a float.
 */
export function round(x: number, digits: number): number {
	if (!Number.isFinite(x) || x === 0) return x;
	const { negative, mantissa, exponent } = exactly(x);
	if (exponent >= 0) return x;
	const scaled = mantissa * 10n ** BigInt(digits);
	const unit = 1n << BigInt(-exponent);
	let whole = scaled / unit;
	const twice = 2n * (scaled % unit);
	if (twice > unit || (twice === unit && whole % 2n === 1n)) whole += 1n;
	return Number(`${negative ? '-' : ''}${whole}e-${digits}`);
}

/**
 * '%.Nf' % x (Jinja's `"%.2f"|format(x)`): x's exact binary value to `digits` decimals, a tie to
 * the even one (0.125 is "0.12", where toFixed() gives "0.13"), every digit written (toFixed()
 * turns to an exponent from 1e21), a negative zero's sign kept ("-0.00").
 */
export function fixed(x: number, digits: number): string {
	if (Number.isNaN(x)) return 'nan';
	if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
	const { negative, mantissa, exponent } = exactly(x);
	const scale = 10n ** BigInt(digits);
	let whole: bigint;
	if (exponent >= 0) whole = (mantissa << BigInt(exponent)) * scale;
	else {
		const scaled = mantissa * scale;
		const unit = 1n << BigInt(-exponent);
		whole = scaled / unit;
		const twice = 2n * (scaled % unit);
		if (twice > unit || (twice === unit && whole % 2n === 1n)) whole += 1n;
	}
	const written = whole.toString().padStart(digits + 1, '0');
	const point = written.length - digits;
	const fraction = digits > 0 ? `.${written.slice(point)}` : '';
	return `${negative ? '-' : ''}${written.slice(0, point)}${fraction}`;
}

/**
 * repr() of a float (what `{{ x }}` shows of one): the shortest digits that read back as it, with
 * ".0" on a whole number, and an exponent of at least two digits from 1e16 on and below 1e-4.
 */
export function floatRepr(x: number): string {
	if (Number.isNaN(x)) return 'nan';
	if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
	if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
	const [written, power] = Math.abs(x).toExponential().split('e');
	const sign = x < 0 ? '-' : '';
	const digits = written.replace('.', '');
	const e = Number(power);
	if (e < -4 || e >= 16) {
		const shown = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
		return `${sign}${shown}e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`;
	}
	if (e < 0) return `${sign}0.${'0'.repeat(-e - 1)}${digits}`;
	if (e >= digits.length - 1) return `${sign}${digits}${'0'.repeat(e - digits.length + 1)}.0`;
	return `${sign}${digits.slice(0, e + 1)}.${digits.slice(e + 1)}`;
}
