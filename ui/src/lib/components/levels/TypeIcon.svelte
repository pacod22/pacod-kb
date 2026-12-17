<!-- A type of entry's icon: a tag when it names one the UI does not have. -->
<script lang="ts">
	import { typeIcon } from '#lib/levels/icons.ts';
	import Icon from '../Icon.svelte';

	let { name, size = 16 }: { name: string; size?: number } = $props();
</script>

<Icon name={typeIcon(name)} {size} />
