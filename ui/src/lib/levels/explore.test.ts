// What Explore's pictures are drawn from (web/routers/explore.py): the orders are what Python
// answered for the same names (sorted by casefold(); the icons by code point).
import { describe, expect, it } from 'vitest';
import type { Overview } from '#lib/api/levels.ts';
import { compare } from '#lib/python.ts';
import { iconsOf, kindsOf, usedOf, type GraphNode } from './explore.ts';

const types = (...named: [string, string][]): Overview['spaces'][number] => ({
	space: 'spc_x',
	types: named.map(([key, name]) => ({
		id: `typ_${key}`,
		key,
		name,
		icon: 'tag',
		entries: 1,
		published: 0
	})),
	documents: 0,
	documents_published: 0
});

describe('the types to choose from', () => {
	it('are each named once, by the first space that has them, as Python sorts them', () => {
		const overview: Overview = {
			spaces: [
				types(['job', 'Jobs'], ['street', 'Straße'], ['wide', '\uff21nts']),
				types(
					['ant', 'ants'],
					['job', 'Work'],
					['smile', '\ud83d\ude00 Smiles'],
					['strasse', 'STRASSE'],
					['draft', 'Ébauches'],
					['zed', 'zebras'],
					['i', 'İnks'],
					['dotless', 'ınks']
				)
			]
		};
		expect(kindsOf(overview)).toEqual([
			['ant', 'ants'],
			['i', 'İnks'],
			['job', 'Jobs'],
			['street', 'Straße'],
			['strasse', 'STRASSE'],
			['zed', 'zebras'],
			['draft', 'Ébauches'],
			['dotless', 'ınks'],
			['wide', '\uff21nts'],
			['smile', '\ud83d\ude00 Smiles']
		]);
	});
});

describe('the icons of a graph', () => {
	it('are each once, by code point as Python sorts them', () => {
		const icons = ['tag', '\ud83d\ude00', '\uff41x', 'Zap', 'tag', 'users', '\ue000'];
		const nodes = icons.map((icon) => ({ icon }) as GraphNode);
		expect(iconsOf(nodes)).toEqual(['Zap', 'tag', 'users', '\ue000', '\uff41x', '\ud83d\ude00']);
	});
});

describe("Python's order of strings", () => {
	it('goes by code point, not by UTF-16 unit', () => {
		expect(compare('\ue000', '\ud83d\ude00')).toBeLessThan(0);
		expect('\ue000' < '\ud83d\ude00').toBe(false);
		expect(compare('ab', 'abc')).toBeLessThan(0);
		expect(compare('abc', 'ab')).toBeGreaterThan(0);
		expect(compare('b', 'abc')).toBeGreaterThan(0);
		expect(compare('same', 'same')).toBe(0);
	});
});

describe('a legend', () => {
	it('names the kinds of space there are, in its own order', () => {
		expect(usedOf(['workspace', 'organisation', 'workspace'])).toEqual([
			'workspace',
			'organisation'
		]);
		expect(usedOf(['organisation', 'private'])).toEqual(['private', 'organisation']);
		expect(usedOf([])).toEqual([]);
	});
});
