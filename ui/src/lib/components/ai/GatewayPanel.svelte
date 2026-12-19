<!-- The AI gateway (pipeline/_gateway_status_panel.html): its status, its tests, and its
     connection (the deployment's, or another set here). The key is write-only: no value of it is
     ever drawn. Each form is an action of the page; a change done loads the page again, so the
     Models below show the new gateway's list (htmx's `gateway-changed`). -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { keeping } from '#lib/forms.ts';
	import { connOf, gatewayOf, pingOf, type Said } from '#lib/pipeline/ai.ts';
	import SourceBadge from './SourceBadge.svelte';
	import { stays } from '#lib/stays.ts';

	interface Props {
		status: unknown;
		conn: unknown;
		said: Said | null;
	}

	let { status, conn, said }: Props = $props();

	const gateway = $derived(gatewayOf(status, conn));
	const connection = $derived(connOf(conn));
	const ping = $derived(said?.which === 'ping' ? pingOf(said.ping) : null);
	const saved = $derived(said?.which === 'gateway' && said.saved === true);
	const error = $derived(said?.which === 'gateway' ? (said.message ?? null) : null);
	let testing = $state<string | null>(null);

	const test: SubmitFunction = ({ formData }) => {
		testing = String(formData.get('mode'));
		return async ({ update }) => {
			await update();
			testing = null;
		};
	};

	const reset: SubmitFunction = ({ cancel }) => {
		if (
			!confirm("Return the gateway's address, key, agent id and idle timeout to the deployment's?")
		)
			cancel();
	};
</script>

<section id="gateway-status-panel" class="section-card">
	<div class="sc-header"><h2>AI gateway</h2></div>
	<div class="config-row">
		<div>
			<div class="config-label">pacod-gw</div>
			<div class="config-hint">
				Every LLM call goes through the gateway: it holds the provider keys, routes and fails over,
				and prices each call. The deployment's is <code>PACOD_GW_URL</code> with
				<code>PACOD_GW_API_KEY</code>; another gateway that speaks pacod-gw's API can be set below.
			</div>
		</div>
		{#if gateway.configured}
			<span class="badge good">set up</span>
		{:else}
			<span class="badge neutral">not set up</span>
		{/if}
	</div>
	<div class="config-row">
		<div class="config-label">Address</div>
		<div class="row">
			<code>{gateway.address}</code>
			{#if gateway.addressBadge}<SourceBadge source={gateway.addressSource} />{/if}
		</div>
	</div>
	<div class="config-row">
		<div class="config-label">Models in use</div>
		<div class="num small">
			{#each gateway.inUse as use, i (use.label)}
				{use.label} <code>{use.name}</code>{#if use.uses !== null}{' → '}<code>
						{use.uses}
					</code>{/if}{#if i < gateway.inUse.length - 1}<br />{/if}
			{/each}
		</div>
	</div>
	{#if gateway.missing !== null}
		<div class="notice warn" role="status">
			<Icon name="triangle-alert" />
			<div class="notice-text">
				This gateway does not offer {#each gateway.missing as name, i (i)}<code>
						{name}
					</code>{#if i < gateway.missing.length - 1}{', '}{/if}{/each} to kb's key: choose others under
				Models, or the calls to them fail.
			</div>
		</div>
	{/if}
	<div class="config-row">
		<div class="stack-sm grow">
			<div class="row end">
				<form method="post" action="?/ping" use:enhance={stays(test)}>
					<input type="hidden" name="mode" value="models" />
					<button
						class="btn btn-sm"
						type="submit"
						disabled={!gateway.configured || testing !== null}
						aria-busy={testing === 'models'}
					>
						Test connection
					</button>
				</form>
				<form method="post" action="?/ping" use:enhance={stays(test)}>
					<input type="hidden" name="mode" value="completion" />
					<button
						class="btn btn-sm"
						type="submit"
						disabled={!gateway.configured || testing !== null}
						aria-busy={testing === 'completion'}
						title="One tiny call through the conversion model (recorded as usage)"
					>
						Test model
					</button>
				</form>
			</div>
			{#if ping !== null}
				{#if ping.ok}
					<div class="notice good" role="status">
						<Icon name="circle-check" />
						<div class="notice-text">
							<div>
								{#if ping.mode === 'models'}
									Connected in {ping.latency} ms — {ping.models} model(s), {ping.templates} template(s):
									{#each ping.names as name, i (i)}<code>
											{name}
										</code>{#if i < ping.names.length - 1}{', '}{/if}{/each}
								{:else}
									<code>{ping.model}</code> answered in {ping.latency} ms
									{#if ping.cost !== null}· {ping.cost} {ping.currency}{:else}· not priced{/if}
									{#if ping.request !== null}· request <code>{ping.request}</code>{/if}
								{/if}
							</div>
						</div>
					</div>
				{:else}
					<div class="notice bad" role="alert">
						<Icon name="circle-alert" />
						<div class="notice-text">{ping.error}</div>
					</div>
				{/if}
			{/if}
		</div>
	</div>

	{#if error && !connection}
		<div class="notice bad" role="alert">
			<Icon name="circle-alert" />
			<div class="notice-text">{error}</div>
		</div>
	{/if}
	{#if connection}
		<details
			id="gateway-connection"
			class="sc-body history"
			open={saved || !!error || connection.key.unreadable}
		>
			<summary class="config-label">
				Change the gateway{#if connection.overridden}{' '}<span class="badge info">
						set here
					</span>{/if}
			</summary>
			<div class="stack">
				{#if saved}
					<div class="notice good" role="status">
						<Icon name="circle-check" />
						<div class="notice-text">
							Saved. The next call goes through the gateway shown above.
						</div>
					</div>
				{/if}
				{#if error}
					<div class="notice bad" role="alert">
						<Icon name="circle-alert" />
						<div class="notice-text">{error}</div>
					</div>
				{/if}
				{#if connection.key.unreadable}
					<div class="notice warn" role="status">
						<Icon name="triangle-alert" />
						<div class="notice-text">
							The key saved here can no longer be read (was <code>PIPELINE_API_SECRET</code>
							changed?). It is sent nowhere: enter it again.
						</div>
					</div>
				{/if}

				<!-- Made again for each connection read, so a save leaves it showing what is in
				     force (no key, Keep chosen). `keeping`: Kit's reset would empty the boxes, and
				     the reload set again only the values that changed, so the next save would send
				     a blank address. -->
				{#key conn}
					<form method="post" action="?/gateway" class="stack" use:enhance={stays(keeping)}>
						<input type="hidden" name="url_current" value={connection.url.value} />
						<input type="hidden" name="agent_id_current" value={connection.agent.value} />
						<input type="hidden" name="idle_timeout_current" value={connection.idle.value} />
						<div class="grid-2">
							<div class="field">
								<label for="gateway_url">
									Address <SourceBadge source={connection.url.source} />
								</label>
								<input
									id="gateway_url"
									name="url"
									class="sm mono"
									value={connection.url.value}
									placeholder="http://pacod-gw:8080"
									maxlength="500"
								/>
								<p class="hint break">
									Deployment <code>{connection.url.deployment}</code> (<code>PACOD_GW_URL</code>).
									Blank turns AI off.
								</p>
								<label class="check">
									<input
										type="checkbox"
										name="url_deployment"
										value="1"
										disabled={!connection.url.ownSet}
									/> <span>Use the deployment's</span>
								</label>
							</div>
							<div class="field">
								<label for="gateway_agent_id">
									Agent id <SourceBadge source={connection.agent.source} />
								</label>
								<input
									id="gateway_agent_id"
									name="agent_id"
									class="sm mono"
									value={connection.agent.value}
									placeholder="none"
									maxlength="200"
								/>
								<p class="hint">
									The agent the key is bound to, or blank. Deployment <code>
										{connection.agent.deployment}
									</code>
									(<code>PACOD_GW_AGENT_ID</code>).
								</p>
								<label class="check">
									<input
										type="checkbox"
										name="agent_id_deployment"
										value="1"
										disabled={!connection.agent.ownSet}
									/> <span>Use the deployment's</span>
								</label>
							</div>
							<div class="field">
								<label for="gateway_idle">
									Idle timeout, seconds <SourceBadge source={connection.idle.source} />
								</label>
								<input
									id="gateway_idle"
									name="idle_timeout_seconds"
									class="sm"
									inputmode="decimal"
									value={connection.idle.value}
								/>
								<p class="hint">
									The longest silence between bytes of an answer, {connection.idle.min} to {connection
										.idle.max} s. Deployment {connection.idle.deployment} s (<code>
										PACOD_GW_IDLE_TIMEOUT_SECS
									</code>).
								</p>
								<label class="check">
									<input
										type="checkbox"
										name="idle_timeout_deployment"
										value="1"
										disabled={!connection.idle.ownSet}
									/> <span>Use the deployment's</span>
								</label>
							</div>
						</div>

						<fieldset class="stack-sm">
							<legend>Key <SourceBadge source={connection.key.source} /></legend>
							<p class="hint">
								{#if connection.key.configured}
									A key is in use{#if connection.key.last4 !== null}{' '}(ending
										<code>{connection.key.last4}</code>){/if}, {connection.key.whose}.
								{:else if !connection.key.unreadable}
									No key for this address.
								{/if}
								The gateway's <code>pgw_…</code> key for kb. A key and an agent id go only to the address
								they were given for: another address needs its own key, and has no agent id until one
								is given.
							</p>
							<div class="row loose">
								<label class="check">
									<input type="radio" name="key_action" value="keep" checked /> <span>Keep</span>
								</label>
								<label class="check">
									<input
										type="radio"
										name="key_action"
										value="set"
										disabled={!connection.editable}
									/>
									<span>New key</span>
								</label>
								<label class="check">
									<input
										type="radio"
										name="key_action"
										value="deployment"
										disabled={!connection.key.ownSet}
									/> <span>The deployment's</span>
								</label>
							</div>
							<input
								type="password"
								name="api_key"
								class="sm mono"
								autocomplete="off"
								spellcheck="false"
								placeholder="pgw_…"
								aria-label="New key"
								disabled={!connection.editable}
							/>
							{#if !connection.editable}
								<p class="hint">
									A key cannot be stored here: the pipeline has no <code>PIPELINE_API_SECRET</code>.
								</p>
							{/if}
						</fieldset>

						<div class="row end">
							<button class="btn btn-sm btn-primary" type="submit">Save</button>
						</div>
					</form>
				{/key}

				<div class="row end">
					<form method="post" action="?/reset" use:enhance={stays(reset)}>
						<button class="btn btn-sm btn-quiet" type="submit">Reset to the deployment's</button>
					</form>
				</div>
			</div>
		</details>
	{/if}
</section>
