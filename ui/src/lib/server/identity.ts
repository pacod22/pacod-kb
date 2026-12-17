/** The UI's sign-in (`signin.ts`), from its settings. */
import {
	KB_UI_ORIGIN,
	PACOD_ID_INTERNAL_URL,
	PACOD_ID_ISSUER,
	PACOD_ID_UI_CLIENT_ID,
	PACOD_ID_UI_SECRET,
	UI_SESSION_SECRET
} from '$app/env/private';
import { building } from '$app/env';
import { log } from './log.ts';
import { signIn, type Identity } from './signin.ts';

/**
 * Null while the image is built, when none of these settings exist, and when sign-in is not set
 * up. There is then no way in: every page sends people to /kb/login, which says so.
 */
export const identity: Identity | null = building
	? null
	: signIn(
			{
				issuer: PACOD_ID_ISSUER,
				internalUrl: PACOD_ID_INTERNAL_URL,
				clientId: PACOD_ID_UI_CLIENT_ID,
				clientSecret: PACOD_ID_UI_SECRET,
				sessionSecret: UI_SESSION_SECRET,
				origin: KB_UI_ORIGIN
			},
			(message) => log('warn', 'kb_ui.identity', message)
		);
