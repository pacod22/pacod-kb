<script lang="ts">
	import { enhance } from '$app/forms';
	import Messages from '#lib/components/Messages.svelte';
	import InvitationLink from '#lib/components/levels/InvitationLink.svelte';
	import { asking } from '#lib/forms.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	// The roles the person may give, least first.
	const offered = $derived(data.roles.filter((r) => data.grantable.includes(r.role)));
	const link = $derived(form && 'link' in form ? form.link : null);
</script>

<svelte:head>
	<title>Members · pacod-kb</title>
</svelte:head>

{#snippet roleOptions(selected: string)}
	{#each offered as r (r.role)}
		<option value={r.role} selected={r.role === selected}>{r.label}</option>
	{/each}
{/snippet}

<header class="page-header">
	<div>
		<h1 class="page-title">Members</h1>
		<p class="page-subtitle">
			Who holds which role in the knowledge base. Accounts live in pacod-id; roles are granted here.
		</p>
	</div>
</header>

<Messages
	done={form && 'notice' in form ? form.notice : null}
	error={(form && 'error' in form ? form.error : null) ?? data.error}
/>
{#if link}<InvitationLink {link} />{/if}

<section class="section-card">
	<div class="sc-header"><h2>Invite someone</h2></div>
	<div class="sc-body">
		<form method="post" action="?/invite" class="grid-form" use:enhance={stays()}>
			<div class="field">
				<label for="invite-email">Email</label>
				<input class="sm" type="email" id="invite-email" name="email" required />
			</div>
			<div class="field">
				<label for="invite-role">Role</label>
				<select class="sm" id="invite-role" name="role">{@render roleOptions('viewer')}</select>
			</div>
			<div class="row loose">
				<label class="check">
					<input type="checkbox" id="invite-link" name="as_link" value="1" /> give me a link
				</label>
				<button class="btn btn-sm btn-primary push" type="submit">Invite</button>
			</div>
		</form>
	</div>
</section>

<section class="section-card">
	<div class="sc-header"><h2>Members</h2></div>
	<div class="table-wrap">
		<table class="compact stack-table">
			<thead>
				<tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th class="num"></th></tr>
			</thead>
			<tbody>
				{#each data.members as m (m.principal)}
					<tr>
						<td data-label="Name">{m.name || '—'}</td>
						<td data-label="Email"><code class="small">{m.email}</code></td>
						<td data-label="Role">
							{#if m.me}
								<span class="fmt-badge">{m.label}</span> <span class="small muted">(you)</span>
							{:else}
								<form method="post" action="?/role" class="row tight nowrap" use:enhance={stays()}>
									<input type="hidden" name="principal" value={m.principal} />
									<select class="sm w-auto" name="role" aria-label="Role">
										{@render roleOptions(m.role)}
									</select>
									<button class="btn btn-sm" type="submit">Change</button>
								</form>
							{/if}
						</td>
						<td data-label="Status">{m.status}</td>
						<td class="num">
							{#if !m.me}
								<form
									method="post"
									action="?/remove"
									use:enhance={stays(asking('Remove this person from the knowledge base?'))}
								>
									<input type="hidden" name="principal" value={m.principal} />
									<button class="btn btn-sm btn-quiet danger" type="submit">Remove</button>
								</form>
							{/if}
						</td>
					</tr>
				{:else}
					<tr><td colspan="5" class="muted small">No members could be listed.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<section class="section-card">
	<div class="sc-header"><h2>Pending invitations</h2></div>
	<div class="table-wrap">
		<table class="compact stack-table">
			<thead><tr><th>Email</th><th>Role</th><th>Expires</th><th class="num"></th></tr></thead>
			<tbody>
				{#each data.invitations as i (i.id)}
					<tr>
						<td data-label="Email"><code class="small">{i.email}</code></td>
						<td data-label="Role">{i.label || i.role}</td>
						<td data-label="Expires">
							{#if i.expired}<span class="text-danger">expired</span>{:else}{(
									i.expires_at ?? ''
								).slice(0, 10)}{/if}
						</td>
						<td class="num">
							<div class="row tight nowrap end">
								<form method="post" action="?/resend" use:enhance={stays()}>
									<input type="hidden" name="invitation" value={i.id} />
									<button class="btn btn-sm" type="submit">Resend</button>
								</form>
								<form method="post" action="?/revoke" use:enhance={stays()}>
									<input type="hidden" name="invitation" value={i.id} />
									<button class="btn btn-sm btn-quiet danger" type="submit">Revoke</button>
								</form>
							</div>
						</td>
					</tr>
				{:else}
					<tr><td colspan="4" class="muted small">None.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
