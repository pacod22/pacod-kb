// Who holds which role in an organisation or a workspace, and who is invited (web/routers/
// space_members.py), through kb-api's /v1/spaces/{id}/members, which asks pacod-id's admin API as
// the person: pacod-id decides; whether the space has a members page for them (Place.hasMembers)
// only decides whether it is offered. An organisation's is also for pacod-id's administrators,
// who need not read it, and who may name themselves its curator.
import { error, fail } from '@sveltejs/kit';
import type { Invited, SpaceMemberList } from '#lib/api/levels.ts';
import { isPrincipal } from '#lib/levels/ids.ts';
import type { Place } from '#lib/levels/places.ts';
import { problemText } from '#lib/problem.ts';
import { strip } from '#lib/python.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_ALLOWED, NOT_FOUND, attempt, back, findPlace, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	if (!(await parent()).place.hasMembers) error(403, NOT_ALLOWED);
	const {
		data,
		error: e,
		response
	} = await kbOf(locals).GET('/v1/spaces/{space_id}/members', {
		params: { path: { space_id: params.space_id } }
	});
	if (response.ok && data) return { ...(data as unknown as SpaceMemberList), error: null };
	const text = problemText(e, response.status, 'kb-api');
	if (response.status === 403 || response.status === 404) error(response.status, text);
	// pacod-id not answering: said, and nothing listed.
	const none: SpaceMemberList = {
		members: [],
		invitations: [],
		roles: [],
		may_change_own: false,
		can_become_curator: false
	};
	return { ...none, error: text };
};

/** The space, if its members page is for the person. */
async function membersOf(locals: App.Locals, spaceId: string): Promise<Place> {
	const place = await findPlace(kbOf(locals), spaceId);
	if (!place.hasMembers) error(403, NOT_ALLOWED);
	return place;
}

/** Whose role is to change: a person (pacod-id's `usr_…`). */
function personOf(form: FormData): string {
	const principal = textOf(form, 'principal');
	if (!isPrincipal(principal) || !principal.startsWith('usr_')) error(404, NOT_FOUND);
	return principal;
}

function invitationOf(form: FormData): string {
	const invitation = textOf(form, 'invitation');
	if (!isPrincipal(invitation)) error(404, NOT_FOUND);
	return invitation;
}

type Call = Parameters<typeof attempt>[0];

/** A change, and back to the members with what was done; a refusal is said on the page. */
async function change(place: Place, call: Call, done: string) {
	const answer = await attempt(call, { everything: true });
	if (!answer.ok) return fail(answer.status, { error: answer.refused.error });
	back(`/${place.id}/members`, done);
}

export const actions: Actions = {
	/** `as_link`: a link to hand over, instead of pacod-id's mail; shown here, this once. */
	invite: async ({ locals, params, request }) => {
		const place = await membersOf(locals, params.space_id);
		const form = await request.formData();
		const answer = await attempt<Invited>(
			kbOf(locals).POST('/v1/spaces/{space_id}/members/invitations', {
				params: { path: { space_id: place.id } },
				body: {
					email: strip(textOf(form, 'email')),
					role: textOf(form, 'role'),
					link: textOf(form, 'as_link') !== ''
				}
			}),
			{ everything: true }
		);
		if (!answer.ok) return fail(answer.status, { error: answer.refused.error });
		if (answer.data.link) return { link: answer.data.link };
		back(`/${place.id}/members`, 'invited');
	},

	role: async ({ locals, params, request }) => {
		const place = await membersOf(locals, params.space_id);
		const form = await request.formData();
		const principal = personOf(form);
		return change(
			place,
			kbOf(locals).PUT('/v1/spaces/{space_id}/members/{principal}', {
				params: { path: { space_id: place.id, principal } },
				body: { role: textOf(form, 'role') }
			}),
			'changed'
		);
	},

	/** One of pacod-id's administrators, who may name an organisation's curators, names
	 * themselves. */
	becomeCurator: async ({ locals, params }) => {
		const place = await membersOf(locals, params.space_id);
		if (!place.idAdmin || place.kind !== 'organisation' || !locals.person) error(403, NOT_ALLOWED);
		return change(
			place,
			kbOf(locals).PUT('/v1/spaces/{space_id}/members/{principal}', {
				params: { path: { space_id: place.id, principal: locals.person.sub } },
				body: { role: 'org_curator' }
			}),
			'curator'
		);
	},

	/** Their role here taken; out of an organisation, those in its workspaces too (kb-api). */
	remove: async ({ locals, params, request }) => {
		const place = await membersOf(locals, params.space_id);
		const principal = personOf(await request.formData());
		return change(
			place,
			kbOf(locals).DELETE('/v1/spaces/{space_id}/members/{principal}', {
				params: { path: { space_id: place.id, principal } }
			}),
			'gone'
		);
	},

	revoke: async ({ locals, params, request }) => {
		const place = await membersOf(locals, params.space_id);
		const invitation = invitationOf(await request.formData());
		return change(
			place,
			kbOf(locals).DELETE('/v1/spaces/{space_id}/members/invitations/{invitation}', {
				params: { path: { space_id: place.id, invitation } }
			}),
			'revoked'
		);
	},

	resend: async ({ locals, params, request }) => {
		const place = await membersOf(locals, params.space_id);
		const invitation = invitationOf(await request.formData());
		return change(
			place,
			kbOf(locals).POST('/v1/spaces/{space_id}/members/invitations/{invitation}/resend', {
				params: { path: { space_id: place.id, invitation } }
			}),
			'resent'
		);
	}
};
