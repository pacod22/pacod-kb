import { describe, expect, it } from 'vitest';
import type { Action, CountedSpace, OrganisationNode, SpaceTree } from '#lib/api/levels.ts';
import {
	SHARED_NAME,
	placeName,
	placesOf,
	sameName,
	sharedPlacesOf,
	tabsOf,
	webAddress
} from './places.ts';

const none: Record<Action, boolean> = {
	read: false,
	write: false,
	define: false,
	curate: false,
	members: false
};

function space(
	id: string,
	kind: CountedSpace['kind'],
	may: Partial<Record<Action, boolean>> = {}
): CountedSpace {
	return {
		id,
		kind,
		organisation_id: 'org-1',
		name: id === 'spc_org' ? 'Acme' : id === 'spc_ws' ? 'Sales' : '',
		ready: true,
		for_agents: false,
		may: { ...none, ...may },
		documents: 1,
		entries: 2,
		waiting: 0
	};
}

function tree(
	org: Partial<Record<Action, boolean>>,
	idAdmin = false,
	extra: Partial<OrganisationNode> = {}
): SpaceTree {
	return {
		organisations: [
			{
				...space('spc_org', 'organisation', org),
				workspaces: [space('spc_ws', 'workspace', { read: true, write: true })],
				private: space('spc_me', 'private', { read: true, write: true, define: true }),
				leavers: 0,
				...extra
			}
		],
		id_admin: idAdmin,
		shared: false
	};
}

describe('placesOf', () => {
	it('lists an organisation, then its private space, then its workspaces', () => {
		const places = placesOf(tree({ read: true }));
		expect(places.map((p) => [p.id, p.kind, p.title])).toEqual([
			['spc_org', 'organisation', 'Acme'],
			['spc_me', 'private', 'Your private space'],
			['spc_ws', 'workspace', 'Sales']
		]);
		expect(places[2].organisation.name).toBe('Acme');
		expect(places[2].organisation).not.toHaveProperty('workspaces');
	});

	it('gives the members page to those who manage members, and an organisation’s to the id admin', () => {
		let [org, own, ws] = placesOf(tree({ read: true }));
		expect([org.hasMembers, own.hasMembers, ws.hasMembers]).toEqual([false, false, false]);
		[org] = placesOf(tree({ read: true }, true));
		expect(org.hasMembers).toBe(true);
		[org, own] = placesOf(tree({ members: true }));
		expect(org.hasMembers).toBe(true);
		// A private space has none, whatever it may.
		const mine = placesOf(tree({}))[1];
		expect(
			{ ...mine, space: { ...mine.space, may: { ...mine.space.may, members: true } } }.kind
		).toBe('private');
	});

	it('gives an organisation’s removal to the id admin, its settings to its curators too (its policy), a workspace’s to curators', () => {
		let [org, , ws] = placesOf(tree({ read: true }));
		expect([org.hasSettings, org.removable, ws.hasSettings, ws.removable]).toEqual([
			false,
			false,
			false,
			false
		]);
		[org, , ws] = placesOf(tree({ read: true, curate: true }));
		expect([org.hasSettings, org.removable, ws.removable]).toEqual([true, false, true]);
		[org] = placesOf(tree({}, true));
		expect([org.hasSettings, org.removable]).toEqual([true, true]);
	});

	it('counts leavers on the organisation alone', () => {
		const [org, own, ws] = placesOf(tree({ read: true }, false, { leavers: 2 }));
		expect([org.leavers, own.leavers, ws.leavers]).toEqual([2, 0, 0]);
	});
});

describe('placeName', () => {
	it('says where a space is', () => {
		const [org, own, ws] = placesOf(tree({ read: true }));
		expect([placeName(org), placeName(own), placeName(ws)]).toEqual([
			'Acme / For everyone',
			'Acme / Your private space',
			'Acme / Sales'
		]);
	});
});

describe('tabsOf', () => {
	it('shows each page only to whom it is for', () => {
		const [org, own, ws] = placesOf(tree({ read: true }, true, { leavers: 1 }));
		expect(tabsOf(org).map((t) => t.key)).toEqual([
			'overview',
			'documents',
			'published',
			'members',
			'leavers',
			'settings'
		]);
		expect(tabsOf(own).map((t) => t.key)).toEqual([
			'overview',
			'documents',
			'agents',
			'types',
			'export'
		]);
		expect(tabsOf(ws).map((t) => t.key)).toEqual(['overview', 'documents', 'published']);
		const [unread] = placesOf(tree({}, true));
		expect(tabsOf(unread).map((t) => t.key)).toEqual(['members', 'settings']);
	});
});

describe('sameName', () => {
	it('is the name typed again, spaces and case aside', () => {
		expect(sameName('  sales  team ', 'Sales Team')).toBe(true);
		expect(sameName('STRASSE', 'Straße')).toBe(true);
		expect(sameName('Sales', 'Sales Team')).toBe(false);
		expect(sameName('', 'Sales')).toBe(false);
	});
});

describe('webAddress', () => {
	it('links a web page, and nothing a browser would run', () => {
		expect(webAddress('https://example.org/a?b=1')).toBe('https://example.org/a?b=1');
		expect(webAddress('http://example.org')).toBe('http://example.org/');
		expect(webAddress('javascript:alert(1)')).toBeNull();
		expect(webAddress('data:text/html,hi')).toBeNull();
		expect(webAddress('not a url')).toBeNull();
	});
});

describe('sharedPlacesOf', () => {
	const alpha = {
		...space('spc_alpha', 'shared', { read: true }),
		organisation_id: '',
		name: 'alpha',
		kind: 'shared' as const,
		project: 'alpha'
	};
	const withShared = (shared_spaces = [alpha]) => ({ ...tree({ read: true }), shared_spaces });

	it('makes each a place of its own, in no organisation, with the tabs its roles give', () => {
		const [place] = sharedPlacesOf(withShared());
		expect(place).toMatchObject({
			id: 'spc_alpha',
			kind: 'shared',
			title: 'alpha',
			readable: true,
			hasMembers: false,
			hasSettings: false,
			removable: false,
			leavers: 0
		});
		expect(place.organisation.name).toBe(SHARED_NAME);
		expect(placeName(place)).toBe('Shared knowledge base / alpha');
		// A viewer's: what it holds; kb's administrators' (define): its types too.
		expect(tabsOf(place).map((t) => t.key)).toEqual(['overview', 'documents', 'published']);
		const admin = {
			...place,
			space: { ...place.space, may: { ...place.space.may, define: true } }
		};
		expect(tabsOf(admin).map((t) => t.key)).toEqual([
			'overview',
			'documents',
			'published',
			'types',
			'export'
		]);
		expect(tabsOf({ ...place, readable: false })).toEqual([]);
	});

	it('leaves placesOf as it was, and has none without the key', () => {
		expect(placesOf(withShared())).toEqual(placesOf(tree({ read: true })));
		expect(sharedPlacesOf(tree({ read: true }))).toEqual([]);
	});
});
