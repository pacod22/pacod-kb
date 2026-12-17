/**
 * A space as one file (kb_api/exporting.py), as web/routers/exporting.py took one in: what the
 * file says, or why it cannot be taken in; and the name it is kept under.
 *
 * Python's json.loads() read the bytes; JSON.parse() does here, after the same choice of encoding
 * (UTF-8 with or without its mark, UTF-16 by its mark or its zeros). What it read and this does
 * not: UTF-32, halves of letters written as UTF-8, NaN and Infinity, a version of `true`. Numbers
 * beyond 2^53 lose their last digits, as JavaScript's do; an export has none.
 */
import { utf16, utf8 } from '#lib/decoding.ts';
import { casefold } from '#lib/python.ts';

export const FORMAT = 'pacod-kb space';
export const VERSION = 1;
export const BYTES_MAX = 50_000_000;

export const NOT_AN_EXPORT = 'This is not a file that a space was exported as.';

/** What kb-api takes in; what more the file says is kb-api's to read. */
export interface SpaceFile {
	format: string;
	version: number;
	types: unknown[];
	entries: unknown[];
	[more: string]: unknown;
}

export function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The file; or why it cannot be taken in. */
export function readSpaceFile(data: Uint8Array): SpaceFile | string {
	if (data.length > BYTES_MAX)
		return `The file is too large: ${Math.floor(BYTES_MAX / 1_000_000)} MB at most.`;
	let file: unknown;
	try {
		file = JSON.parse(textOf(data));
	} catch {
		return NOT_AN_EXPORT;
	}
	if (!isObject(file) || file.format !== FORMAT) return NOT_AN_EXPORT;
	if (file.version !== VERSION)
		return 'This file was exported by another version of the knowledge base.';
	if (!Array.isArray(file.types) || !Array.isArray(file.entries)) return NOT_AN_EXPORT;
	return file as SpaceFile;
}

/** json.detect_encoding(), but for UTF-32 (refused). */
function textOf(data: Uint8Array): string {
	const [a, b, c, d] = data;
	const starts = (...bytes: number[]) => bytes.every((x, n) => data[n] === x);
	if (starts(0, 0, 0xfe, 0xff) || starts(0xff, 0xfe, 0, 0)) throw new Error('UTF-32');
	if (starts(0xfe, 0xff)) return utf16(data, true);
	if (starts(0xff, 0xfe)) return utf16(data);
	if (starts(0xef, 0xbb, 0xbf)) return utf8(data);
	if (data.length >= 4) {
		if (!a) {
			if (b) return utf16(data, true);
			throw new Error('UTF-32');
		}
		if (!b) {
			if (c || d) return utf16(data);
			throw new Error('UTF-32');
		}
	} else if (data.length === 2) {
		if (!a) return utf16(data, true);
		if (!b) return utf16(data);
	}
	return utf8(data);
}

/** The name the file is kept under: the space's, and the day (the server's) it was made. */
export function fileName(title: string, today: Date): string {
	const name =
		casefold(title)
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '') || 'space';
	const day = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
		.map((n, i) => String(n).padStart(i ? 2 : 4, '0'))
		.join('-');
	return `${name}-${day}.json`;
}
