/**
 * /kb/healthz's `identity`, as the Python UI said it: `off` (sign-in is not set up), `ready` (who
 * may do what can be decided now) or `stale` (it cannot: kb-api's copy of pacod-id's decisions
 * is too old, or kb-api does not answer). kb-api decides for the UI, so its health says which.
 * pacod-stack's verify and Docker's health check read it. Pure, so that it is tested alone.
 */

export type IdentityState = 'off' | 'ready' | 'stale';

/** `kbApi`: kb-api's /health `identity`, or null when it did not answer. */
export function identityState(signIn: boolean, kbApi: string | null): IdentityState {
	if (!signIn) return 'off';
	if (kbApi === 'fresh') return 'ready';
	if (kbApi === 'off') return 'off';
	return 'stale';
}
