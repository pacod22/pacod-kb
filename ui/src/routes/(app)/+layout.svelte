<!-- The shell of every signed-in page: the Python UI's base.html (sidebar, top bar, account menu,
     theme button), its markup and classes kept, so app.css styles it as before. Its inline script
     (the drawer on narrow screens, the account menu closing on a click elsewhere or Escape) is
     Svelte here. -->
<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import ProjectBar from '#lib/components/pipeline/ProjectBar.svelte';
	import { unanswered } from '#lib/stays.ts';
	import { atLeast, navFor } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const nav = $derived(navFor(data.person, data.qdrant, page.url.pathname));
	const display = $derived(data.person.name || data.person.email);
	const initial = $derived((display.trim()[0] ?? '?').toUpperCase());

	let drawerOpen = $state(false);
	let account: HTMLDetailsElement | undefined = $state();
	let openButton: HTMLButtonElement | undefined = $state();
	let closeButton: HTMLButtonElement | undefined = $state();

	function openDrawer() {
		drawerOpen = true;
		closeButton?.focus();
	}

	function closeDrawer() {
		if (!drawerOpen) return;
		drawerOpen = false;
		openButton?.focus();
	}

	// What a form that got no answer of its own said (#lib/stays.ts) is about this page.
	afterNavigate(() => {
		unanswered.set(null);
	});

	// A new page closes the drawer and the account menu.
	$effect(() => {
		void page.url.pathname;
		drawerOpen = false;
		if (account) account.open = false;
	});

	function isDark(): boolean {
		const chosen = document.documentElement.dataset.theme;
		if (chosen === 'dark' || chosen === 'light') return chosen === 'dark';
		return matchMedia('(prefers-color-scheme: dark)').matches;
	}

	/** An explicit choice, kept in localStorage['kb-theme'] (app.html applies it before paint). */
	function toggleTheme() {
		const theme = isDark() ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		try {
			localStorage.setItem('kb-theme', theme);
		} catch {
			// Storage can be blocked; the choice then lasts until the page is reloaded.
		}
	}

	function onDocumentClick(event: MouseEvent) {
		if (account?.open && !account.contains(event.target as Node)) account.open = false;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		if (account?.open) {
			account.open = false;
			account.querySelector('summary')?.focus();
		} else {
			closeDrawer();
		}
	}
</script>

<svelte:document onclick={onDocumentClick} onkeydown={onKeydown} />

<a class="skip" href="#main">Skip to the content</a>

<div class="shell">
	<div class="scrim" class:open={drawerOpen} role="presentation" onclick={closeDrawer}></div>

	<aside id="sidebar" class="sidebar" class:open={drawerOpen} aria-label="Navigation">
		<div class="brand">
			<a href={at('/')} class="brand-link" aria-label="pacod-kb, Knowledge Base: home">
				<span class="mark" aria-hidden="true">KB<span class="dot"></span></span>
				<span class="brand-text">
					<span class="brand-name">pacod-kb</span>
					<span class="brand-sub">Knowledge Base</span>
				</span>
			</a>
			<button
				type="button"
				class="icon-button close"
				aria-label="Close the navigation"
				bind:this={closeButton}
				onclick={closeDrawer}
			>
				<Icon name="x" />
			</button>
		</div>

		<nav class="main-nav" aria-label="Main">
			{#each nav as group, i (i)}
				<section>
					{#if group.label}<h2>{group.label}</h2>{/if}
					<ul>
						{#each group.items as item (item.href)}
							<li>
								<a href={item.href} aria-current={item.current ? 'page' : undefined}>
									<Icon name={item.icon} /><span>{item.label}</span>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</nav>
	</aside>

	<div class="column">
		<header class="topbar">
			<button
				type="button"
				class="icon-button hamburger"
				aria-label="Open the navigation"
				aria-expanded={drawerOpen}
				aria-controls="sidebar"
				bind:this={openButton}
				onclick={openDrawer}
			>
				<Icon name="menu" size={20} />
			</button>

			{#if data.bar}<ProjectBar bar={data.bar} editor={atLeast(data.person.role, 'editor')} />{/if}

			<div class="spacer"></div>

			<button
				type="button"
				class="icon-button"
				aria-label="Switch between the light and dark theme"
				onclick={toggleTheme}
			>
				<span class="when-light"><Icon name="moon" size={18} /></span>
				<span class="when-dark"><Icon name="sun" size={18} /></span>
			</button>

			<details class="account" bind:this={account}>
				<summary title={data.person.name ? data.person.email : undefined}>
					<span class="who">
						<span class="who-name">{display}</span>
						{#if data.person.role}<span class="who-role">{data.person.role}</span>{/if}
					</span>
					<span class="avatar" aria-hidden="true">{initial}</span>
					<span class="chevron"><Icon name="chevron-down" size={14} /></span>
					<span class="visually-hidden">Account</span>
				</summary>
				<div class="account-panel">
					<div class="panel-head">
						<p class="panel-name">{display}</p>
						{#if data.person.role}
							<p class="panel-roles"><span class="fmt-badge">{data.person.role}</span></p>
						{/if}
					</div>
					<div class="panel-actions">
						{#if data.account}
							<a
								href={data.account}
								class="panel-item"
								title="Password, sessions and sign-in methods, at pacod-id"
							>
								<Icon name="user-round" size={15} /> Your account
							</a>
						{/if}
						<!-- @pacod/id-sveltekit's route, not a page: a plain form post (no enhance). -->
						<form method="POST" action={at('/auth/logout')}>
							<button type="submit" class="panel-item danger">
								<Icon name="log-out" size={15} /> Sign out
							</button>
						</form>
					</div>
				</div>
			</details>
		</header>

		<main id="main" class="content" tabindex="-1">
			{#if $unanswered}
				<!-- Kept in view below the top bar: the form that was sent may be far down the page. -->
				{#key $unanswered}
					<div class="unanswered" data-unanswered>
						<Notice tone="bad">
							<p>{$unanswered.said}</p>
							<button class="btn-link" type="button" onclick={() => unanswered.set(null)}>
								Dismiss
							</button>
						</Notice>
					</div>
				{/key}
			{/if}
			{@render children()}
		</main>
	</div>
</div>
