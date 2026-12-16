/**
 * Sign-in through pacod-id, as pacod-aggregator's console does it (ui/src/lib/server/identity.ts):
 * the UI is a confidential client of pacod-id (a BFF). `@pacod/id-sveltekit` serves
 * /kb/auth/login, /kb/auth/callback and /kb/auth/logout and keeps pacod-id's tokens sealed in
 * one cookie; the session's access token is the bearer kb-api takes (audience pacod-kb, set on
 * the client pacod-kb-ui in pacod-id's configuration).
 *
 * The UI takes no back-channel logout: a session ended at pacod-id is refused by kb-api within
 * seconds (its copy of pacod-id's feed), and the UI then forgets the cookie.
 *
 * Without the issuer, the UI's origin, its client secret or the session secret, sign-in is off,
 * as in the Python UI: the UI still starts, /kb/healthz says identity "off" and /kb/login
 * answers 503. Set but wrong (a short session secret), it stops with the reason.
 *
 * Settings in, no SvelteKit modules: `identity.ts` passes the environment, tests their own.
 */
import type { Cookies } from '@sveltejs/kit';
import { createIdHandle, sealedCookie } from '@pacod/id-sveltekit';
import { at } from '#lib/paths.ts';

/** The cookie's name, the Python UI's; `__Host-` is put in front of it on https. */
export const COOKIE = 'kb_session';

export interface SignInSettings {
	/** pacod-id's public issuer (PACOD_ID_ISSUER). */
	issuer: string | undefined;
	/** pacod-id's internal listener (PACOD_ID_INTERNAL_URL). */
	internalUrl: string;
	/** The UI's client at pacod-id (PACOD_ID_UI_CLIENT_ID) and its secret (PACOD_ID_UI_SECRET). */
	clientId: string;
	clientSecret: string | undefined;
	/** Seals the session cookie (UI_SESSION_SECRET). */
	sessionSecret: string | undefined;
	/** The UI's address as people reach it, without /kb (KB_UI_ORIGIN). */
	origin: string | undefined;
}

export function signIn(settings: SignInSettings, warn: (message: string) => void) {
	const blank = Object.entries({
		PACOD_ID_ISSUER: settings.issuer,
		KB_UI_ORIGIN: settings.origin,
		PACOD_ID_UI_SECRET: settings.clientSecret,
		UI_SESSION_SECRET: settings.sessionSecret
	})
		.filter(([, value]) => !value)
		.map(([name]) => name);
	if (blank.length > 0) {
		warn(`Sign-in is not set up: ${blank.join(', ')} blank`);
		return null;
	}
	const issuer = settings.issuer!;
	const origin = settings.origin!;
	const sessionSecret = settings.sessionSecret!;
	if (sessionSecret.length < 32)
		throw new Error('UI_SESSION_SECRET must have at least 32 characters');
	const handle = createIdHandle({
		issuer,
		internalUrl: settings.internalUrl,
		clientId: settings.clientId,
		clientSecret: settings.clientSecret!,
		// The URIs registered at pacod-id for pacod-kb-ui, the Python UI's.
		redirectUri: `${origin}${at('/auth/callback')}`,
		postLogoutRedirectUri: `${origin}${at('/login')}?signed_out=1`,
		origin,
		basePath: at('/auth'),
		store: sealedCookie({ name: COOKIE, secret: sessionSecret }),
		secret: sessionSecret
	});
	const secure = origin.startsWith('https:');
	return {
		issuer,
		handle,
		account: `${issuer}/account`,
		/**
		 * Where to sign in, then come back to `next` (a path of the UI, base included); `hint`:
		 * the address pacod-id may fill in (an invitation's).
		 */
		loginPath(next: string, hint?: string | null): string {
			const query = new URLSearchParams({ next });
			if (hint) query.set('login_hint', hint);
			return `${at('/auth/login')}?${query}`;
		},
		/** Forgets the session in this browser (kb-api refused its token). */
		forget(cookies: Cookies): void {
			cookies.delete(secure ? `__Host-${COOKIE}` : COOKIE, { path: '/', secure });
		}
	};
}

export type Identity = NonNullable<ReturnType<typeof signIn>>;
