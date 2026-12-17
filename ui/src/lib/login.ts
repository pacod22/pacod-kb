/**
 * What /kb/login says for each reason it is shown, as the Python UI's auth_routes.py did. Pure,
 * so that it is tested without SvelteKit.
 */

const MESSAGES: Record<string, string> = {
	signed_out: 'You are signed out.',
	ended: 'Your session ended. Sign in again.',
	access_denied: 'The sign-in was cancelled.',
	login_required: 'Sign in to continue.'
};

const CODE = /^[a-z_]{1,40}$/;

/**
 * The reason in the query (`signed_out`, `ended`, or pacod-id's `error`), or null: no reason,
 * so the visit is to sign in (pacod-id's initiate_login_uri, after an invitation).
 */
export function loginReason(query: URLSearchParams): string | null {
	if (query.has('signed_out')) return 'signed_out';
	if (query.has('ended')) return 'ended';
	return query.get('error');
}

/** The sentence for a reason; a code it does not know is named, if it looks like one. */
export function loginMessage(reason: string): string {
	const known = MESSAGES[reason];
	if (known) return known;
	return `The sign-in failed (${CODE.test(reason) ? reason : 'error'}).`;
}
