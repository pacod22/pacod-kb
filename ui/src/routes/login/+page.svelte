<!-- Signed out, a session that ended, a sign-in that failed: what happened, and the way back in. -->
<script lang="ts">
	import { AuthCard } from '@pacod/ui';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in · pacod-kb</title>
</svelte:head>

<AuthCard title="Sign in" subtitle={data.message} brand="kb" wordmark="pacod-kb · Knowledge Base">
	<!-- @pacod/id-sveltekit's route, not a page: the browser goes there itself. -->
	<a class="btn btn-wide btn-primary" href={data.signIn} data-sveltekit-reload>Sign in</a>
</AuthCard>
