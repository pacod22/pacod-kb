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
	it('reach kb-api and the pipeline through kbOf and pipelineOf', () => {
		const files: Record<string, string> = import.meta.glob('/src/routes/**/*.{ts,svelte}', {
			query: '?raw',
			import: 'default',
			eager: true
		});
		expect(Object.keys(files).length).toBeGreaterThan(5);
		const direct = Object.entries(files)
			.filter(([, text]) => /locals\.(kb|pipeline)\b/.test(text))
			.map(([file]) => file);
		// The layout asks the pipeline's mode for the sidebar, when it has the pipeline at all.
		expect(direct).toEqual(['/src/routes/(app)/+layout.server.ts']);
	});
});
