// The Manage tab's logic against Python's own answers (scratchpad gen_manage.py, seed 5): the size
// cell as Jinja rendered collection.html's `(s.size / 1048576) | round(1)`, and the rename's form
// as FastAPI read `new_name: str = Form(...)` (null: its 422).
import { describe, expect, it } from 'vitest';
import { renameOf, snapshotSize, snapshotsOf } from './qdrant.ts';

const SIZES: [number | boolean, string][] = [
	[0, '0.0'],
	[1, '0.0'],
	[52428, '0.0'],
	[52429, '0.1'],
	[104857, '0.1'],
	[104858, '0.1'],
	[262144, '0.2'],
	[786432, '0.8'],
	[1048576, '1.0'],
	[1572864, '1.5'],
	[2621440, '2.5'],
	[3670016, '3.5'],
	[123456789, '117.7'],
	[1000000000, '953.7'],
	[1000000000000, '953674.3'],
	[9007199254740992, '8589934592.0'],
	[0.5, '0.0'],
	[1e20, '95367431640625.0'],
	[-1048576, '-1.0'],
	[-262144, '-0.2'],
	[true, '0.0'],
	[false, '0.0'],
	[1.0, '0.0'],
	[55.5, '0.0'],
	[6970309701, '6647.4'],
	[7480918169, '7134.4'],
	[4051686260, '3864.0'],
	[2787324501, '2658.2'],
	[3869338171, '3690.1'],
	[4781183222, '4559.7'],
	[5353989544, '5106.0'],
	[2335435112, '2227.2'],
	[2465058629, '2350.9'],
	[8646259609, '8245.7'],
	[5225814690, '4983.7'],
	[1200367645, '1144.8'],
	[7583733061, '7232.4'],
	[3423720279, '3265.1'],
	[9185936106, '8760.4'],
	[6946905675, '6625.1'],
	[544169062, '519.0'],
	[3742654890, '3569.3'],
	[4219466551, '4024.0'],
	[3746962816, '3573.4'],
	[5537523549, '5281.0'],
	[4129516530, '3938.2'],
	[879521323, '838.8'],
	[2966284567, '2828.9'],
	[8133558578, '7756.8'],
	[1283288560, '1223.8'],
	[5846266250, '5575.4'],
	[4920752228, '4692.8'],
	[4574740224, '4362.8'],
	[8604464973, '8205.9'],
	[1451255993, '1384.0'],
	[5626226471, '5365.6'],
	[7810475674, '7448.7'],
	[1356321087, '1293.5'],
	[6361784543, '6067.1'],
	[3026530898, '2886.3'],
	[4539784435, '4329.5'],
	[7515312385, '7167.2'],
	[7923703098, '7556.6'],
	[8667534056, '8266.0'],
	[7544920892585894, '7195397274.6'],
	[6779993996542985, '6465906139.9'],
	[8157319755134485, '7779426341.2'],
	[2144082877955713, '2044756773.0'],
	[4433105280037139, '4227738647.5'],
	[8326352200124614, '7940628242.6'],
	[4519703713340368, '4310325349.2'],
	[8337960781867869, '7951699048.9'],
	[6616641061719089, '6310120641.4'],
	[5329808998591831, '5082901953.3'],
	[52428, '0.0'],
	[681574, '0.6'],
	[157286, '0.1'],
	[367001, '0.3'],
	[576716, '0.5'],
	[576716, '0.5'],
	[262144, '0.2'],
	[576716, '0.5'],
	[471859, '0.4'],
	[157286, '0.1']
];

const RENAMES: [[string, string][], string | null][] = [
	[[], null],
	[[['new_name', '']], null],
	[[['new_name', ' ']], ' '],
	[[['new_name', 'kb_x']], 'kb_x'],
	[[['new_name', ' kb_x ']], ' kb_x '],
	[
		[
			['new_name', 'kb_a'],
			['new_name', 'kb_b']
		],
		'kb_b'
	],
	[
		[
			['new_name', 'kb_a'],
			['new_name', '']
		],
		null
	],
	[
		[
			['new_name', ''],
			['new_name', 'kb_b']
		],
		'kb_b'
	],
	[[['other', 'kb_x']], null],
	[[['new_name', '😀']], '😀']
];

describe('a snapshot’s size', () => {
	it('is written as Jinja wrote it, Python’s round to one place', () => {
		for (const [size, cell] of SIZES)
			expect([size, snapshotSize(size)]).toEqual([size, `${cell} MB`]);
	});

	it('is a dash where it is no number', () => {
		for (const size of [null, undefined, '12', [], {}]) expect(snapshotSize(size)).toBe('—');
	});
});

describe('the rename’s form', () => {
	it('is read as FastAPI read it', () => {
		for (const [pairs, name] of RENAMES) {
			const form = new FormData();
			for (const [k, v] of pairs) form.append(k, v);
			expect([pairs, renameOf(form)]).toEqual([
				pairs,
				name === null ? { refused: 'Name the new collection.' } : { new_name: name }
			]);
		}
	});
});

describe('the snapshots', () => {
	it('are rows only where the answer can be read', () => {
		for (const answer of [
			null,
			[],
			'x',
			{},
			{ snapshots: 'x' },
			{ snapshots: [null] },
			{ snapshots: [[]] }
		])
			expect(snapshotsOf(answer)).toBeNull();
		expect(snapshotsOf({ snapshots: [] })).toEqual([]);
	});

	it('name a snapshot in an address only by a name that is text', () => {
		const rows = snapshotsOf({
			snapshots: [{ name: 's1', size: 1 }, { name: '', size: 1 }, { name: 7, size: 1 }, { size: 1 }]
		});
		expect(rows?.map((r) => [r.name, r.shown])).toEqual([
			['s1', 's1'],
			[null, ''],
			[null, '7'],
			[null, '']
		]);
	});

	it('read only their own keys', () => {
		const inherited = Object.create({ name: 'from-the-prototype', size: 1048576 });
		expect(snapshotsOf({ snapshots: [inherited] })).toEqual([{ name: null, shown: '', size: '—' }]);
	});
});
