// The assistant's Apply as agent-editor.js `apply` did it in the page: the setting set here, a
// text put in its box as the box's `value` takes it, a type map's texts by key (into the row with
// that key, else the first blank row, else a new one).
import { describe, expect, it } from 'vitest';
import { apply } from './assist.ts';
import type { Setting } from './editor.ts';

const setting = (more: Partial<Setting> = {}): Setting => ({
	own: false,
	value: 'inherited, as drawn',
	checked: false,
	rows: [],
	...more
});

describe('Apply', () => {
	it('sets a text here, in its box', () => {
		const s = setting();
		apply(s, 'prompt', 'Read the deadline.');
		expect(s).toMatchObject({ own: true, value: 'Read the deadline.' });
	});

	it('writes what is no text as a box takes it: nothing for none', () => {
		for (const [value, boxed] of [
			[null, ''],
			[5, '5'],
			[true, 'true'],
			[{ a: 1 }, '[object Object]'],
			[['a', 'b'], 'a,b']
		] as const) {
			const s = setting();
			apply(s, 'prompt', value);
			expect(s.value, String(value)).toBe(boxed);
		}
	});

	it('puts a type map’s texts by key: its row, else the first blank one, else a new row', () => {
		const s = setting({
			rows: [
				{ key: ' tenders ', text: 'old' },
				{ key: '', text: 'a note, no key' },
				{ key: ' ', text: ' \n' }
			]
		});
		apply(s, 'type_map', { tenders: 'Closing day.', offers: 'Prices.', people: null });
		expect(s.own).toBe(true);
		expect(s.rows).toEqual([
			{ key: 'tenders', text: 'Closing day.' },
			{ key: '', text: 'a note, no key' },
			{ key: 'offers', text: 'Prices.' },
			{ key: 'people', text: '' }
		]);
		expect(s.value).toBe('inherited, as drawn');
	});

	it('puts a key given twice in its one row', () => {
		const s = setting({ rows: [{ key: '', text: '' }] });
		apply(s, 'type_map', { a: '1' });
		apply(s, 'type_map', { a: '2', b: '3' });
		expect(s.rows).toEqual([
			{ key: 'a', text: '2' },
			{ key: 'b', text: '3' }
		]);
	});
});
