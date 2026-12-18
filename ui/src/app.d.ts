import type { components } from '#lib/api/kb-api.d.ts';
import type { Refusal } from '#lib/gates.ts';
import type { KbApi, PipelineApi } from '#lib/server/api.ts';
import type { IdSession } from '@pacod/id-sveltekit';

declare global {
	namespace App {
		interface Locals {
			/** pacod-id's session, refreshed when due; set by @pacod/id-sveltekit's handle. */
			session?: IdSession | null;
			/**
			 * kb-api, with this request's bearer; null when the request is refused. Through
			 * `kbOf` (#lib/server/clients.ts), which says why.
			 */
			kb: KbApi | null;
			/**
			 * The pipeline, with the UI's key and the person as X-KB-Actor; null when the request is
			 * refused or the person has no role at the platform. Through `pipelineOf`.
			 */
			pipeline: PipelineApi | null;
			/** Who is signed in and what kb lets them do, as kb-api says (/v1/session). */
			person: components['schemas']['SessionInfo'] | null;
			/**
			 * Why this request goes no further: kb-api could not say who this is (503, 502), or the
			 * path asks for a role they lack (403, #lib/gates.ts).
			 */
			refused: Refusal | null;
		}

		interface PageState {
			/** An AI call opened over the calls' list (shallow routing): its page's data. */
			call?: Record<string, unknown>;
		}
	}
}

export {};
