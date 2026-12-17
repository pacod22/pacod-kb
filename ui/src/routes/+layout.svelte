<!-- From pacod-aggregator's console (ui/src/routes/+layout.svelte): the fonts, the design tokens
     and kb's styles, for every page (the signed-in shell, sign-in, no access, errors). -->
<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource-variable/manrope';
	import '@fontsource-variable/jetbrains-mono';
	import '@pacod/ui/tokens.css';
	import '@pacod/ui/console.css';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}
