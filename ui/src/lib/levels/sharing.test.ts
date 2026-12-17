// What goes from one space to another, in its forms. The answers are Python's own (web/routers/
// sharing.py's _share, share, approve, withdraw and recover, run on these inputs); a seeded
// comparison of 1500 share pages, 1500 proposals, 2000 approvals and 500 recoveries with Python's
// answers agreed when this was written.
import { describe, expect, it } from 'vitest';
import type { EntryField, SharingTarget } from '#lib/api/levels.ts';
import type { Place } from './places.ts';
import {
	alongOf,
	approvalOf,
	firstOf,
	proposalOf,
	recoveryOf,
	standingOf,
	targetsOf,
	toWhom,
	withdrawnTo,
	type Shareable
} from './sharing.ts';

function formOf(pairs: [string, string][]): FormData {
	const form = new FormData();
	for (const [name, value] of pairs) form.append(name, value);
	return form;
}

const target = (space: string, copied: boolean, behind: boolean) =>
	({ space, copied, behind, copy: null, proposal: null, declined: null }) as SharingTarget;

describe('firstOf', () => {
	it('is the first space that lacks it as it is now', () => {
		const sharing = [
			target('spc_a', true, false),
			target('spc_b', true, true),
			target('spc_c', false, false)
		];
		expect(firstOf(sharing)).toBe('spc_b');
		expect(firstOf(sharing.slice(2))).toBe('spc_c');
		expect(firstOf(sharing.slice(0, 1))).toBe('');
	});
});

describe('alongOf', () => {
	const f = (key: string, shownTo = 'colleagues', hidden = false, kind = 'text') =>
		({ key, label: key.toUpperCase(), kind, shown_to: shownTo, hidden }) as EntryField;
	const brief = (id: string, space: string) => ({ id, title: id, space }) as never;
	const entry = {
		type: {
			fields: [
				f('a'),
				f('o', 'owner'),
				f('l', 'owner', false, 'link'),
				f('p', 'owner', false, 'file'),
				f('h', 'owner', true),
				f('e', 'owner'),
				f('papers', 'colleagues', false, 'file')
			]
		},
		values: { a: 'x', o: '', h: 'x' },
		links: {
			l: [brief('ent_1', 'spc_here'), brief('ent_2', 'spc_far'), brief('ent_1', 'spc_here')],
			e: []
		},
		files: [
			{ id: 'doc_1', field: 'papers', status: 'ok' },
			{ id: 'doc_2', field: 'p', status: 'ok' },
			{ id: 'doc_3', field: 'papers', status: 'failed' },
			{ id: 'doc_4', field: null, status: 'ok' }
		]
	} as unknown as Shareable;
	const ids = (found: { id: string }[]) => found.map((x) => x.id);

	it('tells what goes along, and in a private space what stays: a blank value too', () => {
		const told = alongOf(entry, { id: 'spc_here', kind: 'private' });
		expect(ids(told.along)).toEqual(['ent_1']);
		expect(told.elsewhere).toBe(true);
		expect(told.staying).toEqual(['O', 'L', 'P']);
		expect(ids(told.files)).toEqual(['doc_1']);
	});

	it('keeps nothing back where fields only the owner sees are none', () => {
		const told = alongOf(entry, { id: 'spc_here', kind: 'workspace' });
		expect(told.staying).toEqual([]);
		expect(ids(told.files)).toEqual(['doc_1']);
	});
});

describe('what the forms send', () => {
	it('approves with the last of each, the picks by key, and the files not ticked in order', () => {
		const form = formOf([
			['revision', '\u0663'],
			['version', '1234567890'],
			['pick.__proto__', 'now'],
			['pick.', 'both'],
			['pick.city', 'now'],
			['pick.title', 'now'],
			['pick.city', 'proposed'],
			['picks.x', 'now'],
			['files_shown', 'doc_\u00e9'],
			['files_shown', 'doc_9'],
			['files_shown', 'doc_10'],
			['files_shown', 'doc_9'],
			['files_shown', 'doc_Z'],
			// Beyond UTF-16's first plane: after a letter near its end, as Python orders them.
			['files_shown', 'doc_\ud801\udc28'],
			['files_shown', 'doc_\ufb01'],
			['file', 'doc_10'],
			['replace', '1'],
			['replace', ''],
			['into', 'ent_a'],
			['type', 'typ_a']
		]);
		const sent = approvalOf(form);
		expect(sent).toEqual({
			revision: 0,
			type: 'typ_a',
			into: 'ent_a',
			version: 0,
			picks: { ['__proto__']: 'now', '': 'both', city: 'proposed', title: 'now' },
			leave_out: ['doc_9', 'doc_Z', 'doc_\u00e9', 'doc_\ufb01', 'doc_\ud801\udc28'],
			replace: false
		});
		// A key of its own, not the object's prototype.
		expect(Object.hasOwn(sent.picks, '__proto__')).toBe(true);
		expect(Object.keys(sent.picks)).toEqual(['__proto__', '', 'city', 'title']);
	});

	it('reads numbers as Python did: ASCII digits, fewer than ten', () => {
		for (const [given, number] of [
			['007', 7],
			['\u00b2', 0],
			['-1', 0],
			[' 1', 0],
			['123456789', 123456789],
			['', 0]
		] as const)
			expect(approvalOf(formOf([['revision', given]])).revision).toBe(number);
	});

	it('proposes where to, with what goes along', () => {
		const form = formOf([
			['space', 'spc_a'],
			['space', 'spc_b'],
			['note', 'Good.'],
			['files_shown', 'doc_1'],
			['also', 'ent_1'],
			['also', 'ent_1']
		]);
		expect(proposalOf(form, 'ent_src')).toEqual({
			source: 'ent_src',
			space: 'spc_b',
			note: 'Good.',
			leave_out: ['doc_1'],
			also: ['ent_1', 'ent_1']
		});
	});

	it('copies out what was ticked, to the last space chosen', () => {
		const form = formOf([
			['to', 'spc_a'],
			['id', 'ent_1'],
			['to', 'spc_b'],
			['id', 'doc_1']
		]);
		expect(recoveryOf(form)).toEqual({ space: 'spc_b', ids: ['ent_1', 'doc_1'] });
	});
});

describe('withdrawnTo', () => {
	it('goes back to the entry or document, else to Review; nowhere for one that is no id', () => {
		expect(withdrawnTo('ent_a')).toBe('/entries/ent_a');
		expect(withdrawnTo('doc_a')).toBe('/documents/doc_a');
		for (const to of ['', 'review', 'spc_a', 'ENT_a', 'entx'])
			expect(withdrawnTo(to)).toBe('/review');
		for (const to of ['ent_', 'doc_A', 'doc_x y', `doc_${'a'.repeat(65)}`])
			expect(withdrawnTo(to)).toBeNull();
	});
});

describe('standingOf', () => {
	it('lists where something is, was or waits, and the copies that are not one of those', () => {
		const brief = (id: string) => ({ id, title: id, space: 'spc_x' }) as never;
		const sharing = [
			{ ...target('spc_a', true, false), copy: 'ent_copy' },
			target('spc_b', false, false),
			{ ...target('spc_c', false, false), declined: { id: 'prp_1' } as never }
		];
		const shown = standingOf({
			sharing,
			copies: [brief('ent_copy'), brief('ent_other')],
			originals: [brief('ent_first')]
		});
		expect(shown.rows.map((x) => x.space)).toEqual(['spc_a', 'spc_c']);
		expect(shown.copies.map((x) => x.id)).toEqual(['ent_other']);
		expect(shown.originals.map((x) => x.id)).toEqual(['ent_first']);
		expect(standingOf({ sharing: [] })).toEqual({ rows: [], copies: [], originals: [] });
	});
});

describe('toWhom and targetsOf', () => {
	it('names an organisation as everyone in it', () => {
		expect(toWhom({ kind: 'organisation', name: 'Acme' })).toBe('Everyone in Acme');
		expect(toWhom({ kind: 'workspace', name: 'Sales' })).toBe('Sales');
	});

	it('copies to the organisation’s spaces the person writes in, not a private one', () => {
		const place = (id: string, kind: string, organisation: string, write: boolean) =>
			({ id, kind, organisation: { id: organisation }, space: { may: { write } } }) as Place;
		const places = [
			place('spc_org', 'organisation', 'spc_org', true),
			place('spc_me', 'private', 'spc_org', true),
			place('spc_sales', 'workspace', 'spc_org', true),
			place('spc_read', 'workspace', 'spc_org', false),
			place('spc_far', 'workspace', 'spc_other', true)
		];
		expect(targetsOf(places, 'spc_org').map((p) => p.id)).toEqual(['spc_org', 'spc_sales']);
	});
});
