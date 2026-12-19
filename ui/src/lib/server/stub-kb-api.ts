/**
 * For tests of form actions: a stub kb-api behind the real client (api.ts), and what an action is
 * given. The stub reads each request as `fetch` would, so what a test checks is what kb-api gets.
 * It answers the pipeline too (its client is in `locals` as well): its paths are not kb-api's.
 */
import { afterEach, beforeEach, vi } from 'vitest';
import type { EntryField, SpaceTree } from '#lib/api/levels.ts';
import { kbApi, pipelineApi } from './api.ts';

export interface Sent {
	method: string;
	path: string;
	query: URLSearchParams;
	headers: Headers;
	/** `error` where the call sends an upload (`UPLOAD`), else `follow`. */
	redirect: RequestRedirect;
	form: FormData | null;
	json: unknown;
}

export interface Stub {
	/** kb-api's answers by method and path: a list is given out in turn, its last one from then on.
	 * `text`, when given, is the body as sent, in place of `body` as JSON. */
	answers: Record<string, { status: number; body: unknown; text?: string }[]>;
	sent: Sent[];
}

/** kb-api as a stub for every test of the file that calls this; answers nothing it was not given. */
export function stubKbApi(): Stub {
	const stub: Stub = { answers: {}, sent: [] };
	beforeEach(() => {
		stub.answers = {};
		stub.sent = [];
		vi.stubGlobal('fetch', async (input: Request, init?: RequestInit) => {
			// What fetch makes of what it is given, before it sends it.
			const request = new Request(input, init);
			const { pathname: path, searchParams: query } = new URL(request.url);
			const type = request.headers.get('content-type') ?? '';
			stub.sent.push({
				method: request.method,
				path,
				query,
				headers: request.headers,
				redirect: request.redirect,
				form: type.startsWith('multipart/form-data') ? await request.formData() : null,
				json: type.startsWith('application/json') ? await request.json() : null
			});
			const queue = stub.answers[`${request.method} ${path}`] ?? [];
			const answer = queue.length > 1 ? queue.shift() : queue[0];
			if (!answer) throw new TypeError('fetch failed');
			if (answer.text !== undefined)
				return new Response(answer.text, {
					status: answer.status,
					headers: { 'content-type': 'application/json' }
				});
			return Response.json(answer.body, { status: answer.status });
		});
	});
	afterEach(() => vi.unstubAllGlobals());
	return stub;
}

export const ok = (body: unknown, status = 200) => [{ status, body }];
/** An answer that says it is JSON and is not. */
export const garbled = (status = 200) => [{ status, body: null, text: '{"cut off' }];
export const refused = (status: number, code: string, message: string, fields?: object) => [
	{ status, body: { error: { code, message, ...(fields ? { fields } : {}) } } }
];

/** The boundary of a multipart body written by hand, as a browser sends one. */
export const BOUNDARY = '----WebKitFormBoundary7MA4YWxkTrZu0gW';

/** A form sent to an action, as SvelteKit gives it one; a string is the body as a browser sent it.
 * `person`: who kb-api said is signing in (/v1/session), when the action asks. */
export function event(
	form: FormData | string,
	params: Record<string, string>,
	query = '',
	person: { sub: string; role?: 'admin' | 'editor' | 'viewer' | null } | null = null
) {
	const headers: Record<string, string> =
		typeof form === 'string' ? { 'content-type': `multipart/form-data; boundary=${BOUNDARY}` } : {};
	return {
		locals: {
			kb: kbApi('http://kb-api.test', 'the-token'),
			pipeline: pipelineApi('http://pipeline.test', 'the-key', 'usr_me'),
			person,
			refused: null
		},
		params,
		url: new URL(`http://kb.test/kb/spaces/somewhere?${query}`),
		request: new Request('http://kb.test/kb/spaces/somewhere', {
			method: 'POST',
			body: form,
			headers
		})
	} as never;
}

/** A page asked for (`path` under /kb, with its query), as SvelteKit gives its load the request. */
export function viewing(path: string) {
	return {
		locals: {
			kb: kbApi('http://kb-api.test', 'the-token'),
			pipeline: pipelineApi('http://pipeline.test', 'the-key', 'usr_me'),
			person: null,
			refused: null
		},
		url: new URL(`http://kb.test/kb${path}`)
	} as never;
}

export function formOf(pairs: [string, string | File][]): FormData {
	const form = new FormData();
	for (const [name, value] of pairs) form.append(name, value);
	return form;
}

export function field(
	key: string,
	kind: EntryField['kind'],
	more: Partial<EntryField> = {}
): EntryField {
	return {
		key,
		label: key[0].toUpperCase() + key.slice(1),
		kind,
		required: false,
		shown_to: 'colleagues',
		in_lists: true,
		hidden: false,
		hint: '',
		long: false,
		choices: [],
		to: [],
		watched: false,
		...more
	};
}

type May = { read: boolean; write: boolean; define: boolean; curate: boolean; members: boolean };
const ALL: May = { read: true, write: true, define: true, curate: false, members: false };

function space(id: string, kind: 'organisation' | 'private', may: May) {
	return {
		id,
		kind,
		organisation_id: 'org-1',
		name: kind === 'organisation' ? 'Acme' : '',
		ready: true,
		for_agents: false,
		may,
		documents: 0,
		entries: 2,
		waiting: 0
	};
}

/** Acme (spc_org) and the person's private space in it (spc_me); `may` there, and whether they
 * are one of pacod-id's administrators. */
export function treeOf(may: Partial<May> = {}, idAdmin = false): SpaceTree {
	return {
		organisations: [
			{
				...space('spc_org', 'organisation', { ...ALL, ...may }),
				workspaces: [],
				private: space('spc_me', 'private', { ...ALL, ...may }),
				leavers: 0
			}
		],
		id_admin: idAdmin,
		shared: false
	};
}
