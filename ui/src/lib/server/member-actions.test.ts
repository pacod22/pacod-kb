// Who holds which role, against a stub kb-api (test_web_members.py; test_web_spaces.py's members
// tests): what the pages send kb-api, what they say of its answers, and what never reaches it.
// pacod-id's own rules (whose role one may change, which roles one may give) are kb-api's, so here
// they are kb-api's answers, said on the page with their status.
import { describe, expect, it } from 'vitest';
import type { CountedSpace, SpaceTree } from '#lib/api/levels.ts';
import { placesOf } from '#lib/levels/places.ts';
import {
	actions as onSpace,
	load as spacePage
} from '../../routes/(app)/spaces/[space_id=id]/members/+page.server.ts';
import { actions as onUsers, load as usersPage } from '../../routes/(app)/users/+page.server.ts';
import { event, formOf, ok, refused, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

async function status(call: unknown): Promise<number> {
	try {
		await call;
		return 200;
	} catch (e) {
		return (e as { status: number }).status;
	}
}

const sent = () =>
	stub.sent.filter((s) => s.path !== '/v1/spaces').map((s) => [s.method, s.path, s.json] as const);

const person = (principal: string, email: string, role: string, more: object = {}) => ({
	principal,
	name: '',
	email,
	status: 'active',
	me: false,
	role,
	label: role ? role[0].toUpperCase() + role.slice(1) : '',
	...more
});

// ---- the platform: /kb/users -------------------------------------------------------------------

const PLATFORM_ROLES = [
	{ role: 'viewer', label: 'Viewer', hint: 'reads' },
	{ role: 'editor', label: 'Editor', hint: 'also adds' },
	{ role: 'admin', label: 'Admin', hint: 'also manages' }
];

type UsersPage = Exclude<Awaited<ReturnType<typeof usersPage>>, void>;

const users = async () => (await usersPage(viewing('/users'))) as UsersPage;

const acting = (name: keyof typeof onUsers, pairs: [string, string][]) =>
	onUsers[name](event(formOf(pairs), {})) as Promise<unknown>;

describe('the members of the knowledge base', () => {
	it('are listed with their roles, and those invited', async () => {
		const listed = {
			members: [
				person('usr_boss', 'boss@example.test', 'admin', { me: true }),
				person('usr_ed', 'ed@example.test', 'editor')
			],
			invitations: [
				{
					id: 'inv_1',
					email: 'new@example.test',
					role: 'viewer',
					label: 'Viewer',
					expires_at: '2026-12-24T10:00:00+00:00',
					expired: false
				}
			],
			roles: PLATFORM_ROLES,
			grantable: ['viewer', 'editor', 'admin']
		};
		stub.answers['GET /v1/members'] = ok(listed);
		expect(await users()).toEqual({ ...listed, error: null });
	});

	it('are not for those kb-api refuses; pacod-id not answering is said on the page', async () => {
		stub.answers['GET /v1/members'] = refused(403, 'not_allowed', 'You may not do this.');
		expect(await status(users())).toBe(403);
		stub.answers['GET /v1/members'] = refused(503, 'unavailable', 'pacod-id cannot be reached.');
		expect(await users()).toEqual({
			members: [],
			invitations: [],
			roles: [],
			grantable: [],
			error: 'pacod-id cannot be reached.'
		});
	});

	it('are invited by mail, or by a link shown this once', async () => {
		const invitation = { id: 'inv_1', email: 'new@example.test', role: 'editor' };
		stub.answers['POST /v1/members/invitations'] = [
			{ status: 201, body: { invitation, link: null } },
			{ status: 201, body: { invitation, link: 'http://id.test/invite?token=t0k3n' } }
		];
		expect(
			await acting('invite', [
				['email', '\u3000new@example.test '],
				['role', 'editor']
			])
		).toEqual({
			notice: 'Invited new@example.test as editor. pacod-id mailed the invitation.',
			link: null
		});
		expect(
			await acting('invite', [
				['email', 'link@example.test'],
				['role', 'viewer'],
				['as_link', '1']
			])
		).toEqual({
			notice: 'Invited link@example.test as viewer.',
			link: 'http://id.test/invite?token=t0k3n'
		});
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/members/invitations',
				{ email: 'new@example.test', role: 'editor', link: false }
			],
			[
				'POST',
				'/v1/members/invitations',
				{ email: 'link@example.test', role: 'viewer', link: true }
			]
		]);
	});

	it('are invited as viewers when no role is sent', async () => {
		stub.answers['POST /v1/members/invitations'] = ok({ invitation: {}, link: null }, 201);
		await acting('invite', [['email', 'x@example.test']]);
		expect(sent()[0][2]).toEqual({ email: 'x@example.test', role: 'viewer', link: false });
	});

	it('are refused as kb-api refuses, said on the page with its status', async () => {
		stub.answers['POST /v1/members/invitations'] = refused(
			409,
			'invitation_exists',
			'An invitation to this address is already pending.'
		);
		expect(
			await acting('invite', [
				['email', 'new@example.test'],
				['role', 'viewer']
			])
		).toMatchObject({
			status: 409,
			data: { error: 'An invitation to this address is already pending.' }
		});
		stub.answers['POST /v1/members/invitations'] = refused(422, 'bad_role', 'Choose a role.');
		expect(
			await acting('invite', [
				['email', 'x@example.test'],
				['role', 'superuser']
			])
		).toMatchObject({ status: 422, data: { error: 'Choose a role.' } });
		stub.answers['PUT /v1/members/usr_other'] = refused(
			409,
			'last_holder',
			'The knowledge base needs another admin first.'
		);
		expect(
			await acting('role', [
				['principal', 'usr_other'],
				['role', 'editor']
			])
		).toMatchObject({
			status: 409,
			data: { error: 'The knowledge base needs another admin first.' }
		});
		stub.answers['DELETE /v1/members/usr_boss'] = refused(
			409,
			'yourself',
			'You cannot remove yourself.'
		);
		expect(await acting('remove', [['principal', 'usr_boss']])).toMatchObject({
			status: 409,
			data: { error: 'You cannot remove yourself.' }
		});
		stub.answers['DELETE /v1/members/usr_ed'] = refused(
			401,
			'signed_out',
			'Your sign-in has ended. Sign in again.'
		);
		expect(await acting('remove', [['principal', 'usr_ed']])).toMatchObject({ status: 401 });
	});

	it('have their roles changed, and are removed', async () => {
		stub.answers['PUT /v1/members/usr_ed'] = ok({ principal: 'usr_ed', role: 'viewer' });
		stub.answers['DELETE /v1/members/usr_ed'] = ok({ principal: 'usr_ed', role: null });
		expect(
			await acting('role', [
				['principal', 'usr_ed'],
				['role', 'viewer']
			])
		).toEqual({ notice: 'Role changed to viewer.' });
		expect(await acting('remove', [['principal', 'usr_ed']])).toEqual({
			notice: 'Removed from the knowledge base.'
		});
		expect(sent()).toEqual([
			['PUT', '/v1/members/usr_ed', { role: 'viewer' }],
			['DELETE', '/v1/members/usr_ed', null]
		]);
	});

	it('their invitations are sent again, or revoked', async () => {
		stub.answers['POST /v1/members/invitations/inv_1/resend'] = ok({ invitation: {} });
		stub.answers['DELETE /v1/members/invitations/inv_1'] = ok({ revoked: 'inv_1' });
		expect(await acting('resend', [['invitation', 'inv_1']])).toEqual({
			notice: 'Invitation sent again.'
		});
		expect(await acting('revoke', [['invitation', 'inv_1']])).toEqual({
			notice: 'Invitation revoked.'
		});
		expect(sent().map(([m, p]) => `${m} ${p}`)).toEqual([
			'POST /v1/members/invitations/inv_1/resend',
			'DELETE /v1/members/invitations/inv_1'
		]);
		stub.answers['DELETE /v1/members/invitations/inv_2'] = refused(
			404,
			'not_found',
			'That invitation is gone.'
		);
		expect(await acting('revoke', [['invitation', 'inv_2']])).toMatchObject({
			status: 404,
			data: { error: 'That invitation is gone.' }
		});
	});

	it('are named by ids that are pacod-id’s, or nothing is sent', async () => {
		for (const principal of ['../admin', 'x;y', '', 'usr_a/b', 'usr_'])
			for (const name of ['role', 'remove'] as const)
				expect(
					await acting(name, [
						['principal', principal],
						['role', 'viewer']
					])
				).toMatchObject({ status: 404, data: { error: 'Unknown member.' } });
		for (const invitation of ['x;y', '../x', ''])
			for (const name of ['revoke', 'resend'] as const)
				expect(await acting(name, [['invitation', invitation]])).toMatchObject({
					status: 404,
					data: { error: 'Unknown invitation.' }
				});
		expect(stub.sent).toEqual([]);
	});
});

// ---- an organisation's and a workspace's -------------------------------------------------------

type May = Partial<CountedSpace['may']>;

function counted(id: string, kind: CountedSpace['kind'], name: string, may: May): CountedSpace {
	return {
		id,
		kind,
		organisation_id: 'spc_org',
		name,
		ready: true,
		for_agents: false,
		may: { read: true, write: true, define: true, curate: true, members: true, ...may },
		documents: 0,
		entries: 0,
		waiting: 0
	};
}

/** Acme (spc_org) and its workspace Sales (spc_sales), as an organisation's curator sees them;
 * or as one of pacod-id's administrators who holds no role there (`root`): Acme alone, unread. */
function tree({ root = false, curator = true } = {}): SpaceTree {
	const none = { read: false, write: false, define: false, curate: false, members: false };
	const may = root ? none : curator ? {} : { members: false, curate: false, define: false };
	return {
		organisations: [
			{
				...counted('spc_org', 'organisation', 'Acme', may),
				workspaces: root ? [] : [counted('spc_sales', 'workspace', 'Sales', may)],
				private: null,
				leavers: 0
			}
		],
		id_admin: root,
		shared: false
	};
}

const ORG_ROLES = [
	{ role: 'org_member', label: 'Member', hint: 'reads' },
	{ role: 'org_curator', label: 'Curator', hint: 'also adds' }
];

const LISTED = {
	members: [
		{
			...person('usr_curator', 'curator@example.test', 'org_curator', { me: true }),
			above: [],
			below: false
		},
		{
			...person('usr_wanda', 'wanda@example.test', ''),
			above: [],
			below: true
		}
	],
	invitations: [],
	roles: ORG_ROLES,
	may_change_own: false,
	can_become_curator: false
};

type SpacePage = Exclude<Awaited<ReturnType<typeof spacePage>>, void>;

async function members(spaceId: string, given = tree()) {
	const place = placesOf(given).find((p) => p.id === spaceId)!;
	return (await spacePage({
		...(viewing(`/spaces/${spaceId}/members`) as object),
		params: { space_id: spaceId },
		parent: async () => ({ place })
	} as never)) as SpacePage;
}

const onMembers = (
	name: keyof typeof onSpace,
	spaceId: string,
	pairs: [string, string][] = [],
	who: string | null = null
) =>
	onSpace[name](
		event(formOf(pairs), { space_id: spaceId }, '', who ? { sub: who } : null)
	) as Promise<unknown>;

const landed = (spaceId: string, done: string) => ({
	status: 303,
	location: `/kb/spaces/${spaceId}/members?done=${done}`
});

describe('the members of a space', () => {
	it('are listed for whoever manages them', async () => {
		stub.answers['GET /v1/spaces/spc_org/members'] = ok(LISTED);
		expect(await members('spc_org')).toEqual({ ...LISTED, error: null });
	});

	it('are not listed for those whose page it is not; pacod-id not answering is said', async () => {
		expect(await status(members('spc_org', tree({ curator: false })))).toBe(403);
		expect(stub.sent).toEqual([]);
		stub.answers['GET /v1/spaces/spc_org/members'] = refused(
			503,
			'unavailable',
			'pacod-id cannot be reached.'
		);
		expect(await members('spc_org')).toMatchObject({
			members: [],
			roles: [],
			error: 'pacod-id cannot be reached.'
		});
		stub.answers['GET /v1/spaces/spc_org/members'] = refused(403, 'not_allowed', 'No.');
		expect(await status(members('spc_org'))).toBe(403);
	});

	it('an organisation’s, for pacod-id’s administrators who do not read it', async () => {
		stub.answers['GET /v1/spaces/spc_org/members'] = ok({ ...LISTED, can_become_curator: true });
		expect((await members('spc_org', tree({ root: true }))).can_become_curator).toBe(true);
	});

	it('are invited by mail, back to the page; or by a link, shown there this once', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		const path = 'POST /v1/spaces/spc_sales/members/invitations';
		stub.answers[path] = [
			{ status: 201, body: { invitation: {}, link: null } },
			{ status: 201, body: { invitation: {}, link: 'http://id.test/invite?token=t0k3n' } }
		];
		const invite = (more: [string, string][]) =>
			onMembers('invite', 'spc_sales', [['email', ' jane@example.test'], ...more]);
		await expect(invite([['role', 'ws_viewer']])).rejects.toMatchObject(
			landed('spc_sales', 'invited')
		);
		expect(
			await invite([
				['role', 'ws_editor'],
				['as_link', '1']
			])
		).toEqual({ link: 'http://id.test/invite?token=t0k3n' });
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/spaces/spc_sales/members/invitations',
				{
					email: 'jane@example.test',
					role: 'ws_viewer',
					link: false
				}
			],
			[
				'POST',
				'/v1/spaces/spc_sales/members/invitations',
				{
					email: 'jane@example.test',
					role: 'ws_editor',
					link: true
				}
			]
		]);
		stub.answers[path] = refused(
			409,
			'invitation_exists',
			'An invitation to this address is already pending.'
		);
		expect(await invite([['role', 'ws_viewer']])).toMatchObject({
			status: 409,
			data: { error: 'An invitation to this address is already pending.' }
		});
		stub.answers[path] = refused(422, 'bad_role', 'Choose a role.');
		expect(await invite([['role', 'org_curator']])).toMatchObject({
			status: 422,
			data: { error: 'Choose a role.' }
		});
	});

	it('have their roles changed, and are removed, back to the page', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		stub.answers['PUT /v1/spaces/spc_org/members/usr_member'] = ok({});
		stub.answers['DELETE /v1/spaces/spc_org/members/usr_wanda'] = ok({});
		await expect(
			onMembers('role', 'spc_org', [
				['principal', 'usr_member'],
				['role', 'org_curator']
			])
		).rejects.toMatchObject(landed('spc_org', 'changed'));
		await expect(
			onMembers('remove', 'spc_org', [['principal', 'usr_wanda']])
		).rejects.toMatchObject(landed('spc_org', 'gone'));
		expect(sent()).toEqual([
			['PUT', '/v1/spaces/spc_org/members/usr_member', { role: 'org_curator' }],
			['DELETE', '/v1/spaces/spc_org/members/usr_wanda', null]
		]);
	});

	it('are refused as kb-api refuses, said on the page with its status', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		const cases: [number, string, string][] = [
			[409, 'yourself', 'Another curator has to change your role.'],
			[404, 'principal_unknown', 'pacod-id has no such account.'],
			[403, 'not_allowed', 'You may not make this change.']
		];
		for (const [code, name, message] of cases) {
			stub.answers['PUT /v1/spaces/spc_org/members/usr_x'] = refused(code, name, message);
			expect(
				await onMembers('role', 'spc_org', [
					['principal', 'usr_x'],
					['role', 'org_member']
				])
			).toMatchObject({ status: code, data: { error: message } });
		}
	});

	it('are people: anything else is no such page, and nothing is sent', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		for (const who of ['svc_robot', 'x;y', 'usr_%2E%2E', 'usr_..', ''])
			for (const name of ['role', 'remove'] as const)
				expect(
					await status(
						onMembers(name, 'spc_org', [
							['principal', who],
							['role', 'org_member']
						])
					)
				).toBe(404);
		for (const invitation of ['x;y', ''])
			for (const name of ['revoke', 'resend'] as const)
				expect(await status(onMembers(name, 'spc_sales', [['invitation', invitation]]))).toBe(404);
		expect(sent()).toEqual([]);
	});

	it('are managed only where the page is the person’s', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree({ curator: false }));
		for (const name of ['invite', 'role', 'remove', 'revoke', 'resend', 'becomeCurator'] as const)
			expect(
				await status(
					onMembers(
						name,
						'spc_sales',
						[
							['principal', 'usr_member'],
							['invitation', 'inv_1'],
							['role', 'ws_viewer'],
							['email', 'x@example.test']
						],
						'usr_curator'
					)
				)
			).toBe(403);
		expect(sent()).toEqual([]);
	});

	it('of an organisation: one of pacod-id’s administrators names themselves its curator', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree({ root: true }));
		stub.answers['PUT /v1/spaces/spc_org/members/usr_root'] = ok({});
		await expect(onMembers('becomeCurator', 'spc_org', [], 'usr_root')).rejects.toMatchObject(
			landed('spc_org', 'curator')
		);
		expect(sent()).toEqual([
			['PUT', '/v1/spaces/spc_org/members/usr_root', { role: 'org_curator' }]
		]);
		// A workspace they do not see is no such page.
		expect(await status(onMembers('becomeCurator', 'spc_sales', [], 'usr_root'))).toBe(404);
	});

	it('others do not name themselves curators', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		for (const space of ['spc_org', 'spc_sales'])
			expect(await status(onMembers('becomeCurator', space, [], 'usr_curator'))).toBe(403);
		// Nor an administrator of accounts in a workspace, once they see it.
		stub.answers['GET /v1/spaces'] = ok({ ...tree(), id_admin: true });
		expect(await status(onMembers('becomeCurator', 'spc_sales', [], 'usr_root'))).toBe(403);
		expect(sent()).toEqual([]);
	});

	it('their invitations are sent again, or revoked, back to the page', async () => {
		stub.answers['GET /v1/spaces'] = ok(tree());
		stub.answers['POST /v1/spaces/spc_sales/members/invitations/inv_1/resend'] = ok({});
		stub.answers['DELETE /v1/spaces/spc_sales/members/invitations/inv_1'] = ok({});
		await expect(onMembers('resend', 'spc_sales', [['invitation', 'inv_1']])).rejects.toMatchObject(
			landed('spc_sales', 'resent')
		);
		await expect(onMembers('revoke', 'spc_sales', [['invitation', 'inv_1']])).rejects.toMatchObject(
			landed('spc_sales', 'revoked')
		);
		stub.answers['DELETE /v1/spaces/spc_sales/members/invitations/inv_1'] = refused(
			404,
			'not_found',
			'That invitation is gone.'
		);
		expect(await onMembers('revoke', 'spc_sales', [['invitation', 'inv_1']])).toMatchObject({
			status: 404,
			data: { error: 'That invitation is gone.' }
		});
	});
});
