<!-- Signed in, but kb has nothing for them: no role at the platform, and no organisation or
     workspace open to them (the Python UI's no_access.html). -->
<script lang="ts">
	import { AuthCard } from '@pacod/ui';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>No access · pacod-kb</title>
</svelte:head>

<AuthCard title="No access" brand="kb" wordmark="pacod-kb · Knowledge Base">
	<div class="stack">
		<div class="notice warn" role="alert">
			<div class="notice-text">
				<p>
					{#if data.who}You are signed in as <strong>{data.who}</strong>, but this account{:else}This
						account{/if} has no role in the knowledge base.
				</p>
			</div>
		</div>
		<p class="small muted">
			Ask a knowledge-base administrator to give you a role, then sign in again.
		</p>
		<form method="POST" action={at('/auth/logout')}>
			<button class="btn btn-wide" type="submit">Sign out</button>
		</form>
	</div>
</AuthCard>
