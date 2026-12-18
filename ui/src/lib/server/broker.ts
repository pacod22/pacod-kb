/**
 * The Broker page (web/routers/broker.py): kb's connection to pacod-broker, what the broker says
 * of the models kb uses, its catalogue and a search. An admin's area: the gate refuses anyone
 * else before a load or an action runs, and the refused get no clients. kb only reads the broker;
 * the connection is the pipeline's, changed here. The token goes to the pipeline and nowhere
 * else: no answer carries it.
 */
import { fail, redirect } from '@sveltejs/kit';
import type {
	BrokerCatalogue,
	BrokerConnection,
	BrokerOverview,
	BrokerSearch
} from '#lib/api/pipeline.ts';
import * as broker from '#lib/broker/broker.ts';
import type { Said } from '#lib/broker/broker.ts';
import { at } from '#lib/paths.ts';
import { gatewayRefusal, lastOf } from '#lib/pipeline/ai.ts';
import { problemCode, problemText } from '#lib/problem.ts';
import type { PipelineApi } from './api.ts';
import { needRole, pipelineOf } from './clients.ts';
import { soft } from './read.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

export const UNREAD = 'The pipeline’s answer could not be read.';

/** How long the catalogue may take: the pipeline reads up to five pages a kind. */
const CATALOGUE_MS = 75_000;
/** How long a search or a test may take. */
const SEARCH_MS = 30_000;

const EMPTY_OVERVIEW: BrokerOverview = {
	configured: false,
	in_use: [],
	linked: [],
	broker_error: 'the pipeline did not answer',
	gateway_error: null
};

const isDict = (x: unknown): x is Record<string, unknown> =>
	x !== null && typeof x === 'object' && !Array.isArray(x);

/** A refusal's status for `fail()`, which carries no 2xx. */
const failing = (status: number) => (status >= 400 ? status : 502);

/** Why a read failed, as the page says it: the pipeline's reason, or that it did not answer. */
async function reading<T>(
	call: Promise<{ data?: unknown; error?: unknown; response: Response }>
): Promise<{ data: T } | { why: string }> {
	let answer;
	try {
		answer = await call;
	} catch {
		return { why: UNREAD };
	}
	const { data, error: e, response } = answer;
	if (!response.ok) return { why: problemText(e, response.status, 'The pipeline') };
	return isDict(data) ? { data: data as T } : { why: UNREAD };
}

/** The catalogue: read after the page is drawn (it may take long), never failing the page. */
async function catalogue(pipeline: PipelineApi): Promise<BrokerCatalogue> {
	const read = await reading<BrokerCatalogue>(
		pipeline.GET('/broker/catalogue', { signal: AbortSignal.timeout(CATALOGUE_MS) })
	);
	return 'data' in read ? read.data : { items: [], truncated: false, broker_error: read.why };
}

/** The page's connection and overview, and the catalogue as it comes: the layout's load, so a
 * search (the page's) reads none of them again. */
export async function brokerPage(locals: Locals) {
	const pipeline = pipelineOf(locals);
	const [overview, config] = await Promise.all([
		soft<BrokerOverview>(pipeline.GET('/broker'), EMPTY_OVERVIEW),
		soft<BrokerConnection>(pipeline.GET('/broker/config'), {})
	]);
	return { overview, config, catalogue: catalogue(pipeline) };
}

/** The search the address asks for: the question as read, and the broker's answer when there is
 * anything to search for. */
export async function brokerSearch(locals: Locals, url: URL) {
	const pipeline = pipelineOf(locals);
	const asked = broker.searchQueryOf(url.searchParams);
	let found: BrokerSearch | null = null;
	if (asked.searched) {
		const read = await reading<BrokerSearch>(
			pipeline.GET('/broker/search', {
				params: { query: broker.searchParams(asked) },
				signal: AbortSignal.timeout(SEARCH_MS)
			})
		);
		found = 'data' in read ? read.data : { hits: [], broker_error: read.why };
	}
	return { search: { ...asked, found } };
}

/** The overview's and the catalogue's own addresses, which htmx asked after a change: the page
 * (refused in place for anyone else). */
export function thePage(locals: Locals): never {
	needRole(locals, 'admin');
	redirect(303, at('/broker'));
}

/** The search's own address (htmx's): the page, searching for the same. */
export function searchPage(locals: Locals, url: URL): never {
	needRole(locals, 'admin');
	redirect(303, `${at('/broker')}${url.search}`);
}

/** The connection: only what changed is sent. */
export async function saveConfig(locals: Locals, form: FormData) {
	const refused = (status: number, message: string) =>
		fail(status, { which: 'config', message } satisfies Said);
	const pipeline = pipelineOf(locals);
	const { body, error: why } = broker.brokerBody(lastOf(form));
	if (why !== null) return refused(400, why);
	if (Object.keys(body).length === 0) return refused(400, 'Nothing changed.');
	const { error: e, response } = await pipeline.PUT('/broker/config', { body, parseAs: 'text' });
	if (problemCode(e) === 'unreachable')
		return refused(502, problemText(e, response.status, 'The pipeline'));
	if (response.status !== 200)
		return refused(failing(response.status), gatewayRefusal(e, response.status));
	return { which: 'config', saved: true } satisfies Said;
}

/** The connection back to the deployment's. */
export async function resetConfig(locals: Locals) {
	const { error: e, response } = await pipelineOf(locals).DELETE('/broker/config', {
		parseAs: 'text'
	});
	if (!response.ok)
		return fail(failing(response.status), {
			which: 'config',
			message: problemText(e, response.status, 'The pipeline')
		} satisfies Said);
	return { which: 'config', saved: true } satisfies Said;
}

/** Whether the broker in force answers, is ready and takes kb's credentials. A test that fails
 * is said, not refused. */
export async function testConnection(locals: Locals): Promise<Said> {
	const read = await reading<Record<string, unknown>>(
		pipelineOf(locals).POST('/broker/config/test', { signal: AbortSignal.timeout(SEARCH_MS) })
	);
	return {
		which: 'test',
		probe: 'data' in read ? read.data : { reachable: false, error: read.why }
	};
}
