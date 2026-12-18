<!-- Where a gateway setting comes from (broker/_macros.html source_badge): set here, the
     deployment's, or none. -->
<script lang="ts">
	import { sourceBadge } from '#lib/pipeline/ai.ts';

	let { source }: { source: unknown } = $props();
	const badge = $derived(sourceBadge(source));
</script>

<span class="badge {badge.tone}">{badge.text}</span>
