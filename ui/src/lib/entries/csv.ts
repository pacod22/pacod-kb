/**
 * Tables that other programs export, as CSV: what a file says, and which of its columns go with
 * which of a type's fields (web/tables.py, ported). Python's csv module read the files there; its
 * reader is written out here as it reads (not strict, `"` around a cell, lines as io.StringIO
 * splits them), so that a file makes the same rows, on the same lines, or the same refusal.
 */
import type { EntryField } from '#lib/api/levels.ts';
import { utf16, utf8 } from '#lib/decoding.ts';
import { casefold, strip, words } from '#lib/python.ts';
import { truncate } from './fields.ts';

export const BYTES_MAX = 5_000_000;
export const ROWS_MAX = 2000; // as kb_api/importing.py says too
export const COLUMNS_MAX = 100;

/** Where a column can go, besides `f.` and a field's key. */
export const TITLE = 'title';

export type Field = Pick<EntryField, 'key' | 'label' | 'kind' | 'long'>;

/** The file cannot be read, with a sentence for the person. */
export class NotATable extends Error {}

export interface Table {
	columns: string[];
	/** As many cells each as there are columns. */
	rows: string[][];
	/** Where in the file each row begins. */
	lines: number[];
}

export function read(data: Uint8Array): Table {
	if (data.length > BYTES_MAX)
		throw new NotATable(`The file is too large: ${Math.floor(BYTES_MAX / 1_000_000)} MB at most.`);
	if (begins(data, [0x50, 0x4b, 0x03, 0x04]) || begins(data, [0xd0, 0xcf, 0x11, 0xe0]))
		throw new NotATable('This is a spreadsheet. Save it as CSV first, and choose that file.');
	const text = textOf(data);
	if (text.includes('\0')) throw new NotATable('This is not a CSV file.');
	const found = records(text);
	if (!found.length) throw new NotATable('There is nothing in this file.');
	const [[, names], ...rows] = found;
	if (names.length > COLUMNS_MAX)
		throw new NotATable(`There are too many columns: ${COLUMNS_MAX} at most.`);
	if (!rows.length)
		throw new NotATable('There is only one line in this file: the names of the columns.');
	if (rows.length > ROWS_MAX)
		throw new NotATable(
			`There are ${rows.length} rows. Split the file: ${ROWS_MAX} at most in one go.`
		);
	const width = names.length;
	return {
		columns: names.map((name, n) => words(name).join(' ') || `Column ${n + 1}`),
		rows: rows.map(([, cells]) => Array.from({ length: width }, (_, n) => cells[n] ?? '')),
		lines: rows.map(([line]) => line)
	};
}

/** What a column holds, for example: its first three cells that are not blank, cut short. */
export function sample(table: Table, column: number): string {
	return table.rows
		.map((row) => row[column])
		.filter((cell) => strip(cell))
		.slice(0, 3)
		.map((cell) => truncate(cell, 40))
		.join('; ');
}

// ---- bytes ------------------------------------------------------------------------------------

const begins = (data: Uint8Array, start: number[]) => start.every((b, n) => data[n] === b);

function textOf(data: Uint8Array): string {
	try {
		if (begins(data, [0xff, 0xfe])) return utf16(data);
		if (begins(data, [0xfe, 0xff])) return utf16(data, true);
		// A byte order mark first is left out, as Python's utf-8-sig does.
		return utf8(data);
	} catch {
		// What older programs write on Windows, where letters have one byte each.
		const cyrillic = oneByte(data, CP1251);
		return isCyrillic(cyrillic) ? cyrillic : oneByte(data, CP1252);
	}
}

// Bytes 0x80 to 0xff as Python's cp1251 and cp1252 decode them, U+FFFD for a byte they have no
// letter for (the WHATWG decoders give C1 controls there).
const CP1251 =
	'\u0402\u0403\u201a\u0453\u201e\u2026\u2020\u2021\u20ac\u2030\u0409\u2039\u040a\u040c\u040b\u040f\u0452\u2018\u2019\u201c\u201d\u2022\u2013\u2014\ufffd\u2122\u0459\u203a\u045a\u045c\u045b\u045f\u00a0\u040e\u045e\u0408\u00a4\u0490\u00a6\u00a7\u0401\u00a9\u0404\u00ab\u00ac\u00ad\u00ae\u0407\u00b0\u00b1\u0406\u0456\u0491\u00b5\u00b6\u00b7\u0451\u2116\u0454\u00bb\u0458\u0405\u0455\u0457\u0410\u0411\u0412\u0413\u0414\u0415\u0416\u0417\u0418\u0419\u041a\u041b\u041c\u041d\u041e\u041f\u0420\u0421\u0422\u0423\u0424\u0425\u0426\u0427\u0428\u0429\u042a\u042b\u042c\u042d\u042e\u042f\u0430\u0431\u0432\u0433\u0434\u0435\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044b\u044c\u044d\u044e\u044f';
const CP1252 =
	'\u20ac\ufffd\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\ufffd\u017d\ufffd\ufffd\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\ufffd\u017e\u0178\u00a0\u00a1\u00a2\u00a3\u00a4\u00a5\u00a6\u00a7\u00a8\u00a9\u00aa\u00ab\u00ac\u00ad\u00ae\u00af\u00b0\u00b1\u00b2\u00b3\u00b4\u00b5\u00b6\u00b7\u00b8\u00b9\u00ba\u00bb\u00bc\u00bd\u00be\u00bf\u00c0\u00c1\u00c2\u00c3\u00c4\u00c5\u00c6\u00c7\u00c8\u00c9\u00ca\u00cb\u00cc\u00cd\u00ce\u00cf\u00d0\u00d1\u00d2\u00d3\u00d4\u00d5\u00d6\u00d7\u00d8\u00d9\u00da\u00db\u00dc\u00dd\u00de\u00df\u00e0\u00e1\u00e2\u00e3\u00e4\u00e5\u00e6\u00e7\u00e8\u00e9\u00ea\u00eb\u00ec\u00ed\u00ee\u00ef\u00f0\u00f1\u00f2\u00f3\u00f4\u00f5\u00f6\u00f7\u00f8\u00f9\u00fa\u00fb\u00fc\u00fd\u00fe\u00ff';

function oneByte(data: Uint8Array, high: string): string {
	let out = '';
	for (const b of data) out += b < 0x80 ? String.fromCharCode(b) : high[b - 0x80];
	return out;
}

/**
 * Whether most letters that are not English stand next to each other: in Cyrillic words they
 * do, the accents of Western languages mostly stand alone.
 */
function isCyrillic(text: string): boolean {
	const foreign = text.match(/(?![\0-\x7f])\p{L}/gu)?.length ?? 0;
	const inside = (text.match(/[Ѐ-ӿ]{3,}/g) ?? []).reduce((n, x) => n + x.length, 0);
	return inside > foreign / 2;
}

// ---- cells ------------------------------------------------------------------------------------

/** Every record that is not blank, with the line it begins on. */
function records(text: string): [number, string[]][] {
	let skipped = 0;
	let separator: string;
	// Excel's own way to name the separator.
	const named = /^sep=([^\n])\r?\n/u.exec(text);
	if (named) {
		[text, skipped, separator] = [text.slice(named[0].length), 1, named[1]];
		// Python's csv takes neither for one (the Python UI failed there).
		if (separator === '\r' || separator === '"') throw new NotATable('This is not a CSV file.');
	} else separator = separatorOf(text);
	const found: [number, string[]][] = [];
	const reader = new Reader(text, separator);
	let first = 1;
	try {
		for (let cells = reader.next(); cells; cells = reader.next()) {
			if (cells.some((c) => strip(c))) found.push([first + skipped, cells]);
			first = reader.lineNum + 1;
		}
	} catch (e) {
		if (!(e instanceof CsvError)) throw e;
		throw new NotATable(`This is not a CSV file: line ${first + skipped} is wrong.`);
	}
	return found;
}

/** What stands between the cells: what divides the first lines the most evenly. */
function separatorOf(text: string): string {
	const score = (separator: string): [number, number] => {
		const reader = new Reader(text, separator);
		const counts: number[] = [];
		try {
			for (let n = 0; n < 30; n++) {
				const cells = reader.next();
				if (!cells) break;
				if (cells.length) counts.push(cells.length);
			}
		} catch (e) {
			if (e instanceof CsvError) return [0, 0];
			throw e;
		}
		if (!counts.length || counts[0] < 2) return [0, 0];
		return [counts.filter((c) => c === counts[0]).length, counts[0]];
	};
	// The first of the best, as Python's max() takes it.
	let best = { separator: ',', score: score(',') };
	for (const separator of [';', '\t', '|']) {
		const [even, cells] = score(separator);
		if (even > best.score[0] || (even === best.score[0] && cells > best.score[1]))
			best = { separator, score: [even, cells] };
	}
	return best.separator;
}

class CsvError extends Error {}

/** Python's csv.field_size_limit(): a longer cell is no CSV. */
const FIELD_LIMIT = 131_072;

// Where Python's csv reader (Modules/_csv.c) is, between two characters.
const START_RECORD = 0;
const START_FIELD = 1;
const IN_FIELD = 2;
const IN_QUOTED_FIELD = 3;
const QUOTE_IN_QUOTED_FIELD = 4;
const EAT_CRNL = 5;
/** The end of a line, as the C reader marks it: no character. */
const EOL = '';

/**
 * Python's csv.reader with its default dialect but for the separator, over the lines that
 * io.StringIO(newline="") gives: one ends after \n, \r or \r\n.
 */
class Reader {
	/** How many lines were read so far. */
	lineNum = 0;
	private at = 0;
	private state = START_RECORD;
	private fields: string[] = [];
	private field = '';
	/** The field's length in characters, as Python counts them. */
	private size = 0;

	private readonly text: string;
	private readonly separator: string;

	constructor(text: string, separator: string) {
		this.text = text;
		this.separator = separator;
	}

	/** The next record; null at the end. */
	next(): string[] | null {
		this.fields = [];
		this.field = '';
		this.size = 0;
		this.state = START_RECORD;
		do {
			const line = this.line();
			if (line === null) {
				// The end of the file inside a record ends the record.
				if (this.size !== 0 || this.state === IN_QUOTED_FIELD) {
					this.save();
					break;
				}
				return null;
			}
			this.lineNum++;
			for (const c of line) this.take(c);
			this.take(EOL);
		} while (this.state !== START_RECORD);
		return this.fields;
	}

	private line(): string | null {
		const text = this.text;
		if (this.at >= text.length) return null;
		let end = this.at;
		while (end < text.length) {
			const c = text[end++];
			if (c === '\n') break;
			if (c === '\r') {
				if (text[end] === '\n') end++;
				break;
			}
		}
		const line = text.slice(this.at, end);
		this.at = end;
		return line;
	}

	private take(c: string): void {
		const ends = c === '\n' || c === '\r' || c === EOL;
		switch (this.state) {
			case START_RECORD:
				if (c === EOL) return; // a blank line: a record of no cells
				if (c === '\n' || c === '\r') {
					this.state = EAT_CRNL;
					return;
				}
				this.state = START_FIELD;
			// falls through
			case START_FIELD:
				if (ends) this.end(c);
				else if (c === '"') this.state = IN_QUOTED_FIELD;
				else if (c === this.separator) this.save();
				else {
					this.add(c);
					this.state = IN_FIELD;
				}
				return;
			case IN_FIELD:
				if (ends) this.end(c);
				else if (c === this.separator) {
					this.save();
					this.state = START_FIELD;
				} else this.add(c);
				return;
			case IN_QUOTED_FIELD:
				if (c === EOL) return;
				if (c === '"') this.state = QUOTE_IN_QUOTED_FIELD;
				else this.add(c);
				return;
			case QUOTE_IN_QUOTED_FIELD:
				if (c === '"') {
					this.add(c); // "" is "
					this.state = IN_QUOTED_FIELD;
				} else if (c === this.separator) {
					this.save();
					this.state = START_FIELD;
				} else if (ends) this.end(c);
				else {
					// Not strict: what follows the closing quote is part of the cell.
					this.add(c);
					this.state = IN_FIELD;
				}
				return;
			case EAT_CRNL:
				if (c === '\n' || c === '\r') return;
				if (c === EOL) this.state = START_RECORD;
				else throw new CsvError('new-line character seen in unquoted field');
		}
	}

	/** The end of a line, or a line break: the cell is done, and with the line the record. */
	private end(c: string): void {
		this.save();
		this.state = c === EOL ? START_RECORD : EAT_CRNL;
	}

	private add(c: string): void {
		if (this.size >= FIELD_LIMIT) throw new CsvError('field larger than field limit');
		this.field += c;
		this.size++;
	}

	private save(): void {
		this.fields.push(this.field);
		this.field = '';
		this.size = 0;
	}
}

// ---- which column is which --------------------------------------------------------------------

// Names for the same thing, as address books and spreadsheets use them; the closest first.
const NAMES = [
	new Set(['name', 'fullname', 'displayname']),
	new Set(['title', 'subject', 'heading'])
];
const FIRST_NAME = new Set(['firstname', 'givenname', 'forename']);
const LAST_NAME = new Set(['lastname', 'familyname', 'surname']);
const SAME = [
	['email', 'emailaddress', 'mail'],
	['mobile', 'mobilephone', 'cell', 'cellphone'],
	['phone', 'phonenumber', 'telephone', 'businessphone', 'workphone', 'mobile', 'mobilephone',
	 'cell', 'cellphone'],
	['web', 'website', 'webpage', 'homepage', 'url', 'link'],
	['organisation', 'organization', 'organisationname', 'organizationname', 'company',
	 'companyname', 'employer', 'firm'],
	['role', 'position', 'jobtitle', 'job', 'function', 'organizationtitle'],
	['notes', 'note', 'comment', 'comments', 'remarks'],
	['about', 'description', 'summary'],
	['tags', 'labels', 'keywords', 'categories', 'topics'],
	['status', 'state'],
	['start', 'starts', 'startdate', 'begins', 'from'],
	['end', 'ends', 'enddate', 'finish', 'until'],
	['date', 'day', 'when'],
	['place', 'location', 'city'],
	['price', 'cost', 'amount', 'fee']
].map((names) => new Set(names)); // prettier-ignore
const BY_KIND: Record<string, string> = {
	email: 'email',
	phone: 'phone',
	web: 'website',
	tags: 'tags'
};

/** “E-mail 1 - Value” and “Email” are the same. */
function bare(name: string): string {
	const letters = [...casefold(name.normalize('NFKD'))].filter((c) => /\p{L}/u.test(c));
	return letters.join('').replace(/value$/, '');
}

/** How far two names are apart; null: they have nothing to do with each other. */
function distance(one: string, other: string): number | null {
	const n = SAME.findIndex((names) => names.has(one) && names.has(other));
	return n === -1 ? null : n;
}

/** Where each column goes: `title`, `f.` and a field's key, or nowhere (blank). */
export function guess(columns: string[], fields: Field[], titleLabel: string): string[] {
	const bared = columns.map(bare);
	const out = columns.map(() => '');
	const open = new Map(fields.map((f) => [f.key, f])); // those no column goes to yet
	const take = (n: number, field: Field) => {
		out[n] = `f.${field.key}`;
		open.delete(field.key);
	};
	// First what is called the same, then the title, then what is called alike.
	const title = bare(titleLabel);
	bared.forEach((name, n) => {
		if (name && name === title && !out.includes(TITLE)) out[n] = TITLE;
		else if (name) {
			const same = [...open.values()].find((f) => name === bare(f.label) || name === f.key);
			if (same) take(n, same);
		}
	});
	if (!out.includes(TITLE)) {
		const free = bared.flatMap((name, n) => (out[n] ? [] : [{ n, name }]));
		const [full, other] = NAMES.map((names) =>
			free.filter((x) => names.has(x.name)).map((x) => x.n)
		);
		const parts = free
			.filter((x) => FIRST_NAME.has(x.name) || LAST_NAME.has(x.name))
			.map((x) => x.n);
		for (const n of full.length ? full.slice(0, 1) : parts.length ? parts : other.slice(0, 1))
			out[n] = TITLE;
	}
	bared.forEach((name, n) => {
		if (out[n] || !name) return;
		let closest: { far: number; field: Field } | null = null;
		for (const field of open.values())
			for (const called of [bare(field.label), BY_KIND[field.kind] ?? '']) {
				const far = distance(name, called);
				if (far !== null && (closest === null || far < closest.far)) closest = { far, field };
			}
		if (closest) take(n, closest.field);
	});
	if (!out.includes(TITLE) && out.includes('')) out[out.indexOf('')] = TITLE;
	return out;
}

/** A row as kb-api takes it in. */
export interface Row {
	title: string;
	cells: Record<string, string>;
}

/** The rows as kb-api takes them in, the columns `going` where each of them does. */
export function rows(table: Table, going: string[], fields: Field[]): Row[] {
	const kinds = new Map(fields.map((f) => [`f.${f.key}`, f]));
	const joined = (cells: string[], field: Field) => {
		const filled = cells.filter((c) => strip(c));
		if (field.kind === 'tags' || field.kind === 'link') return filled.join(';');
		return field.long ? filled.join('\n') : (filled[0] ?? '');
	};
	return table.rows.map((cells) => {
		const held = new Map<string, string[]>();
		going.forEach((where, n) => held.set(where, [...(held.get(where) ?? []), cells[n]]));
		const title = (held.get(TITLE) ?? []).map(strip).filter(Boolean).join(' ');
		const out: Record<string, string> = {};
		for (const [where, field] of kinds) {
			const cell = held.has(where) ? joined(held.get(where) ?? [], field) : '';
			if (cell) out[field.key] = cell;
		}
		// 2000 characters as Python counts them: a letter of two halves is not cut in two.
		return { title: [...title].slice(0, 2000).join(''), cells: out };
	});
}
