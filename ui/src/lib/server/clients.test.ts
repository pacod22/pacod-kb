import { isHttpError } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import type { KbApi, PipelineApi } from './api.ts';
import { kbOf, needRole, pipelineOf } from './clients.ts';

const kb = {} as KbApi;
const pipeline = {} as PipelineApi;
const person = {
	sub: 'u-1',
	name: '',
	email: '',
	permissions: [],
	levels: false,
	role: 'viewer' as const
};

/** What `run` threw: the status and message SvelteKit answers with. */
function thrown(run: () => unknown): { status: number; message: string } | null {
	try {
		run();
		return null;
	} catch (e) {
		if (!isHttpError(e)) throw e;
		return { status: e.status, message: e.body.message };
	}
}

describe('kbOf and pipelineOf', () => {
	it('give the clients the handle set', () => {
		const locals = { kb, pipeline, person, refused: null };
		expect(kbOf(locals)).toBe(kb);
		expect(pipelineOf(locals)).toBe(pipeline);
	});

	it('throw the request’s refusal', () => {
		const refused = { status: 503, message: 'Who may do what is not known right now.' };
		const locals = { kb: null, pipeline: null, person: null, refused };
		expect(thrown(() => kbOf(locals))).toEqual(refused);
		expect(thrown(() => pipelineOf(locals))).toEqual(refused);
	});

	it('refuse the pipeline to someone with no role at the platform', () => {
		const locals = { kb, pipeline: null, person: { ...person, role: null }, refused: null };
		expect(thrown(() => pipelineOf(locals))?.status).toBe(403);
	});
});

describe('needRole', () => {
	it('asks for the role, or more', () => {
		const as = (role: 'viewer' | 'editor' | 'admin' | null) => ({
			kb,
			pipeline,
			person: { ...person, role },
			refused: null
		});
		expect(thrown(() => needRole(as('admin'), 'admin'))).toBeNull();
		expect(thrown(() => needRole(as('editor'), 'editor'))).toBeNull();
		expect(thrown(() => needRole(as('editor'), 'admin'))).toEqual({
			status: 403,
			message: "This is for kb's administrators."
		});
		expect(thrown(() => needRole(as(null), 'viewer'))?.status).toBe(403);
	});

	it('throws the request’s refusal first', () => {
		const refused = { status: 502, message: 'kb-api did not answer' };
		const locals = { kb: null, pipeline: null, person: null, refused };
		expect(thrown(() => needRole(locals, 'viewer'))).toEqual(refused);
	});
});

describe('the routes', () => {
	const files: Record<string, string> = import.meta.glob('/src/routes/**/*.{ts,svelte}', {
		query: '?raw',
		import: 'default',
		eager: true
	});

	it('reach kb-api and the pipeline through kbOf and pipelineOf', () => {
		expect(Object.keys(files).length).toBeGreaterThan(5);
		const direct = Object.entries(files)
			.filter(([, text]) => /locals\.(kb|pipeline)\b/.test(text))
			.map(([file]) => file);
		// The layout asks the pipeline's mode for the sidebar, when it has the pipeline at all.
		expect(direct).toEqual(['/src/routes/(app)/+layout.server.ts']);
	});

	/** An import of the clients' module, or of the settings (the pipeline's URL and key). */
	const OWN_CLIENT =
		/^\s*(?:import|export)\s+(?!type\s)[^;]*?from\s+['"][^'"]*(\$app\/env\/private|\$env\/|\/server\/api(\.ts)?['"])/m;

	it('make no client of their own: neither the clients’ module nor the settings', () => {
		// Such a client would be one the gate never saw.
		const own = Object.entries(files)
			.filter(([, text]) => OWN_CLIENT.test(text))
			.map(([file]) => file);
		expect(own).toEqual([]);
	});

	it('know such an import when they see one', () => {
		const seen = (line: string) => OWN_CLIENT.test(line);
		expect(seen("import { PIPELINE_API_SECRET } from '$app/env/private';")).toBe(true);
		expect(seen("import { env } from '$env/dynamic/private';")).toBe(true);
		expect(seen("import { pipelineApi } from '#lib/server/api.ts';")).toBe(true);
		expect(seen('import { kbApi } from "../../../lib/server/api";')).toBe(true);
		expect(seen("import { kbOf } from '#lib/server/clients.ts';")).toBe(false);
		expect(seen("import type { PageServerLoad } from './$types';")).toBe(false);
		// A type makes no client.
		expect(seen("import type { KbApi } from '#lib/server/api.ts';")).toBe(false);
		// Handed on is as good as made.
		expect(seen("export { kbApi } from '#lib/server/api.ts';")).toBe(true);
		expect(seen("export * from '$env/dynamic/private';")).toBe(true);
		expect(seen("export type { KbApi } from '#lib/server/api.ts';")).toBe(false);
	});
});
