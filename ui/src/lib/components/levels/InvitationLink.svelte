<!-- An invitation's link, when one was asked for instead of pacod-id's mail: shown this once. -->
<script lang="ts">
	import Icon from '../Icon.svelte';

	let { link }: { link: string } = $props();
</script>

<div class="notice info" role="status">
	<Icon name="info" />
	<div class="notice-text">
		<span>Send this invitation link yourself (it is shown only now):</span>
		<code class="break">{link}</code>
	</div>
</div>
