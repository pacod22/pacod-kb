// The dashboard's and the top bar's rules, as pipeline/index.html, its partials and web/app.py's
// `_fetch_sidebar` read the pipeline's answers (each `.get`, `or` and `is not none`).
import { describe, expect, it } from 'vitest';
import {
	barOf,
	barOptions,
	collectionOptions,
	converterWithoutGateway,
	countsOf,
	isOn,
	projectOptions,
	yes
} from './dashboard.ts';

describe('yes', () => {
	it('is `_truthy`: on, true, 1 or yes, case and Python’s spaces aside', () => {
		for (const value of ['on', 'true', '1', 'yes', ' TRUE ', 'Yes', '\u2003on\n', '\u0085yes'])
			expect(yes(value), value).toBe(true);
		for (const value of ['', 'off', 'false', '0', 'no', 'y', 'enabled', 'o n', '\u200bon'])
			expect(yes(value), value).toBe(false);
	});
});

describe('the document cards', () => {
	it('count a replaced document that failed as both, and a missing status as failed', () => {
		expect(
			countsOf([
				{ status: 'ok' },
				{ status: 'ok', valid_until: null },
				{ status: 'ok', valid_until: '' },
				{ status: 'ok', valid_until: '2026-12-01' },
				{ status: 'error', valid_until: '2026-12-01' },
				{ status: 'error' },
				{},
				{ status: 'OK' }
			])
		).toEqual({ total: 8, active: 3, superseded: 2, errored: 4 });
	});

	it('count dicts only', () => {
		expect(countsOf(['ok', null, [], 3, { status: 'ok' }] as never)).toEqual({
			total: 1,
			active: 1,
			superseded: 0,
			errored: 0
		});
		expect(countsOf('none' as never)).toEqual({ total: 0, active: 0, superseded: 0, errored: 0 });
	});

	it('count a document replaced by anything Python finds true', () => {
		const counts = (valid_until: unknown) =>
			countsOf([{ status: 'ok', valid_until } as never]).superseded;
		expect([0, 1, [], [0], {}, { a: 1 }, false, true, 'x'].map(counts)).toEqual([
			0, 1, 0, 1, 0, 1, 0, 1, 1
		]);
		// And as active by anything Python finds false.
		const active = (valid_until: unknown) =>
			countsOf([{ status: 'ok', valid_until } as never]).active;
		expect([0, '', [], {}, false, null, [0]].map(active)).toEqual([1, 1, 1, 1, 1, 1, 0]);
	});
});

describe('the switches', () => {
	it('take a missing key as its default and anything else as Python’s truth', () => {
		expect(isOn({}, 'content_security_enabled', true)).toBe(true);
		expect(isOn({}, 'content_security_enabled', false)).toBe(false);
		expect(isOn({ content_security_enabled: null }, 'content_security_enabled', true)).toBe(false);
		expect(
			isOn({ content_security_enabled: 'no' } as never, 'content_security_enabled', false)
		).toBe(true);
	});

	it('warn of the converter without a gateway only when it is on and the gateway is not', () => {
		expect(converterWithoutGateway({ llm_converter_enabled: true })).toBe(false);
		expect(
			converterWithoutGateway({ llm_converter_enabled: true, gateway_configured: false })
		).toBe(true);
		expect(converterWithoutGateway({ llm_converter_enabled: true, gateway_configured: null })).toBe(
			true
		);
		expect(converterWithoutGateway({ gateway_configured: false })).toBe(false);
	});
});

describe('the collection picker', () => {
	it('lists the collections, with points counted unless the count is None', () => {
		expect(
			collectionOptions(
				{
					collections: [
						{ name: 'kb_a', points_count: 12 },
						{ name: 'kb_b', points_count: null },
						{ name: 'kb_c' },
						{ points_count: 0 }
					],
					active: 'kb_b'
				},
				{ active_collection: 'kb_a' }
			)
		).toEqual([
			{ value: 'kb_a', label: 'kb_a (12)', selected: false },
			{ value: 'kb_b', label: 'kb_b', selected: true },
			{ value: 'kb_c', label: 'kb_c ()', selected: false },
			{ value: '', label: ' (0)', selected: false }
		]);
	});

	it('takes the settings’ collection when the list names none', () => {
		const cols = [{ name: 'kb_a' }, { name: 'kb_b' }];
		for (const active of [undefined, null, ''])
			expect(
				collectionOptions(
					{ collections: cols, ...(active === undefined ? {} : { active }) },
					{ active_collection: 'kb_b' }
				).map((o) => o.selected)
			).toEqual([false, true]);
	});

	it('chooses as Python’s == does: True is 1', () => {
		expect(
			collectionOptions({ collections: [{ name: true }, { name: 2 }], active: 1 } as never, {}).map(
				(o) => o.selected
			)
		).toEqual([true, false]);
	});

	it('never chooses a collection without a name, though nothing is active', () => {
		expect(collectionOptions({ collections: [{}], active: null }, {})[0].selected).toBe(false);
	});

	it('shows the active one alone when none is listed, or "(unknown)"', () => {
		expect(collectionOptions({ collections: [], active: 'kb_x' }, {})).toEqual([
			{ value: 'kb_x', label: 'kb_x', selected: true }
		]);
		expect(collectionOptions({}, { active_collection: null })).toEqual([
			{ value: 'None', label: '(unknown)', selected: true }
		]);
		expect(collectionOptions({ collections: null }, {})).toEqual([
			{ value: '', label: '(unknown)', selected: true }
		]);
	});
});

describe('the dashboard’s project picker', () => {
	const projects = [
		{ slug: 'alpha', name: 'Alpha', doc_count: 3 },
		{ slug: 'beta', name: 'Beta', doc_count: 0 },
		{ name: 'Nameless' }
	] as never[];

	it('names each project with its documents, the settings’ project chosen first', () => {
		expect(projectOptions({ projects, active: 'alpha' }, { active_project: 'beta' })).toEqual([
			{ value: 'alpha', label: 'Alpha (3)', selected: false },
			{ value: 'beta', label: 'Beta (0)', selected: true },
			{ value: '', label: 'Nameless ()', selected: false }
		]);
	});

	it('falls back on the list’s active project, then on what the settings said', () => {
		expect(
			projectOptions({ projects, active: 'alpha' }, { active_project: '' }).map((o) => o.selected)
		).toEqual([true, false, false]);
		expect(projectOptions({ projects: [], active: null }, { active_project: 0 } as never)).toEqual([
			{ value: '0', label: '(none)', selected: true }
		]);
		expect(projectOptions({}, {})).toEqual([{ value: '', label: '(none)', selected: true }]);
		expect(projectOptions({ projects: [], active: '' }, { active_project: null })).toEqual([
			{ value: 'None', label: '(none)', selected: true }
		]);
		expect(
			projectOptions({ projects: [{ slug: 0 }, { slug: 1 }] as never[] }, {
				active_project: true
			} as never).map((o) => o.selected)
		).toEqual([false, true]);
		expect(projectOptions({ projects: [], active: 'gamma' }, {})).toEqual([
			{ value: 'gamma', label: 'gamma', selected: true }
		]);
	});
});

describe('the top bar', () => {
	it('reads the settings’ project with str(), and the projects that are dicts', () => {
		expect(
			barOf({ active_project: 'alpha' }, { projects: [{ slug: 'a' }, 'b', null, []] })
		).toEqual({
			active: 'alpha',
			projects: [{ slug: 'a' }]
		});
		expect(barOf({ active_project: null }, { projects: 'x' })).toEqual({
			active: 'None',
			projects: []
		});
		expect(barOf({}, {})).toEqual({ active: '', projects: [] });
		expect(barOf(['x'], ['y'])).toEqual({ active: '', projects: [] });
		expect(barOf(null, null)).toEqual({ active: '', projects: [] });
		expect(barOf({ active_project: true }, null).active).toBe('True');
	});

	it('picks among the projects by name, or shows the active one alone', () => {
		expect(
			barOptions({
				active: 'beta',
				projects: [
					{ slug: 'alpha', name: 'Alpha' },
					{ slug: 'beta', name: 'Beta' }
				]
			})
		).toEqual([
			{ value: 'alpha', label: 'Alpha', selected: false },
			{ value: 'beta', label: 'Beta', selected: true }
		]);
		expect(barOptions({ active: 'gamma', projects: [] })).toEqual([
			{ value: 'gamma', label: 'gamma', selected: true }
		]);
		expect(barOptions({ active: '', projects: [] })).toEqual([
			{ value: '', label: '(none)', selected: true }
		]);
	});
});
