<!-- The header's count of what is wrong (_parts.html's issue_count): the errors, else the
     warnings, else nothing. -->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { errors, warnings }: { errors: number; warnings: number } = $props();
</script>

<span
	id="agent-issue-count"
	class="agent-count"
	class:bad={errors}
	class:warn={!errors && warnings}
	data-errors={errors}
>
	{#if errors}<Icon name="circle-alert" size={13} />{errors} error{errors !== 1
			? 's'
			: ''}{:else if warnings}<Icon name="triangle-alert" size={13} />{warnings} warning{warnings !==
		1
			? 's'
			: ''}{/if}
</span>
