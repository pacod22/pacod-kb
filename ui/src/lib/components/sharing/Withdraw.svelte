<!-- Taking a proposal back (sharing/_macros.html withdraw). `to`: the entry or document whose page
it is done on, to go back to; blank: Review. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { at } from '#lib/paths.ts';
	import { stays } from '#lib/stays.ts';

	let { proposal, to = '' }: { proposal: string; to?: string } = $props();
</script>

<form method="post" action={at(`/spaces/proposals/${proposal}?/withdraw`)} use:enhance={stays()}>
	<input type="hidden" name="to" value={to} />
	<button class="btn btn-xs btn-quiet" type="submit">Withdraw</button>
</form>
