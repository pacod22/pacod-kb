/**
 * The Broker page (web/routers/broker.py, templates/broker/): the connection's PUT body
 * (`config_body`), the search's query as FastAPI read it, the catalogue's filter (the router's,
 * run in the browser as the person types), and what the templates drew of the pipeline's answers.
 * Broker text is written by other providers: it is drawn as text, never as markup or a link.
 */
import * as jinja from '#lib/jinja.ts';
import { floatOr, getOr, got, items, or, percent, sourceBadge } from '#lib/pipeline/ai.ts';
import * as py from '#lib/python.ts';

type Dict = Record<string, unknown>;

/** What the search may ask for (`KINDS`); a kind alone lists what the broker has of it. */
export const KINDS = ['model', 'embedding', 'mcp_server', 'agent', 'tool', 'compute', 'dataset'];

/** A kind as the templates wrote it (`| replace('_', ' ')`). */
export const kindText = (kind: unknown) => jinja.shown(kind).replaceAll('_', ' ');

/** What the Broker page's forms answer: done, or why not, said where the form is. */
export interface Said {
	which: 'config' | 'test';
	message?: string;
	saved?: boolean;
	/** A test's outcome: the pipeline's answer, or why there is none. */
	probe?: Dict;
}

// ---- the connection's form ----------------------------------------------------------------------

/** What a connection field becomes: a value, or null for the deployment's; the token "" is open
 * mode (no token). */
export type BrokerBody = {
	url?: string | null;
	timeout_seconds?: number | null;
	token?: string | null;
};

export const TIMEOUT = 'The timeout must be a number of seconds.';

const trailing = (text: string) => text.replace(/\/+$/, '');

/**
 * `config_body`: the form as the pipeline's PUT body (a field only when it changed, or back to the
 * deployment's), and why it cannot be sent. A timeout of nan or inf that would be sent is refused
 * here, after Python's own checks: its httpx would not put one in JSON, and null would mean the
 * deployment's.
 */
export function brokerBody(form: Map<string, string>): { body: BrokerBody; error: string | null } {
	const get = (key: string) => form.get(key) ?? '';
	const body: BrokerBody = {};
	if (get('url_deployment')) body.url = null;
	else {
		const url = py.strip(get('url'));
		if (trailing(url) !== trailing(py.strip(get('url_current')))) body.url = url;
	}
	if (get('timeout_deployment')) body.timeout_seconds = null;
	else {
		const raw = py.strip(get('timeout_seconds'));
		if (raw) {
			const timeout = py.float(raw);
			if (timeout === null) return { body, error: TIMEOUT };
			if (timeout !== py.float(get('timeout_current'))) body.timeout_seconds = timeout;
		}
	}
	// An action not known is Keep (`_TOKEN_ACTIONS`): only these three change the token.
	const action = form.get('token_action');
	if (action === 'set') {
		const token = py.strip(get('token'));
		if (!token) return { body, error: 'Enter the token, or choose another option.' };
		body.token = token;
	} else if (action === 'open') body.token = '';
	else if (action === 'deployment') body.token = null;
	const timeout = body.timeout_seconds;
	return {
		body,
		error: typeof timeout === 'number' && !Number.isFinite(timeout) ? TIMEOUT : null
	};
}

// ---- the connection -----------------------------------------------------------------------------

export interface ConnectionView {
	/** The header's badge: on, off, or none when the pipeline gave nothing. */
	on: boolean | null;
	/** Whether the pipeline gave a connection to show (else only "did not answer"). */
	shown: boolean;
	configured: boolean;
	editable: boolean;
	url: { value: string; source: unknown; deployment: string; ownSet: boolean };
	timeout: {
		value: string;
		source: unknown;
		deployment: string;
		min: string;
		max: string;
		ownSet: boolean;
	};
	token: {
		source: unknown;
		configured: boolean;
		last4: string | null;
		whose: string;
		unreadable: boolean;
		/** The Deployment radio: for a token set here, or none at all. */
		deploymentOpen: boolean;
	};
}

/** _connection.html's view of `/broker/config`. */
export function connectionOf(cfg: unknown): ConnectionView {
	const url = getOr(cfg, 'url', {});
	const timeout = getOr(cfg, 'timeout_seconds', {});
	const token = getOr(cfg, 'token', {});
	const bounds = getOr(getOr(cfg, 'bounds', {}), 'timeout_seconds', {});
	const last4 = got(token, 'last4');
	const tokenSource = got(token, 'source');
	return {
		on: jinja.truthy(got(cfg, 'configured')) ? true : jinja.truthy(cfg) ? false : null,
		shown: jinja.truthy(cfg),
		configured: jinja.truthy(got(cfg, 'configured')),
		editable: jinja.truthy(got(cfg, 'editable')),
		url: {
			value: jinja.shown(getOr(url, 'value', '')),
			source: got(url, 'source'),
			deployment: jinja.shown(or(got(url, 'default'), '—')),
			ownSet: got(url, 'source') === 'console'
		},
		timeout: {
			value: floatOr(timeout, 'value', ''),
			source: got(timeout, 'source'),
			deployment: floatOr(timeout, 'default', '5'),
			min: floatOr(bounds, 'min', '1'),
			max: floatOr(bounds, 'max', '30'),
			ownSet: got(timeout, 'source') === 'console'
		},
		token: {
			source: tokenSource,
			configured: jinja.truthy(got(token, 'configured')),
			last4: jinja.truthy(last4) ? jinja.shown(last4) : null,
			whose: tokenSource === 'deployment' ? "the deployment's" : 'saved here',
			unreadable: jinja.truthy(got(token, 'unreadable')),
			deploymentOpen: tokenSource === 'console' || tokenSource === 'none'
		}
	};
}

export type ProbeView =
	| { accepted: true; client: string | null }
	| {
			accepted: false;
			error: string;
			reachable: boolean;
			ready: boolean;
			/** `'refused' if accepted == false`: Python's ==, 0 counted as false. */
			refused: boolean;
			hint: string | null;
	  };

/** A test's outcome as the panel said it; null when there is none to say. */
export function probeOf(probe: unknown): ProbeView | null {
	if (!jinja.truthy(probe)) return null;
	const accepted = getOr(probe, 'accepted', null);
	if (jinja.truthy(accepted)) {
		const client = got(probe, 'client');
		return { accepted: true, client: jinja.truthy(client) ? jinja.shown(client) : null };
	}
	const hint = got(probe, 'hint');
	return {
		accepted: false,
		error: jinja.shown(or(got(probe, 'error'), 'The test failed.')),
		reachable: jinja.truthy(got(probe, 'reachable')),
		ready: jinja.truthy(got(probe, 'ready')),
		refused: jinja.equal(accepted, false),
		hint: jinja.truthy(hint) ? jinja.shown(hint) : null
	};
}

// ---- the broker's facts (_macros.html) ----------------------------------------------------------

export interface FactsView {
	/** The score to two places, its label, and whether it is the provider's. */
	reputation: { score: string; label: string; providers: boolean } | null;
	price: string | null;
	status: { tone: 'good' | 'warn'; text: string } | null;
}

/** The macros `reputation`, `price` and `status` of a resource's facts. */
export function factsOf(f: unknown): FactsView {
	// `f and f.get(key)`: a value that is no dict has no facts (got gives nothing).
	const r = got(f, 'reputation');
	const price = got(f, 'price');
	const status = got(f, 'status');
	return {
		reputation: jinja.truthy(r)
			? {
					score: percent(getOr(r, 'score', 0), 2) ?? '',
					label: jinja.shown(getOr(r, 'label', null)),
					providers: got(r, 'of') === 'provider'
				}
			: null,
		price: jinja.truthy(price) ? jinja.shown(price) : null,
		status: jinja.truthy(status)
			? { tone: status === 'active' ? 'good' : 'warn', text: jinja.shown(status) }
			: null
	};
}

/** The macro `interfaces`: each one's protocol and address, as text. */
export function interfacesOf(item: unknown): { protocol: string; url: string }[] {
	return (items(getOr(item, 'interfaces', [])) ?? []).map((i) => ({
		protocol: jinja.shown(getOr(i, 'protocol', null)),
		url: jinja.shown(getOr(i, 'url', null))
	}));
}

// ---- the overview -------------------------------------------------------------------------------

const ROLES: Dict = {
	converter: 'Document conversion',
	security: 'Content-security second opinion'
};

export interface InUseRow {
	use: string;
	name: string;
	uses: string | null;
	/** `off` (switched off), `unlisted` (not in the gateway's list), or none. */
	mark: 'off' | 'unlisted' | null;
	resource: string | null;
	facts: FactsView;
}

export interface LinkedRow {
	id: string;
	usedAs: string[];
	resource: string;
	/** The resource's name, "unknown to the broker", or nothing to say. */
	known: { name: string } | 'unknown' | null;
	provider: string;
	facts: FactsView;
}

export interface OverviewView {
	unconfigured: boolean;
	/** The broker's failure, said when a broker is configured. */
	brokerError: string | null;
	gatewayError: string | null;
	inUse: InUseRow[] | null;
	linked: LinkedRow[] | null;
}

/** _overview.html's view of `/broker`. */
export function overviewOf(ov: unknown): OverviewView {
	const configured = jinja.truthy(got(ov, 'configured'));
	const brokerError = got(ov, 'broker_error');
	const gatewayError = got(ov, 'gateway_error');
	const gatewayListed = !jinja.truthy(gatewayError);
	const inUse = got(ov, 'in_use');
	const linked = got(ov, 'linked');
	return {
		unconfigured: !configured,
		brokerError: configured && jinja.truthy(brokerError) ? jinja.shown(brokerError) : null,
		gatewayError: jinja.truthy(gatewayError) ? jinja.shown(gatewayError) : null,
		inUse: !jinja.truthy(inUse)
			? null
			: (items(inUse) ?? []).map((u) => {
					const role = getOr(u, 'role', null);
					const uses = got(u, 'uses');
					const resource = got(u, 'broker_resource_id');
					return {
						use: jinja.shown(
							typeof role === 'string' && Object.hasOwn(ROLES, role) ? ROLES[role] : role
						),
						name: jinja.shown(getOr(u, 'name', null)),
						uses: jinja.truthy(uses) ? jinja.shown(uses) : null,
						mark: jinja.equal(getOr(u, 'enabled', null), false)
							? 'off'
							: gatewayListed && !jinja.truthy(got(u, 'listed'))
								? 'unlisted'
								: null,
						resource: jinja.truthy(resource) ? jinja.shown(resource) : null,
						facts: factsOf(got(u, 'facts'))
					};
				}),
		linked: !jinja.truthy(linked)
			? null
			: (items(linked) ?? []).map((row) => {
					const f = got(row, 'facts');
					return {
						id: jinja.shown(getOr(row, 'id', null)),
						usedAs: (items(getOr(row, 'used_as', [])) ?? []).map((role) =>
							role === 'converter' ? 'conversion' : 'security'
						),
						resource: jinja.shown(getOr(row, 'broker_resource_id', null)),
						known: jinja.truthy(f)
							? { name: jinja.shown(getOr(f, 'name', null)) }
							: configured && !jinja.truthy(brokerError)
								? 'unknown'
								: null,
						provider: jinja.truthy(f) ? jinja.shown(getOr(f, 'provider', null)) : '—',
						facts: factsOf(f)
					};
				})
	};
}

// ---- the catalogue ------------------------------------------------------------------------------

export interface CatalogueFilters {
	q: string;
	kind: string;
	usable: boolean;
}

export interface CatalogueRow {
	name: string;
	id: string;
	kind: string;
	provider: string;
	facts: FactsView;
	/** How the gateway calls it, when it offers it. */
	call: string | null;
}

export interface CatalogueView {
	/** The catalogue could not be read: why, and nothing else. */
	brokerError: string | null;
	gatewayError: string | null;
	shown: number;
	total: number;
	truncated: boolean;
	rows: CatalogueRow[];
}

/** `str(value or "")` of a listing's field. */
const text = (value: unknown) => (jinja.truthy(value) ? jinja.shown(value) : '');

/** `_matches`: every word in the listing's id, name, provider, summary, called name or tags. */
function matches(item: unknown, words: string[]): boolean {
	const fields = ['id', 'name', 'provider', 'summary', 'upstream_id'].map((k) =>
		text(got(item, k))
	);
	const tags = (items(or(got(item, 'tags'), [])) ?? []).map((t) => jinja.shown(t));
	const haystack = `${py.lower(fields.join(' '))} ${py.lower(tags.join(' '))}`;
	return words.every((w) => haystack.includes(w));
}

/** `broker_catalogue`'s filter and _catalogue.html's view of `/broker/catalogue`. */
export function catalogueOf(data: unknown, filters: CatalogueFilters): CatalogueView {
	const all = (items(or(got(data, 'items'), [])) ?? []).filter(
		(i) => i !== null && typeof i === 'object' && !Array.isArray(i)
	);
	let listed = all;
	const words = py.words(py.lower(filters.q));
	if (words.length) listed = listed.filter((i) => matches(i, words));
	if (filters.kind === 'model' || filters.kind === 'embedding')
		listed = listed.filter((i) => got(i, 'kind') === filters.kind);
	if (filters.usable)
		listed = listed.filter((i) => got(or(got(i, 'usage'), {}), 'state') === 'usable');
	const brokerError = got(data, 'broker_error');
	const gatewayError = got(data, 'gateway_error');
	return {
		brokerError: jinja.truthy(brokerError) ? jinja.shown(brokerError) : null,
		gatewayError: jinja.truthy(gatewayError) ? jinja.shown(gatewayError) : null,
		shown: listed.length,
		total: all.length,
		truncated: jinja.truthy(got(data, 'truncated')),
		rows: listed.map((item) => {
			const usage = getOr(item, 'usage', {});
			return {
				name: jinja.shown(or(got(item, 'name'), getOr(item, 'id', null))),
				id: jinja.shown(getOr(item, 'id', null)),
				kind: jinja.shown(getOr(item, 'kind', null)),
				provider: jinja.shown(or(got(item, 'provider'), '—')),
				facts: factsOf(item),
				call: got(usage, 'state') === 'usable' ? jinja.shown(getOr(usage, 'call', null)) : null
			};
		})
	};
}

// ---- the search ---------------------------------------------------------------------------------

/** The search the address asks for, as FastAPI read it (the last of each). */
export interface SearchQuery {
	q: string;
	kind: string;
	/** Words, a kind, or both: whether there is anything to search for. */
	searched: boolean;
	/** Why it is not sent: a field longer than FastAPI took (its 422). */
	refused: string | null;
}

export const UNREADABLE = 'The search in this address cannot be read.';

export function searchQueryOf(query: URLSearchParams): SearchQuery {
	const last = (key: string) => query.getAll(key).at(-1) ?? '';
	const q = last('q');
	const kind = last('kind');
	const refused = py.length(q) > 200 || py.length(kind) > 32 ? UNREADABLE : null;
	return {
		q,
		kind,
		searched: refused === null && (py.strip(q) !== '' || KINDS.includes(kind)),
		refused
	};
}

/** What the pipeline's `/broker/search` is sent: the words as given, a kind only when known. */
export const searchParams = (s: SearchQuery) =>
	KINDS.includes(s.kind) ? { q: s.q, kind: s.kind } : { q: s.q };

export interface HitRow {
	name: string;
	summary: string | null;
	id: string;
	kind: string;
	provider: string;
	facts: FactsView;
	interfaces: { protocol: string; url: string }[];
}

export interface SearchView {
	error: string | null;
	/** "No hits." */
	none: boolean;
	hits: HitRow[];
}

/** _search_results.html's view of a search's answer. */
export function searchOf(result: unknown, searched: boolean): SearchView {
	const error = got(result, 'broker_error');
	const hits = got(result, 'hits');
	if (jinja.truthy(error)) return { error: jinja.shown(error), none: false, hits: [] };
	if (!jinja.truthy(hits)) return { error: null, none: searched, hits: [] };
	return {
		error: null,
		none: false,
		hits: (items(hits) ?? []).map((hit) => {
			const summary = got(hit, 'summary');
			return {
				name: jinja.shown(or(got(hit, 'name'), getOr(hit, 'id', null))),
				summary: jinja.truthy(summary) ? jinja.shown(summary) : null,
				id: jinja.shown(getOr(hit, 'id', null)),
				kind: kindText(or(got(hit, 'kind'), '')),
				provider: jinja.shown(or(got(hit, 'provider'), '—')),
				facts: factsOf(hit),
				interfaces: interfacesOf(hit)
			};
		})
	};
}

/** The source badge of a connection field (the macro `source_badge`, as AI Management's). */
export { sourceBadge };
