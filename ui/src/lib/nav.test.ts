import { describe, expect, it } from 'vitest';
import { atLeast, hasAccess, navFor, type NavGroup, type Person } from './nav.ts';

const labels = (groups: NavGroup[]) =>
	groups.map((g) => `${g.label}: ${g.items.map((i) => i.label).join(', ')}`);

const current = (groups: NavGroup[]) =>
	groups.flatMap((g) => g.items.filter((i) => i.current).map((i) => `${g.label}/${i.label}`));

const person = (role: Person['role'], levels = false): Person => ({ role, levels });

describe('the sidebar, as base.html drew it', () => {
	it('shows a viewer the shared pages, without the admin ones', () => {
		expect(labels(navFor(person('viewer'), false, '/kb'))).toEqual([
			': Dashboard',
			'Knowledge: Projects, Documents, Ingest, Search',
			'Operations: Jobs'
		]);
	});

	it('shows an admin the AI pages, Qdrant when it is a server, and Members', () => {
		expect(labels(navFor(person('admin'), true, '/kb'))).toEqual([
			': Dashboard',
			'Knowledge: Projects, Documents, Ingest, Search',
			'Operations: Jobs, AI Management, Agent editor, Activity, Broker',
			'Qdrant: Collections',
			'Administration: Members'
		]);
		expect(labels(navFor(person('admin'), false, '/kb'))).not.toContain('Qdrant: Collections');
	});

	it('shows someone with the levels only their spaces, with their documents', () => {
		expect(labels(navFor(person(null, true), true, '/kb/spaces'))).toEqual([
			': Spaces, Documents, Ingest, Explore, Review, Search'
		]);
	});

	it('puts the levels first and calls the shared pages Shared for someone with both', () => {
		expect(labels(navFor(person('editor', true), false, '/kb'))).toEqual([
			': Spaces, Explore, Review, Search',
			'Shared: Dashboard',
			'Knowledge: Projects, Documents, Ingest, Search',
			'Operations: Jobs'
		]);
	});

	it('shows nothing to someone with neither', () => {
		expect(navFor(person(null), true, '/kb')).toEqual([]);
	});

	it('marks the page the person is on', () => {
		const both = person('admin', true);
		expect(current(navFor(both, true, '/kb/spaces/abc/entries'))).toEqual(['/Spaces']);
		expect(current(navFor(both, true, '/kb/spaces/explore'))).toEqual(['/Explore']);
		expect(current(navFor(both, true, '/kb/spaces/proposals/7'))).toEqual(['/Review']);
		expect(current(navFor(both, true, '/kb/spaces/search'))).toEqual(['/Search']);
		expect(current(navFor(both, true, '/kb/pipeline'))).toEqual(['Shared/Dashboard']);
		expect(current(navFor(both, true, '/kb/pipeline/jobs/12'))).toEqual(['Operations/Jobs']);
		expect(current(navFor(both, true, '/kb/agents/reader/versions'))).toEqual([
			'Operations/Agent editor'
		]);
		expect(current(navFor(both, true, '/kb/qdrant/kb_chunks'))).toEqual(['Qdrant/Collections']);
		expect(current(navFor(both, true, '/kb/users'))).toEqual(['Administration/Members']);
		expect(current(navFor(both, true, '/kb'))).toEqual([]);
	});
});

describe('roles', () => {
	it('rank viewer below editor below admin', () => {
		expect(atLeast('admin', 'viewer')).toBe(true);
		expect(atLeast('editor', 'admin')).toBe(false);
		expect(atLeast(null, 'viewer')).toBe(false);
	});

	it('give access, as the levels do', () => {
		expect(hasAccess(person('viewer'))).toBe(true);
		expect(hasAccess(person(null, true))).toBe(true);
		expect(hasAccess(person(null))).toBe(false);
	});
});
