/** /kb/healthz: always 200, so Docker sees the process; `identity` says whether people get in. */
import type { KbApi } from './api.ts';
import { identityState, type IdentityState } from '#lib/health.ts';

export async function healthz(
	kb: KbApi,
	signIn: boolean
): Promise<{ status: 'ok'; identity: IdentityState }> {
	if (!signIn) return { status: 'ok', identity: 'off' };
	const { data, response } = await kb.GET('/health', { signal: AbortSignal.timeout(3_000) });
	return {
		status: 'ok',
		identity: identityState(true, response.ok ? (data?.identity ?? null) : null)
	};
}
