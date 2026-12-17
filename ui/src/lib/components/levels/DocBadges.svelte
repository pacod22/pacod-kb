<!-- A document's state, and that of its reading for entries (Advanced mode). -->
<script lang="ts">
	import type { DocumentStatus, ExtractionBrief } from '#lib/api/levels.ts';
	import { READING, STATUS, reading } from '#lib/levels/found.ts';

	let { status, read }: { status: DocumentStatus; read: ExtractionBrief | null } = $props();
	const [tone, word] = $derived(STATUS[status]);
</script>

<span class="badge {tone}">{word}</span>
{#if read}
	{@const [readTone, readWord] = READING[read.status]}
	<span
		class="badge {readTone}"
		title={reading(read.status) ? `Advanced mode: round ${read.round}` : 'Advanced mode'}
	>
		{readWord}
	</span>
{/if}
