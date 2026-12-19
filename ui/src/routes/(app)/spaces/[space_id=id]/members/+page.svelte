<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import InvitationLink from '#lib/components/levels/InvitationLink.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	const link = $derived(form && 'link' in form ? form.link : null);
	const leaving = $derived(
		place.kind === 'organisation'
			? 'Remove this person from the organisation and all its workspaces? Their private space is locked, and erased after 30 days.'
			: 'Remove this person from the workspace? If it is their last role in the organisation, their private space is locked, and erased after 30 days.'
	);
</script>

<svelte:head>
	<title>Members of {place.title} · pacod-kb</title>
</svelte:head>

{#snippet roleOptions(selected: string)}
	{#each data.roles as r (r.role)}
		<option value={r.role} selected={r.role === selected}>{r.label}</option>
	{/each}
{/snippet}

<SpaceHeading {place} current="members" />
<Messages
	done={doneText(page.url)}
	error={(form && 'error' in form ? form.error : null) ?? data.error}
/>
{#if link}<InvitationLink {link} />{/if}

{#if data.can_become_curator}
	<div class="notice info" role="status">
		<Icon name="info" />
		<div class="notice-text">
			<p>
				You administer the accounts, but you are not a curator here. Invite one, or become one
				yourself.
			</p>
			<form method="post" action="?/becomeCurator" use:enhance={stays()}>
				<button class="btn btn-sm" type="submit">Become a curator</button>
			</form>
		</div>
	</div>
{/if}

{#if !data.error}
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
					<select class="sm" id="invite-role" name="role">{@render roleOptions('')}</select>
				</div>
				<div class="row loose">
					<label class="check">
						<input type="checkbox" name="as_link" value="1" /> give me a link
					</label>
					<button class="btn btn-sm btn-primary push" type="submit">Invite</button>
				</div>
			</form>
			<dl class="facts">
				{#each data.roles as r (r.role)}<dt>{r.label}</dt>
					<dd>{r.hint}</dd>{/each}
			</dl>
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header"><h2>Members</h2></div>
		<div class="table-wrap">
			<table class="compact stack-table">
				<thead><tr><th>Name</th><th>Email</th><th>Role</th><th class="num"></th></tr></thead>
				<tbody>
					{#each data.members as m (m.principal)}
						{@const own = m.me && !data.may_change_own}
						<tr>
							<td data-label="Name">
								{m.name || '—'}{#if m.me}{' '}<span class="small muted">(you)</span>{/if}
								{#if m.status !== 'active'}<span class="badge neutral">{m.status}</span>{/if}
							</td>
							<td data-label="Email"><code class="small">{m.email}</code></td>
							<td data-label="Role">
								{#if own}
									{#if m.label}<span class="fmt-badge">{m.label}</span>{/if}
								{:else}
									<form
										method="post"
										action="?/role"
										class="row tight nowrap"
										use:enhance={stays()}
									>
										<input type="hidden" name="principal" value={m.principal} />
										<select class="sm w-auto" name="role" aria-label="Role">
											{#if !m.role}<option value="" selected>none here</option>{/if}
											{@render roleOptions(m.role)}
										</select>
										<button class="btn btn-sm" type="submit">{m.role ? 'Change' : 'Give'}</button>
									</form>
								{/if}
								{#if m.above.length}
									<div class="small muted">
										{m.above.map((a) => a.label).join(', ')} of {place.organisation.name}
									</div>
								{/if}
								{#if m.below}<div class="small muted">has a role in a workspace</div>{/if}
							</td>
							<td class="num">
								{#if !own && (m.role || m.below)}
									<form method="post" action="?/remove" use:enhance={stays(asking(leaving))}>
										<input type="hidden" name="principal" value={m.principal} />
										<button class="btn btn-sm btn-quiet danger" type="submit">Remove</button>
									</form>
								{/if}
							</td>
						</tr>
					{:else}
						<tr><td colspan="4" class="muted small">Nobody yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	{#if data.invitations.length}
		<section class="section-card">
			<div class="sc-header"><h2>Pending invitations</h2></div>
			<div class="table-wrap">
				<table class="compact stack-table">
					<thead><tr><th>Email</th><th>Role</th><th>Expires</th><th class="num"></th></tr></thead>
					<tbody>
						{#each data.invitations as i (i.id)}
							<tr>
								<td data-label="Email"><code class="small">{i.email}</code></td>
								<td data-label="Role">{i.label}</td>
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
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}
{/if}
