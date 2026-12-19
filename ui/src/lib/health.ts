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

/**
 * Whether a page can be read again now: /kb/healthz (`url`) answers, and who may do what can be
 * decided (`ready`, or `off`). Asked before reading a page again after one of its forms got no
 * answer: a reading again that fails draws Kit's error page in the page's place.
 */
export async function canReadAgain(
	fetcher: typeof fetch,
	url: string,
	ms = 5_000
): Promise<boolean> {
	try {
		const answered = await fetcher(url, {
			headers: { accept: 'application/json' },
			cache: 'no-store',
			redirect: 'manual',
			signal: AbortSignal.timeout(ms)
		});
		if (!answered.ok) return false;
		const said = (await answered.json()) as { identity?: unknown } | null;
		return said?.identity === 'ready' || said?.identity === 'off';
	} catch {
		return false;
	}
}
