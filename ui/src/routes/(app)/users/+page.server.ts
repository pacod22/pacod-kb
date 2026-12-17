// Who holds which of kb's roles at the platform, and who is invited to one (web/routers/members.py),
// through kb-api's /v1/members, which asks pacod-id's admin API as the person. kb's
// administrators' alone (#lib/gates.ts). As in the Python UI, a change is answered on the page
// itself: what was done, or a link to hand over, shown this once and never put in an address.
import { error, fail } from '@sveltejs/kit';
import type { Invited, MemberList } from '#lib/api/levels.ts';
import { isPrincipal } from '#lib/levels/ids.ts';
import { problemText } from '#lib/problem.ts';
import { strip } from '#lib/python.ts';
import { kbOf } from '#lib/server/clients.ts';
import { attempt, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { data, error: e, response } = await kbOf(locals).GET('/v1/members');
	if (response.ok && data) return { ...(data as unknown as MemberList), error: null };
	const text = problemText(e, response.status, 'kb-api');
	// Not theirs to see is a page of its own; pacod-id not answering is said here.
	if (response.status === 403) error(403, text);
	const none: MemberList = { members: [], invitations: [], roles: [], grantable: [] };
	return { ...none, error: text };
};

type Call = Parameters<typeof attempt>[0];

/** What a change says when it is done, or why it was refused. */
async function told(call: Call, notice: string) {
	const answer = await attempt(call, { everything: true });
	if (!answer.ok) return fail(answer.status, { error: answer.refused.error });
	return { notice };
}

function principalOf(form: FormData) {
	const principal = textOf(form, 'principal');
	return isPrincipal(principal) ? principal : null;
}

export const actions: Actions = {
	/** `as_link`: a link to hand over, instead of pacod-id's mail. */
	invite: async ({ locals, request }) => {
		const form = await request.formData();
		const email = strip(textOf(form, 'email'));
		const role = form.has('role') ? textOf(form, 'role') : 'viewer';
		const answer = await attempt<Invited>(
			kbOf(locals).POST('/v1/members/invitations', {
				body: { email, role, link: textOf(form, 'as_link') !== '' }
			}),
			{ everything: true }
		);
		if (!answer.ok) return fail(answer.status, { error: answer.refused.error });
		const { link } = answer.data;
		const mailed = link ? '' : ' pacod-id mailed the invitation.';
		return { notice: `Invited ${email} as ${role}.${mailed}`, link };
	},

	role: async ({ locals, request }) => {
		const form = await request.formData();
		const principal = principalOf(form);
		if (!principal) return fail(404, { error: 'Unknown member.' });
		const role = textOf(form, 'role');
		return told(
			kbOf(locals).PUT('/v1/members/{principal}', {
				params: { path: { principal } },
				body: { role }
			}),
			`Role changed to ${role}.`
		);
	},

	remove: async ({ locals, request }) => {
		const principal = principalOf(await request.formData());
		if (!principal) return fail(404, { error: 'Unknown member.' });
		return told(
			kbOf(locals).DELETE('/v1/members/{principal}', { params: { path: { principal } } }),
			'Removed from the knowledge base.'
		);
	},

	revoke: async ({ locals, request }) => {
		const invitation = textOf(await request.formData(), 'invitation');
		if (!isPrincipal(invitation)) return fail(404, { error: 'Unknown invitation.' });
		return told(
			kbOf(locals).DELETE('/v1/members/invitations/{invitation}', {
				params: { path: { invitation } }
			}),
			'Invitation revoked.'
		);
	},

	resend: async ({ locals, request }) => {
		const invitation = textOf(await request.formData(), 'invitation');
		if (!isPrincipal(invitation)) return fail(404, { error: 'Unknown invitation.' });
		return told(
			kbOf(locals).POST('/v1/members/invitations/{invitation}/resend', {
				params: { path: { invitation } }
			}),
			'Invitation sent again.'
		);
	}
};
