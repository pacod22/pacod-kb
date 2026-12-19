/**
 * The pipeline's answers the pages read, typed by hand as `levels.ts` types kb-api's: its routes
 * return plain dicts, so the OpenAPI schema says nothing of them.
 */

/** A job (`pipeline/api.py`: `_create_job`, and `_job_from_row` for one read back from the
 * database). `result` is what the job's runner finished with; its shape depends on `type`. */
export interface Job {
	job_id: string;
	type: string;
	/** pending, running, done or error. */
	status: string;
	created_at: string;
	finished_at: string | null;
	params: Record<string, unknown>;
	result: Record<string, unknown> | null;
	error: string | null;
	/** `_update_job_progress`: how far a running job is; `percent` is a whole number. */
	progress: { current?: number; total?: number; percent?: number; message?: string } | null;
}

/** `GET /jobs`: the last 50, newest first. */
export interface JobList {
	jobs: Job[];
}

/** `POST /jobs/{id}/restart`: the new job. */
export interface Restarted {
	job_id: string;
	restarted_from: string;
}

/** `GET /settings` (`_settings_view`): the runtime switches, what is active, and the gateway's
 * state. Any key may be missing where the pages read it (they read `{}` when the call fails). */
export interface Settings {
	content_security_enabled?: boolean | null;
	llm_converter_enabled?: boolean | null;
	language_validation_enabled?: boolean | null;
	gateway_configured?: boolean | null;
	active_collection?: string | null;
	active_project?: string | null;
	[key: string]: unknown;
}

/** `GET /collections`: kb's Qdrant collections, and the active one. */
export interface Collections {
	collections?: { name?: string; points_count?: number | null }[] | null;
	active?: string | null;
}

/** A project of `GET /projects`, with its documents counted. */
export interface ProjectLine {
	slug: string;
	name: string;
	collection_name?: string;
	created_at?: string;
	description?: string;
	doc_count?: number;
}

/** `GET /projects`. */
export interface Projects {
	projects?: ProjectLine[] | null;
	active?: string | null;
}

/** A document's manifest (`GET /documents`, and a document's own). The pages read it as the
 * Python UI's templates did, any key missing or of another kind: what they read is `unknown`. */
export interface Manifest {
	doc_id?: unknown;
	status?: unknown;
	valid_until?: unknown;
	[key: string]: unknown;
}

/** `GET /documents/{doc_id}`: its manifest, its converted text, the document that replaced it,
 * and its source file's size (a filesystem store's only: null in a database). */
export interface DocumentView {
	manifest?: unknown;
	body?: unknown;
	superseded_by?: unknown;
	source_size?: unknown;
}

/** What a maintenance call answers when it has queued its job. */
export interface Started {
	job_id: string;
}

/** `GET /ai/gateway` (`gateway_status`): whether AI is set up, where, and the models in use. */
export interface GatewayState {
	configured?: boolean;
	url?: string;
	/** The models in use the gateway does not offer; null when its list cannot be read. */
	models_missing?: string[] | null;
	converter_model?: string;
	converter_model_uses?: string | null;
	security_model?: string;
	security_model_uses?: string | null;
	extract_model?: string;
	extract_model_uses?: string | null;
	converter_enabled?: boolean;
	security_llm_enabled?: boolean;
}

/** Where a gateway setting comes from: set here, the deployment's, or none. */
export type Source = 'console' | 'deployment' | 'none';

/** `GET /ai/gateway/config` (`gateway_config.describe`): the connection, never its key. */
export interface GatewayConnection {
	configured?: boolean;
	url?: { value?: string; source?: Source; default?: string };
	api_key?: {
		configured?: boolean;
		source?: Source;
		last4?: string | null;
		deployment_configured?: boolean;
		unreadable?: boolean;
	};
	agent_id?: { value?: string; source?: Source; default?: string };
	/** Seconds, a float. */
	idle_timeout_seconds?: { value?: number; source?: Source; default?: number };
	/** A key can be stored here: the pipeline has a PIPELINE_API_SECRET. */
	editable?: boolean;
	bounds?: { idle_timeout_seconds?: { min?: number; max?: number } };
}

/** `POST /ai/gateway/ping`: the gateway's list, or one tiny completion (billed). */
export interface Ping {
	ok?: boolean;
	mode?: string;
	models?: string[];
	templates?: string[];
	latency_ms?: number;
	model?: string;
	model_served?: string | null;
	request_id?: string | null;
	cost?: number | null;
	currency?: string | null;
	reply?: string;
	error?: string;
	code?: string;
}

/** `GET /llm-config` (`_llm_state`): the models' settings in force, the deployment's, and the
 * names to offer. */
export interface LlmState {
	effective?: Record<string, unknown>;
	env_default?: Record<string, unknown>;
	available_models?: string[];
	/** Each `@template` and the model it uses. */
	templates?: Record<string, string>;
	/** Settings the reading agent's published version sets itself. */
	managed?: string[];
	broker_models?: { name?: string; provider?: string; price?: string; usable?: boolean }[];
	broker_error?: string | null;
}

/** `GET /llm-prompts` (`_prompt_state`). */
export interface Prompts {
	prompts?: {
		id?: string;
		label?: string;
		description?: string;
		value?: string;
		overridden?: boolean;
		/** Set by the reading agent's published version. */
		managed?: boolean;
	}[];
}

/** A window of `GET /usage-events/overview`, or a table's row of the summary. */
export interface Usage {
	cost_usd?: number;
	input_tokens?: number;
	output_tokens?: number;
	cached_tokens?: number;
	event_count?: number;
}

/** `GET /usage-events/overview`: the hour, day, week and month so far. */
export type UsageOverview = Partial<Record<'hour' | 'day' | 'week' | 'month', Usage>>;

/** `GET /usage-events/summary`: one range, by bucket, model, provider, purpose and person. */
export interface UsageSummary {
	bucket?: string;
	range_start?: string;
	range_end?: string;
	totals?: Usage;
	timeseries?: (Usage & { bucket?: string; tokens?: number })[];
	/** The top 8 models, then `Other`: a value for each bucket. */
	model_series?: { model?: string; cost_usd?: number[]; tokens?: number[] }[];
	by_model?: (Usage & { model?: string })[];
	by_provider?: (Usage & { provider?: string })[];
	by_purpose?: (Usage & { purpose?: string })[];
	by_user?: (Usage & { user_id?: string })[];
	provider_options?: string[];
	model_options?: string[];
}

/** An AI call, as `GET /ai-interactions` lists it (`_ai_interaction_summary`). */
export interface Interaction {
	id?: number;
	created_at?: string;
	provider?: string;
	model?: string;
	purpose?: string;
	model_role?: string | null;
	status?: string;
	input_tokens?: number;
	output_tokens?: number;
	cached_tokens?: number;
	cost_usd?: number;
	currency?: string | null;
	cost_source?: string;
	model_served?: string | null;
	request_id?: string | null;
	turn_id?: string | null;
	doc_id?: string | null;
	user_id?: string | null;
	/** Made for a space: its texts are Activity's. */
	level?: boolean;
	duration_ms?: number;
	finish_reason?: string | null;
	error?: string | null;
}

/** `GET /ai-interactions/{id}` (`_ai_interaction_detail`): with what it was sent and answered. */
export interface InteractionDetail extends Interaction {
	request_system?: string | null;
	request_user?: string | null;
	response_text?: string | null;
	temperature?: number | null;
	max_tokens?: number | null;
	meta_json?: string | null;
}

/** `GET /ai-interactions`: a page of calls, newest first, and the filters' choices. */
export interface Interactions {
	interactions?: Interaction[];
	total?: number;
	limit?: number;
	offset?: number;
	purpose_options?: string[];
	provider_options?: string[];
}

// ---- the broker (pipeline/api_routes/broker.py) --------------------------------------------------

/** A broker resource cut to what the Broker page shows (`compact_hit`). */
export interface BrokerFacts {
	id?: string;
	kind?: string;
	name?: string;
	summary?: string;
	provider?: string;
	price?: string;
	reputation?: { score?: number; label?: string; of?: 'resource' | 'provider' } | null;
	status?: string;
	interfaces?: { protocol?: string; url?: string }[];
	tags?: string[];
	upstream_id?: string;
}

/** `GET /broker`: the models kb uses and the gateway's models linked to the broker. */
export interface BrokerOverview {
	configured?: boolean;
	url?: string;
	in_use?: {
		role?: string;
		name?: string;
		enabled?: boolean;
		uses?: string | null;
		listed?: boolean;
		broker_resource_id?: string | null;
		facts?: BrokerFacts | null;
	}[];
	linked?: {
		id?: string;
		broker_resource_id?: string;
		facts?: BrokerFacts | null;
		used_as?: string[];
	}[];
	broker_error?: string | null;
	gateway_error?: string | null;
}

/** `GET /broker/config`: kb's connection to the broker, its sources and defaults; no token. */
export interface BrokerConnection {
	configured?: boolean;
	url?: { value?: string; source?: Source; default?: string };
	/** Seconds, a float. */
	timeout_seconds?: { value?: number; source?: Source; default?: number };
	token?: {
		configured?: boolean;
		source?: Source;
		last4?: string | null;
		deployment_configured?: boolean;
		unreadable?: boolean;
	};
	editable?: boolean;
	bounds?: { timeout_seconds?: { min?: number; max?: number } };
}

/** `GET /broker/catalogue`: the broker's models and embeddings, each marked by the gateway. */
export interface BrokerCatalogue {
	items?: (BrokerFacts & { usage?: { state?: string; call?: string } })[];
	truncated?: boolean;
	broker_error?: string | null;
	gateway_error?: string | null;
}

/** `GET /broker/search`. */
export interface BrokerSearch {
	hits?: BrokerFacts[];
	broker_error?: string | null;
}

/** A setting of a step, as the registry gives it: pydantic's JSON schema of it (an optional
 * one's type and limits in `anyOf`), with kb's `x-widget` and `x-target` (the value it sets, as
 * `group.name`). */
export interface AgentSetting {
	title?: string;
	type?: string;
	anyOf?: AgentSetting[];
	minimum?: number;
	maximum?: number;
	enum?: unknown[];
	'x-widget'?: string;
	'x-target'?: string;
}

/** A kind of step (`pipeline/agents/registry.py` `NodeType`, as `registry_payload` gives it). */
export interface AgentNodeType {
	type: string;
	label: string;
	description: string;
	category: string;
	/** May be switched off. */
	toggleable: boolean;
	/** Where it runs: `pipeline` or `kb-api`. */
	where: string;
	config_schema: { properties?: Record<string, AgentSetting> };
}

/** `GET /agents/registry`: the steps, the prompts they set (`value`: AI Management's text now,
 * which a step that sets none inherits) and the gateway's models. */
export interface AgentRegistry {
	template: string;
	node_types: AgentNodeType[];
	prompts?: Record<string, { label: string; description: string; default: string; value: string }>;
	models?: { id: string; kind: string }[];
}

/** A step of the draft (`pipeline/agents/graph.py`). */
export interface AgentNode {
	id: string;
	type: string;
	enabled: boolean;
	config?: Record<string, unknown>;
}

/** The reading agent's definition: its steps and what it is shown by. */
export interface AgentGraph {
	schema_version: number;
	template: string;
	meta?: { name?: string; description?: string };
	nodes: AgentNode[];
}

/** What is wrong with a definition (`pipeline/agents/validate.py` `GraphIssue`). */
export interface AgentIssue {
	code: string;
	message: string;
	node_id: string | null;
	field: string | null;
	/** error or warning. */
	severity: string;
}

/** A version of the reading agent (`pipeline/agents/store.py`). */
export interface AgentVersion {
	id: number;
	number: number;
	kind: string;
	revision: number;
	note: string | null;
	created_at: string;
	created_by: string | null;
	retired: boolean;
}

/** `GET /agents/reader/versions`: every version, newest first. */
export interface AgentVersions {
	versions: AgentVersion[];
}

/** One line of the deployment log (`store.deployments`): what was done, to which version. */
export interface AgentDeployment {
	id: number;
	action: string;
	variant: string;
	version_id: number | null;
	number: number | null;
	at: string;
	by: string | null;
	note: string | null;
}

/** `GET /agents/reader/deployments`: the log, newest first. */
export interface AgentDeployments {
	deployments: AgentDeployment[];
}

/** `GET /agents/reader`: the draft, its revision and issues, the published and dev versions. */
export interface AgentReader {
	id: string;
	template: string;
	draft: AgentGraph;
	revision: number;
	published: AgentVersion | null;
	dev: AgentVersion | null;
	updated_at: string | null;
	updated_by: string | null;
	issues?: AgentIssue[];
}

/** One way the draft differs from the published version (`_differences`): its name or
 * description (`meta`), a prompt by name alone (`text`), another value, or a step on or off. */
export interface AgentDifference {
	meta?: string;
	step?: string;
	on?: boolean;
	target?: string;
	text?: boolean;
	value?: unknown;
	prod?: unknown;
}

/** `GET /agents/reader/effective?source=…`: every setting as a reading by that source runs with
 * it (`base`: what a blank setting inherits), and how that differs from the published version. */
export interface AgentEffective {
	source: string;
	version: number | null;
	values?: Record<string, unknown>;
	diff_vs_prod?: AgentDifference[];
}

/** `POST /agents/reader/assist` (`pipeline/agents/assistant.py` `suggest`): the texts the assistant
 * suggests for a step (a prompt's text, or a type map's texts by key), what it says of them, those
 * not valid, its model and its run in the log. */
export interface AgentSuggestion {
	fields: Record<string, string | Record<string, string>>;
	notes: string;
	issues: { field: string; message: string }[];
	model: string;
	run_id: string;
}

/** `PUT /agents/reader/draft` and the draft's other changes: the new revision, and the issues of
 * what was saved. */
export interface AgentSaved {
	revision: number;
	issues?: AgentIssue[];
}

/** `GET /qdrant/collections` (pipeline/api_routes/qdrant.py): kb's collections by name, the
 * project that owns each (null: none), and whether snapshots can be taken (a Qdrant server). */
export interface QdrantCollections {
	mode: string;
	snapshots: boolean;
	prefix: string;
	collections: { name: string; points: number; indexed_vectors: number; project: string | null }[];
}

/** `GET /qdrant/collections/{collection}`: one collection's figures and aliases. */
export interface QdrantCollection {
	name: string;
	/** green, yellow, grey or red. */
	status: string;
	points: number;
	indexed_vectors: number;
	vector_size: number;
	distance: string;
	aliases: string[];
	project: string | null;
	active: boolean;
}

/** One point of `GET …/points` (`_point`): the payload's parts the list shows, as stored (any
 * JSON: a payload is what whoever wrote the point put there). */
export interface QdrantPoint {
	id: string;
	chunk_id: unknown;
	source_id: unknown;
	title: unknown;
	heading_path: unknown;
	heading_level: unknown;
	sequence: unknown;
	valid_until: unknown;
	extraction_method: unknown;
	confidence: unknown;
}

/** `GET …/points`: a page of points; `next_offset` continues (blank: no more). */
export interface QdrantPoints {
	points: QdrantPoint[];
	next_offset: string;
}

/** `GET …/points/{point_id}`: one point's whole payload. */
export interface QdrantPointDetail {
	id: string;
	payload: Record<string, unknown>;
}
