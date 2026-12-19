<!-- The Test tab (_test.html): a test reading reads a document as the dev version would, and saves
     nothing. The admin chooses a space they may save in and one of its documents; Run, asked first,
     has kb-api read it, and the result shows here (`TestResult`). With scripts the tab asks for
     itself as JSON (`test`): when it is first shown without the page having read it, and as a space
     or a document is chosen; the choice is kept in the address. Run's answer is applied in the tab
     alone: the editor, and changes not saved in it, stay as they are. Without scripts the choice is
     a GET form to the editor (Choose), and Run posts to the editor's page with the tab's query. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import * as jinja from '#lib/jinja.ts';
	import * as testing from '#lib/agents/testing.ts';
	import type { TestView } from '#lib/agents/testing.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { mayHaveActed, whatCame } from '#lib/forms.ts';
	import type { TestAnswer } from '#lib/server/agent-test.ts';
	import TestResult from './TestResult.svelte';

	let {
		test = $bindable(),
		said = $bindable(),
		dev,
		shown,
		here,
		onchoose
	}: {
		/** What the tab shows; null until it is read. */
		test: TestView | null;
		/** What Run answered, said at the tab's top until another choice. */
		said: { tone: 'good' | 'bad'; message: string } | null;
		/** The dev version, which a test reading runs. */
		dev: unknown;
		shown: boolean;
		here: string;
		/** A space or a document was chosen: the address keeps it. */
		onchoose: () => void;
	} = $props();

	let failed = $state(false);
	let sending = $state(false);
	let asking: AbortController | null = null;

	/** The tab for a choice, as JSON; the last asked wins, and one that fails leaves what is shown. */
	async function ask(query: URLSearchParams): Promise<boolean> {
		asking?.abort();
		const mine = (asking = new AbortController());
		try {
			const answer = await fetch(`${here}/test?${query}`, {
				headers: { accept: 'application/json' },
				redirect: 'manual',
				signal: mine.signal
			});
			if (!answer.ok) return false;
			const view = (await answer.json()) as TestView;
			if (mine !== asking) return false;
			test = view;
			return true;
		} catch {
			return false;
		}
	}

	// First shown without the page having read it: the space and document in the address.
	$effect(() => {
		if (!shown || test !== null) return;
		const asked = new URL(location.href).searchParams;
		const query = new URLSearchParams();
		for (const name of ['space', 'document']) query.set(name, asked.getAll(name).at(-1) ?? '');
		void ask(query).then((done) => (failed = !done));
	});

	async function choose(event: Event) {
		const form = event.currentTarget as HTMLFormElement;
		const query = new URLSearchParams();
		for (const [name, value] of new FormData(form))
			if (name !== 'tab' && typeof value === 'string') query.set(name, value);
		if (await ask(query)) {
			said = null;
			onchoose();
		}
	}

	/** Run: asked first, naming the dev version as it is when sent (`enhance` keeps the first
	 * function it is given); sent once at a time, since each is billed. An answer that never came
	 * (the connection dropped, the server failed) is said here and the tab read again, to show
	 * whether the reading began; one refused before any call (#lib/forms.ts `mayHaveActed`) says
	 * none was started. Kit's default would draw the error page in place of the editor, its changes
	 * not saved lost. Only a redirect (signed out) leaves the page. */
	const running: SubmitFunction = ({ cancel }) => {
		if (sending || !confirm(testing.runQuestion(dev))) {
			cancel();
			return;
		}
		sending = true;
		return async ({ result, update }) => {
			sending = false;
			if (result.type === 'success' || result.type === 'failure') {
				const answer = result.data as TestAnswer;
				said = { tone: answer.tone, message: answer.message };
				if (answer.test) test = answer.test;
				return;
			}
			if (result.type === 'error') {
				const begun = mayHaveActed(result.status);
				said = {
					tone: 'bad',
					message: `${whatCame(result.status, result.error)} ${begun ? testing.READ_AGAIN : testing.NOT_STARTED}`
				};
				if (begun && test)
					void ask(new URLSearchParams({ space: test.space, document: test.document }));
				return;
			}
			await update();
		};
	};

	const mark = $derived(testing.devMark(dev));
	const none = $derived(test && testing.noneTestable(test));
</script>

<div class="agent-pane" data-agent-pane="test" hidden={!shown}>
	{#if test === null}
		<p class="agent-faint">
			{failed ? 'The test reading cannot be shown: reload the page.' : 'Loading…'}
		</p>
	{:else}
		<div id="agent-test" class="agent-test">
			<h2 class="agent-pane-title">
				<Icon name="flask-conical" size={14} />Test reading{#if mark}{' '}<span
						class="agent-state warn"
					>
						{mark}
					</span>{/if}
			</h2>
			{#if said}<p class="agent-issue {said.tone}">{said.message}</p>{/if}
			<p class="agent-faint">
				It reads a document as the dev version would and saves nothing: it says what would have
				become of each entry. It runs as you, in a space you may save in, and calls the AI model,
				which is billed.
			</p>
			{#if !jinja.truthy(dev)}
				<p class="agent-issue warn">
					<Icon name="triangle-alert" size={12} /><span>
						There is no dev version to test yet: deploy the draft to dev first.
					</span>
				</p>
			{/if}
			{#if test.error}
				<p class="agent-issue bad">
					<Icon name="circle-alert" size={12} /><span>{test.error}</span>
				</p>
			{/if}
			<form
				class="agent-test-pick"
				action={here}
				method="get"
				onchange={choose}
				onsubmit={(event) => {
					event.preventDefault();
					void choose(event);
				}}
			>
				<input type="hidden" name="tab" value="test" />
				<div class="field">
					<label for="test-space">Space</label>
					<select id="test-space" class="sm" name="space">
						<option value="">Choose a space</option>
						{#each test.spaces as x, i (i)}
							<option value={jinja.shown(x.id)} selected={x.id === test.space}>
								{jinja.shown(x.name)}
							</option>
						{/each}
					</select>
				</div>
				{#if test.space}
					<div class="field">
						<label for="test-document">Document</label>
						<select id="test-document" class="sm" name="document">
							<option value="">Choose a document</option>
							{#each test.documents as d, i (i)}
								<option value={jinja.shown(d.id)} selected={d.id === test.document}>
									{testing.documentLabel(d)}
								</option>
							{/each}
						</select>
					</div>
				{/if}
				<noscript><button class="btn btn-sm" type="submit">Choose</button></noscript>
			</form>
			{#if none}
				<p class="agent-faint">
					No document there can be tested: none was read yet{#if none.private}, or each was added in
						Basic mode, which sends a private file to no AI provider{/if}.
				</p>
			{/if}
			{#if test.document}
				<form
					method="POST"
					action={testing.runAction(test.space, test.document)}
					use:enhance={running}
				>
					<input type="hidden" name="space" value={test.space} />
					<input type="hidden" name="document" value={test.document} />
					<button
						class="btn btn-sm btn-primary"
						type="submit"
						disabled={!jinja.truthy(dev) || sending}
					>
						<Icon name="flask-conical" size={13} />Run a test reading
					</button>
				</form>
				<TestResult bind:test {here} />
			{/if}
		</div>
	{/if}
</div>
