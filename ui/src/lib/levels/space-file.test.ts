// web/routers/exporting.py's _read and the export's name, ported: each expectation is what the
// Python functions answered (the file's bytes; the names they kept a space's file under).
import { describe, expect, it } from 'vitest';
import { BYTES_MAX, NOT_AN_EXPORT, fileName, readSpaceFile } from './space-file.ts';

const b64 = (data: string) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
const read = (data: Uint8Array) => {
	const file = readSpaceFile(data);
	return typeof file === 'string' ? file : { ok: Object.keys(file).sort() };
};

const FILES: [string, string, unknown][] = [
	[
		'an export in utf-8',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'an export in utf-8-bom',
		'77u/eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'an export in utf-16',
		'//57ACIAZgBvAHIAbQBhAHQAIgA6ACAAIgBwAGEAYwBvAGQALQBrAGIAIABzAHAAYQBjAGUAIgAsACAAIgB2AGUAcgBzAGkAbwBuACIAOgAgADEALAAgACIAdAB5AHAAZQBzACIAOgAgAFsAXQAsACAAIgBlAG4AdAByAGkAZQBzACIAOgAgAFsAXQAsACAAIgBzAHAAYQBjAGUAIgA6ACAAewAiAG4AYQBtAGUAIgA6ACAAIgBTAGEAbABlAHMAIgB9AH0A',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'an export in utf-16-le',
		'ewAiAGYAbwByAG0AYQB0ACIAOgAgACIAcABhAGMAbwBkAC0AawBiACAAcwBwAGEAYwBlACIALAAgACIAdgBlAHIAcwBpAG8AbgAiADoAIAAxACwAIAAiAHQAeQBwAGUAcwAiADoAIABbAF0ALAAgACIAZQBuAHQAcgBpAGUAcwAiADoAIABbAF0ALAAgACIAcwBwAGEAYwBlACIAOgAgAHsAIgBuAGEAbQBlACIAOgAgACIAUwBhAGwAZQBzACIAfQB9AA==',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'an export in utf-16-be',
		'AHsAIgBmAG8AcgBtAGEAdAAiADoAIAAiAHAAYQBjAG8AZAAtAGsAYgAgAHMAcABhAGMAZQAiACwAIAAiAHYAZQByAHMAaQBvAG4AIgA6ACAAMQAsACAAIgB0AHkAcABlAHMAIgA6ACAAWwBdACwAIAAiAGUAbgB0AHIAaQBlAHMAIgA6ACAAWwBdACwAIAAiAHMAcABhAGMAZQAiADoAIAB7ACIAbgBhAG0AZQAiADoAIAAiAFMAYQBsAGUAcwAiAH0AfQ==',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'an export in utf-16-be-bom',
		'/v8AewAiAGYAbwByAG0AYQB0ACIAOgAgACIAcABhAGMAbwBkAC0AawBiACAAcwBwAGEAYwBlACIALAAgACIAdgBlAHIAcwBpAG8AbgAiADoAIAAxACwAIAAiAHQAeQBwAGUAcwAiADoAIABbAF0ALAAgACIAZQBuAHQAcgBpAGUAcwAiADoAIABbAF0ALAAgACIAcwBwAGEAYwBlACIAOgAgAHsAIgBuAGEAbQBlACIAOgAgACIAUwBhAGwAZQBzACIAfQB9',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'two byte order marks',
		'77u/77u/eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		'This is not a file that a space was exported as.'
	],
	[
		'not JSON',
		'Zm9ybWF0OiBwYWNvZC1rYiBzcGFjZQ==',
		'This is not a file that a space was exported as.'
	],
	[
		'bad UTF-8',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMiff99',
		'This is not a file that a space was exported as.'
	],
	['a list', 'WzEsIDJd', 'This is not a file that a space was exported as.'],
	['{}', 'e30=', 'This is not a file that a space was exported as.'],
	['a number', 'MSAK', 'This is not a file that a space was exported as.'],
	[
		'no format',
		'eyJ2ZXJzaW9uIjogMSwgInR5cGVzIjogW10sICJlbnRyaWVzIjogW10sICJzcGFjZSI6IHsibmFtZSI6ICJTYWxlcyJ9fQ==',
		'This is not a file that a space was exported as.'
	],
	[
		'another format',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2VzIiwgInZlcnNpb24iOiAxLCAidHlwZXMiOiBbXSwgImVudHJpZXMiOiBbXSwgInNwYWNlIjogeyJuYW1lIjogIlNhbGVzIn19',
		'This is not a file that a space was exported as.'
	],
	[
		'version 2',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDIsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		'This file was exported by another version of the knowledge base.'
	],
	[
		'version 1.0',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEuMCwgInR5cGVzIjogW10sICJlbnRyaWVzIjogW10sICJzcGFjZSI6IHsibmFtZSI6ICJTYWxlcyJ9fQ==',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	],
	[
		'version "1"',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6ICIxIiwgInR5cGVzIjogW10sICJlbnRyaWVzIjogW10sICJzcGFjZSI6IHsibmFtZSI6ICJTYWxlcyJ9fQ==',
		'This file was exported by another version of the knowledge base.'
	],
	[
		'no version',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidHlwZXMiOiBbXSwgImVudHJpZXMiOiBbXSwgInNwYWNlIjogeyJuYW1lIjogIlNhbGVzIn19',
		'This file was exported by another version of the knowledge base.'
	],
	[
		'types not a list',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IHt9LCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		'This is not a file that a space was exported as.'
	],
	[
		'entries missing',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0=',
		'This is not a file that a space was exported as.'
	],
	[
		'a control character in a string',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2EJbGVzIn19',
		'This is not a file that a space was exported as.'
	],
	[
		'two of a key',
		'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDIsICJ2ZXJzaW9uIjogMSwgInR5cGVzIjogW10sICJlbnRyaWVzIjogW10sICJzcGFjZSI6IHsibmFtZSI6ICJTYWxlcyJ9fQ==',
		{ ok: ['entries', 'format', 'space', 'types', 'version'] }
	]
];

describe('a file read as Python read it', () => {
	it.each(FILES)('%s', (_, data, want) => {
		expect(read(b64(data))).toEqual(want);
	});

	it('too large', () => {
		expect(read(new Uint8Array(BYTES_MAX + 1))).toBe('The file is too large: 50 MB at most.');
	});

	// Python took these in and kb-api had the last word on them; no export of kb's has any.
	it('UTF-32, a version of true, NaN: not taken in here', () => {
		expect(
			read(
				b64(
					'//4AAHsAAAAiAAAAZgAAAG8AAAByAAAAbQAAAGEAAAB0AAAAIgAAADoAAAAgAAAAIgAAAHAAAABhAAAAYwAAAG8AAABkAAAALQAAAGsAAABiAAAAIAAAAHMAAABwAAAAYQAAAGMAAABlAAAAIgAAACwAAAAgAAAAIgAAAHYAAABlAAAAcgAAAHMAAABpAAAAbwAAAG4AAAAiAAAAOgAAACAAAAAxAAAALAAAACAAAAAiAAAAdAAAAHkAAABwAAAAZQAAAHMAAAAiAAAAOgAAACAAAABbAAAAXQAAACwAAAAgAAAAIgAAAGUAAABuAAAAdAAAAHIAAABpAAAAZQAAAHMAAAAiAAAAOgAAACAAAABbAAAAXQAAACwAAAAgAAAAIgAAAHMAAABwAAAAYQAAAGMAAABlAAAAIgAAADoAAAAgAAAAewAAACIAAABuAAAAYQAAAG0AAABlAAAAIgAAADoAAAAgAAAAIgAAAFMAAABhAAAAbAAAAGUAAABzAAAAIgAAAH0AAAB9AAAA'
				)
			)
		).toBe(NOT_AN_EXPORT); // UTF-32
		expect(
			read(
				b64(
					'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IHRydWUsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAic3BhY2UiOiB7Im5hbWUiOiAiU2FsZXMifX0='
				)
			)
		).toBe('This file was exported by another version of the knowledge base.'); // version true
		expect(
			read(
				b64(
					'eyJmb3JtYXQiOiAicGFjb2Qta2Igc3BhY2UiLCAidmVyc2lvbiI6IDEsICJ0eXBlcyI6IFtdLCAiZW50cmllcyI6IFtdLCAieCI6IE5hTiwgInNwYWNlIjogeyJuYW1lIjogIlNhbGVzIn19'
				)
			)
		).toBe(NOT_AN_EXPORT); // NaN in it
	});
});

it('the name the file is kept under', () => {
	const day = new Date(2026, 11, 7);
	expect(fileName('Sales Team', day)).toBe('sales-team-2026-12-07.json');
	expect(fileName('  \u00dcn\u00efc\u00f6d\u00e9 Space ', day)).toBe('n-c-d-space-2026-12-07.json');
	expect(fileName('\u041e\u0442\u0434\u0435\u043b \u043f\u0440\u043e\u0434\u0430\u0436', day)).toBe(
		'space-2026-12-07.json'
	);
	expect(fileName('\u212aelvin', day)).toBe('kelvin-2026-12-07.json');
	expect(fileName('\u00df Stra\u00dfe', day)).toBe('ss-strasse-2026-12-07.json');
	expect(fileName('A/B: Test!', day)).toBe('a-b-test-2026-12-07.json');
	expect(fileName('---', day)).toBe('space-2026-12-07.json');
	expect(fileName('\u0130stanbul', day)).toBe('i-stanbul-2026-12-07.json');
	expect(fileName('\ufb01le \ufb02ow', day)).toBe('file-flow-2026-12-07.json');
	expect(fileName('\u216b Roman', day)).toBe('roman-2026-12-07.json');
	expect(fileName('\u00b2nd', day)).toBe('nd-2026-12-07.json');
	expect(fileName('T\u00dcV-S\u00fcd 2026', day)).toBe('t-v-s-d-2026-2026-12-07.json');
});
