import type { components } from '#lib/api/kb-api.d.ts';
import type { KbApi, PipelineApi } from '#lib/server/api.ts';
import type { IdSession } from '@pacod/id-sveltekit';

declare global {
	namespace App {
		interface Locals {
			/** pacod-id's session, refreshed when due; set by @pacod/id-sveltekit's handle. */
			session?: IdSession | null;
			/** kb-api, with this request's bearer. */
			kb: KbApi;
			/** The pipeline, with the UI's key and the person as X-KB-Actor. */
			pipeline: PipelineApi;
			/** Who is signed in and what kb lets them do, as kb-api says (/v1/session). */
			person: components['schemas']['SessionInfo'] | null;
			/** Set when kb-api could not say: no signed-in page can be drawn. */
			unavailable: { status: number; message: string } | null;
		}
	}
}

export {};
