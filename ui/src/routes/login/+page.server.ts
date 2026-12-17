import { error, redirect } from '@sveltejs/kit';
import { loginMessage, loginReason } from '#lib/login.ts';
import { nextPath } from '#lib/paths.ts';
import { identity } from '#lib/server/identity.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
	if (!identity) error(503, 'Sign-in is not set up on this server.');
	const next = nextPath(url.searchParams.get('next'));
	const reason = loginReason(url.searchParams);
	if (reason === null) {
		// Signed in already: on to the page. Otherwise straight to pacod-id, with the address an
		// invitation was for, when pacod-id sent one.
		if (locals.session) redirect(303, next);
		redirect(303, identity.loginPath(next, url.searchParams.get('login_hint')));
	}
	return { message: loginMessage(reason), signIn: identity.loginPath(next) };
};
