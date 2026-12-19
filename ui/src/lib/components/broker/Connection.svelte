<!-- kb's connection to pacod-broker (broker/_connection.html): the address, the timeout and the
     token, each the deployment's or set here, a test, and a reset. The token is write-only: no
     value of it is ever drawn. Each form is an action of the page; a change done loads the page
     again, so the overview and the catalogue follow the broker now in force (htmx's
     `broker-changed`). -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { page } from '$app/state';
	import SourceBadge from '#lib/components/ai/SourceBadge.svelte';
	import { connectionOf, probeOf, type Said } from '#lib/broker/broker.ts';
	import { actionHere, keeping } from '#lib/forms.ts';
	import Notice from './Notice.svelte';
	import { stays } from '#lib/stays.ts';

	let { config, said }: { config: unknown; said: Said | null } = $props();

	const cfg = $derived(connectionOf(config));
	const saved = $derived(said?.which === 'config' && said.saved === true);
	const error = $derived(said?.which === 'config' ? (said.message ?? null) : null);
	const probe = $derived(said?.which === 'test' ? probeOf(said.probe) : null);
	let testing = $state(false);

	// A test changes nothing: only its outcome is drawn, the page is not read again.
	const test: SubmitFunction = () => {
		testing = true;
		return async ({ update }) => {
			await update({ refreshAll: false });
			testing = false;
		};
	};

	const reset: SubmitFunction = ({ cancel }) => {
		if (!confirm("Return the address, the timeout and the token to the deployment's?")) cancel();
	};
</script>

<section id="broker-connection" class="section-card">
	<div class="sc-header">
		<h2>Connection</h2>
		{#if cfg.on === true}
			<span class="badge good">on</span>
		{:else if cfg.on === false}
			<span class="badge neutral">off</span>
		{/if}
	</div>
	<div class="sc-body stack">
		{#if saved}<Notice tone="good">Saved.</Notice>{/if}
		{#if error}<Notice tone="bad">{error}</Notice>{/if}
		{#if !cfg.shown}
			<Notice tone="bad">The pipeline did not answer: the connection cannot be shown.</Notice>
		{:else}
			{#if cfg.token.unreadable}
				<Notice tone="warn">
					The token saved on this page can no longer be read (was <code>PIPELINE_API_SECRET</code>
					changed?). It is sent nowhere: enter it again.
				</Notice>
			{/if}

			<!-- Made again for each connection read, so a save leaves it showing what is in force
			     (no token, Keep chosen). `keeping`: Kit's reset would empty the boxes, and the
			     reload set again only the values that changed. -->
			{#key config}
				<form
					method="post"
					action={actionHere(page.url, 'config')}
					class="stack"
					use:enhance={stays(keeping)}
				>
					<input type="hidden" name="url_current" value={cfg.url.value} />
					<input type="hidden" name="timeout_current" value={cfg.timeout.value} />
					<div class="grid-2">
						<div class="field">
							<label for="broker_url">Address <SourceBadge source={cfg.url.source} /></label>
							<input
								id="broker_url"
								name="url"
								class="sm mono"
								value={cfg.url.value}
								placeholder="http://pacod-broker:8060"
								maxlength="500"
							/>
							<p class="hint break">
								Deployment <code>{cfg.url.deployment}</code> (<code>BROKER_URL</code>). Blank turns
								the broker off.
							</p>
							<label class="check">
								<input type="checkbox" name="url_deployment" value="1" disabled={!cfg.url.ownSet} />
								<span>Use the deployment's</span>
							</label>
						</div>
						<div class="field">
							<label for="broker_timeout">
								Timeout, seconds <SourceBadge source={cfg.timeout.source} />
							</label>
							<input
								id="broker_timeout"
								name="timeout_seconds"
								class="sm"
								inputmode="decimal"
								value={cfg.timeout.value}
							/>
							<p class="hint">
								{cfg.timeout.min} to {cfg.timeout.max} s per call. Deployment {cfg.timeout
									.deployment} s (<code>BROKER_TIMEOUT_SECONDS</code>).
							</p>
							<label class="check">
								<input
									type="checkbox"
									name="timeout_deployment"
									value="1"
									disabled={!cfg.timeout.ownSet}
								/> <span>Use the deployment's</span>
							</label>
						</div>
					</div>

					<fieldset class="stack-sm">
						<legend>Token <SourceBadge source={cfg.token.source} /></legend>
						<p class="hint">
							{#if cfg.token.configured}
								A token is in use{#if cfg.token.last4 !== null}{' '}(ending
									<code>{cfg.token.last4}</code>){/if}, {cfg.token.whose}.
							{:else if !cfg.token.unreadable}
								No token: open mode, kb names itself <code>pacod-kb</code>.
							{/if}
							A pacod-id service account's <code>pidt_…</code> with <code>broker.consumer</code>. A
							token goes only to the address it was given for: another address needs its own (or
							open mode).
						</p>
						<div class="row loose">
							<label class="check">
								<input type="radio" name="token_action" value="keep" checked /> <span>Keep</span>
							</label>
							<label class="check">
								<input type="radio" name="token_action" value="set" disabled={!cfg.editable} />
								<span>New token</span>
							</label>
							<label class="check">
								<input type="radio" name="token_action" value="open" />
								<span>No token (open mode)</span>
							</label>
							<label class="check">
								<input
									type="radio"
									name="token_action"
									value="deployment"
									disabled={!cfg.token.deploymentOpen}
								/> <span>The deployment's</span>
							</label>
						</div>
						<input
							type="password"
							name="token"
							class="sm mono"
							autocomplete="off"
							spellcheck="false"
							placeholder="pidt_…"
							aria-label="New token"
							disabled={!cfg.editable}
						/>
						{#if !cfg.editable}
							<p class="hint">
								A token cannot be stored here: the pipeline has no <code>PIPELINE_API_SECRET</code>.
							</p>
						{/if}
					</fieldset>

					<div class="row end">
						<button class="btn btn-sm btn-primary" type="submit">Save</button>
					</div>
				</form>
			{/key}

			<div class="row spread">
				<form method="post" action={actionHere(page.url, 'test')} use:enhance={stays(test)}>
					<button
						class="btn btn-sm"
						type="submit"
						disabled={!cfg.configured || testing}
						aria-busy={testing}
					>
						Test connection
					</button>
				</form>
				<form method="post" action={actionHere(page.url, 'reset')} use:enhance={stays(reset)}>
					<button class="btn btn-sm btn-quiet" type="submit">Reset to the deployment's</button>
				</form>
			</div>

			{#if probe !== null}
				{#if probe.accepted}
					<Notice tone="good">
						Connected: the broker answers, is ready and takes kb's credentials{#if probe.client !== null}{' '}(as
							<code>{probe.client}</code>){/if}.
					</Notice>
				{:else}
					<Notice tone="bad">
						<div>{probe.error}</div>
						<div class="xs">
							reachable {probe.reachable ? 'yes' : 'no'} · ready {probe.ready ? 'yes' : 'no'} · credentials
							{probe.refused ? 'refused' : 'not checked'}
						</div>
						{#if probe.hint !== null}<div class="xs">{probe.hint}</div>{/if}
					</Notice>
				{/if}
			{/if}
		{/if}
	</div>
</section>
