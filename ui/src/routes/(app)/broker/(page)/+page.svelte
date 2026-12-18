<!-- The Broker page (broker/index.html): the connection, what the broker says of the models kb
     uses, its catalogue and a search. -->
<script lang="ts">
	import Catalogue from '#lib/components/broker/Catalogue.svelte';
	import Connection from '#lib/components/broker/Connection.svelte';
	import Overview from '#lib/components/broker/Overview.svelte';
	import Search from '#lib/components/broker/Search.svelte';
	import type { Said } from '#lib/broker/broker.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const said = $derived((form ?? null) as Said | null);
</script>

<svelte:head>
	<title>Broker · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Broker</h1>
		<p class="page-subtitle">
			pacod-broker, the platform's catalogue: the reputation and price of the models kb uses, and
			which models and embeddings the AI gateway does not offer yet. kb only reads it; it offers
			nothing.
		</p>
	</div>
</header>

<div class="stack-lg">
	<Connection config={data.config} {said} />
	<Overview overview={data.overview} />
	<Catalogue catalogue={data.catalogue} />
	<Search search={data.search} />
</div>
