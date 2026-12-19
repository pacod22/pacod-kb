<!-- The models kb uses (pipeline/_llm_config_panel.html): a gateway name for each role, the
     conversion's tokens and temperature, and the reading's tokens. What the reading agent's
     published version sets is shown, not changed. A refused save shows what was sent over what is
     in force, as Python's panel did. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Messages from '#lib/components/Messages.svelte';
	import { keeping } from '#lib/forms.ts';
	import { at } from '#lib/paths.ts';
	import { modelsOf, type ModelSelect, type Said } from '#lib/pipeline/ai.ts';
	import { stays } from '#lib/stays.ts';

	let { llm, said }: { llm: unknown; said: Said | null } = $props();

	const mine = $derived(said?.which === 'models' ? said : null);
	const view = $derived(modelsOf(llm, mine?.typed));
</script>

{#snippet select(s: ModelSelect)}
	<select id={s.field} class="sm mono" name={s.field} disabled={s.disabled}>
		{#if s.blank}<option value="" selected={s.blank.selected}>{s.blank.label}</option>{/if}
		<optgroup label="Templates">
			{#each s.templates as o, i (i)}<option value={o.value} selected={o.selected}>
					{o.label}
				</option>{/each}
		</optgroup>
		<optgroup label="Gateway models">
			{#each s.models as o, i (i)}<option value={o.value} selected={o.selected}>
					{o.label}
				</option>{/each}
		</optgroup>
		{#if s.broker.length}
			<optgroup label="Broker — not in the gateway (cannot be chosen)">
				{#each s.broker as name, i (i)}<option disabled>{name}</option>{/each}
			</optgroup>
		{/if}
		{#if s.current}<option value={s.current.value} selected>{s.current.label}</option>{/if}
	</select>
{/snippet}

{#snippet byAgent()}
	<p class="hint">
		Set by the reading agent's published version: change it in the <a href={at('/agents/reader')}>
			Agent editor
		</a>.
	</p>
{/snippet}

<section id="llm-config-panel" class="section-card">
	<div class="sc-header"><h2>Models</h2></div>
	<div class="sc-body">
		<p class="config-hint">
			Gateway names — a model <code>provider/model</code>, or a template <code>@name</code> (listed
			after the models; the gateway applies its settings and failover). Overrides apply on the next
			call, without a restart. Reputation and price on the <a href={at('/broker')}>Broker</a> page.
		</p>
		<Messages done={mine?.saved ? 'Saved.' : null} error={mine?.message ?? null} />
		{#if view.brokerError !== null}<p class="hint">
				Broker models unavailable: {view.brokerError}
			</p>{/if}
		<!-- Every box here is drawn from the state, and one Save sends them all: `keeping` holds
		     what was typed while the page is read again, and the reload sets what changed (Kit's
		     reset would empty the boxes and untick Send temperature, and the reload set again only
		     what changed). Not made again for each load: a gateway test reads the page again, and
		     Models changes not saved yet stay, as in Python (not at a loaded page's first reading:
		     hydration leaves Svelte's record of what it wrote empty, so it writes every box again). A refused save keeps what was typed. -->
		<form method="post" action="?/models" class="stack" use:enhance={stays(keeping)}>
			<div class="grid-2">
				<div class="field">
					<label for="converter_model">Document conversion</label>
					{@render select(view.conversion)}
					<p class="hint break">
						Default <code>{view.defaults.converter}</code> (<code>LLM_CONVERTER_MODEL</code>)
					</p>
				</div>
				<div class="field">
					<label for="security_model">Content-security second opinion</label>
					{@render select(view.security)}
					<p class="hint break">
						Default <code>{view.defaults.security}</code>; used when
						<code>CONTENT_SECURITY_LLM_ENABLED=true</code>
					</p>
				</div>
			</div>
			<div class="grid-2">
				<div class="field">
					<label for="extract_model">Advanced reading (finding entries in documents)</label>
					{@render select(view.extract)}
					<p class="hint break">
						Default <code>{view.defaults.extract}</code> (<code>LLM_EXTRACT_MODEL</code>); used for
						files added in Advanced mode
					</p>
					{#if view.managed.extract}{@render byAgent()}{/if}
				</div>
				<div class="field">
					<label for="extract_max_tokens">Advanced reading max output tokens</label>
					<input
						id="extract_max_tokens"
						class="sm"
						name="extract_max_tokens"
						inputmode="numeric"
						value={view.extractTokens}
						disabled={view.managed.extractTokens}
					/>
					{#if view.managed.extractTokens}{@render byAgent()}{/if}
				</div>
			</div>
			<div class="grid-2">
				<div class="field">
					<label for="assist_model">Agent editor's assistant</label>
					{@render select(view.assist)}
					<p class="hint break">
						Writes a step's texts in the <a href={at('/agents/reader')}>Agent editor</a> when asked.
						Default: {#if view.defaults.assist !== null}<code>{view.defaults.assist}</code>
							(<code> LLM_ASSIST_MODEL </code>){:else}the reading's model{/if}
					</p>
				</div>
			</div>
			<div class="grid-2">
				<div class="field">
					<label for="converter_max_tokens">Conversion max output tokens</label>
					<input
						id="converter_max_tokens"
						class="sm"
						name="converter_max_tokens"
						inputmode="numeric"
						value={view.converterTokens}
					/>
				</div>
				<div class="field">
					<label for="converter_temperature">Conversion temperature</label>
					<input
						id="converter_temperature"
						class="sm"
						name="converter_temperature"
						inputmode="decimal"
						value={view.temperature}
					/>
					<label class="check">
						<input
							type="checkbox"
							id="converter_temperature_enabled"
							name="converter_temperature_enabled"
							checked={view.temperatureOn}
						/>
						<span>
							Send temperature
							<span class="hint">
								Off by default: conversion uses the model's own sampling, and the gateway drops a
								temperature a model does not accept.
							</span>
						</span>
					</label>
				</div>
			</div>
			<div class="row end">
				<button class="btn btn-sm btn-primary" type="submit">Save</button>
			</div>
		</form>
	</div>
</section>
