<!-- A type's form (web/templates/entries/_type_form.html). In a browser it changes itself: a
     field added, moved, taken away, or given another kind, at once and with nothing sent. Without
     one each button posts it whole and it comes back changed (lib/server/types.ts saveType). Only
     Save keeps anything. What most types never need is folded away: a fold is a checkbox, sent
     with the form, so it stays as it was when the form comes back. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { KINDS, SHOWN_TO, VIEWS } from '#lib/entries/fields.ts';
	import {
		blankField,
		iconOf,
		move,
		viewOrder,
		type FormField,
		type Shown
	} from '#lib/entries/types.ts';
	import { TYPE_ICONS } from '#lib/levels/icons.ts';
	import type { View } from '#lib/api/levels.ts';
	import { stays } from '#lib/stays.ts';

	let {
		shown,
		writesFiles,
		targets,
		installation,
		cancel
	}: {
		shown: Shown;
		/** For the installation's: whether saving writes its file into the folder of types. */
		writesFiles: boolean;
		/** The types a link field may lead to. */
		targets: { key: string; plural: string }[];
		installation: boolean;
		/** The list of types, where Cancel goes. */
		cancel: string;
	} = $props();

	/** A field as the form holds it: its choices as they are typed, and an id of its own here,
	 * so that what is open stays with it when it moves. Neither is sent. */
	type Row = Omit<FormField, 'choices'> & { uid: number; choices: string };
	let uids = 0;
	const row = (f: FormField): Row => ({ ...f, choices: f.choices.join('\n'), uid: uids++ });

	// The page makes the form again when what it shows changes (another type, a refused save).
	const start = untrack(() => shown);
	const of = $state({
		...start.of,
		icon: iconOf(start.of.icon),
		fields: start.of.fields.map(row)
	});
	const folds = $state({ ...start.folds });
	let first = $state(start.of.views[0] ?? 'table');
	let ticked = $state([...start.of.views]);
	// The order the views are offered in stays as the form was made: it is the order they keep.
	const order = viewOrder(start.of.views);
	// What lists may open as: any view but the graph, which is Explore's.
	const LISTS_OPEN = (Object.keys(VIEWS) as View[]).filter((v) => v !== 'graph');

	const named = (f: Row) => f.label || 'the new field';
	const known = $derived(new Set(targets.map((t) => t.key)));
	const lines = (f: Row) => Math.min(Math.max(f.choices.split('\n').length + 1, 3), 8);

	/** A button of the form, done here: the form is not sent. */
	function press(event: MouseEvent, what: string) {
		event.preventDefault();
		move(of.fields, what, () => row(blankField()));
	}

	/**
	 * A link field's target ticked or not. The others it leads to stay as they are, those the form
	 * has no box for too (a type offered no more): bind:group would keep only the boxes ticked, and
	 * inside the fields' {#each} would mix one field's boxes with another's.
	 */
	function leadsTo(f: Row, key: string, on: boolean) {
		f.to = on ? [...new Set([...f.to, key])] : f.to.filter((k) => k !== key);
	}

	function kindChanged(f: Row) {
		// What still wants something is shown.
		if (f.kind === 'choice' && !f.choices.trim()) f.open = true;
	}
</script>

<form method="post" class="stack type-form" use:enhance={stays()}>
	<!-- Enter in a field presses the form's first button. -->
	<button
		class="visually-hidden"
		type="submit"
		name="do"
		value="save"
		tabindex="-1"
		aria-hidden="true"
	>
		Save
	</button>
	<input type="hidden" name="type_id" value={start.typeId} />
	<input type="hidden" name="version" value={start.version} />
	{#if installation && writesFiles}
		<p class="hint row tight">
			<Icon name="info" size={14} /> Saving writes {start.typeId ? 'its file' : 'a file for it'} in the
			installation's folder of types.
		</p>
	{:else if start.followsFile}
		<p class="hint row tight">
			<Icon name="info" size={14} /> It comes from a file in the installation's folder; once it is saved
			here, that file no longer counts.
		</p>
	{/if}

	<section class="section-card">
		<div class="sc-body stack-sm">
			<div class="type-names">
				<div class="field">
					<label for="type-name">Name</label>
					<input
						class="sm"
						type="text"
						id="type-name"
						name="name"
						bind:value={of.name}
						maxlength="60"
						required
						placeholder="Supplier"
					/>
				</div>
				<div class="field">
					<label for="type-plural">Plural</label>
					<input
						class="sm"
						type="text"
						id="type-plural"
						name="plural"
						bind:value={of.plural}
						maxlength="60"
						required
						placeholder="Suppliers"
					/>
				</div>
				<div class="field">
					<label for="type-icons">Icon</label>
					<div class="icon-picker">
						<input
							class="fold visually-hidden"
							type="checkbox"
							id="type-icons"
							name="fold.icons"
							value="1"
							bind:checked={folds.icons}
						/>
						{#each TYPE_ICONS as name (name)}
							<label class="icon-choice" title={name.replaceAll('-', ' ')}>
								<input
									class="visually-hidden"
									type="radio"
									name="icon"
									value={name}
									bind:group={of.icon}
								/><Icon {name} size={18} label={name.replaceAll('-', ' ')} />
							</label>
						{/each}
						<label class="fold-toggle small" for="type-icons">
							<span class="when-folded">Change</span><span class="when-open">Done</span>
						</label>
					</div>
				</div>
			</div>

			<div>
				<input
					class="fold visually-hidden"
					type="checkbox"
					id="type-more"
					name="fold.more"
					value="1"
					bind:checked={folds.more}
				/>
				<label class="fold-toggle" for="type-more">
					<Icon name="chevron-right" size={14} /> More: views, title, what it is for
				</label>
				<div class="fold-body grid-form">
					<div class="field">
						<label for="type-title">The title is called</label>
						<input
							class="sm"
							type="text"
							id="type-title"
							name="title_label"
							bind:value={of.title_label}
							maxlength="60"
						/>
					</div>
					<div class="field">
						<label for="type-view">Lists open as</label>
						<select class="sm" id="type-view" name="view" bind:value={first}>
							{#each LISTS_OPEN as v (v)}<option value={v}>{VIEWS[v][0]}</option>{/each}
						</select>
					</div>
					<fieldset class="span-all">
						<legend>Can also be shown as</legend>
						<div class="row loose">
							{#each order as v (v)}
								<label class="check">
									<input type="checkbox" name="views" value={v} bind:group={ticked} />
									<Icon name={VIEWS[v][1]} size={14} />
									{VIEWS[v][0]}
								</label>
							{/each}
						</div>
						<p class="hint">A board needs a choice field; a calendar and a timeline need a date.</p>
					</fieldset>
					<div class="field span-all">
						<label for="type-about">What it is for</label>
						<input
							class="sm"
							type="text"
							id="type-about"
							name="about"
							bind:value={of.about}
							maxlength="300"
						/>
					</div>
					<label class="check span-all">
						<input type="checkbox" name="people" value="1" bind:checked={of.people} />
						<span>
							These are people one can ask <span class="hint">
								Agents name them when asked who knows about a topic.
							</span>
						</span>
					</label>
				</div>
			</div>
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header">
			<h2>Fields</h2>
			<span class="hint">Every entry also has a title.</span>
		</div>
		<div class="sc-body">
			<ol class="type-fields">
				{#each of.fields as f, i (f.uid)}
					{@const at = `field.${i}.`}
					<li class="type-field" class:is-hidden={f.hidden}>
						<input type="hidden" name="{at}key" value={f.key} />
						{#if f.key}<input type="hidden" name="{at}kind" value={f.kind} />{/if}
						<input
							class="fold visually-hidden"
							type="checkbox"
							id="{at}open"
							name="{at}open"
							value="1"
							bind:checked={f.open}
						/>
						<div class="type-field-row">
							<span class="row nowrap tight">
								{#if i > 0}<button
										class="icon-button sm"
										type="submit"
										name="do"
										value="up-{i}"
										formnovalidate
										aria-label="Move {named(f)} up"
										onclick={(e) => press(e, `up-${i}`)}
									>
										<Icon name="arrow-up" size={14} />
									</button>{:else}<span class="icon-button sm" aria-hidden="true"></span>{/if}
								{#if i < of.fields.length - 1}<button
										class="icon-button sm"
										type="submit"
										name="do"
										value="down-{i}"
										formnovalidate
										aria-label="Move {named(f)} down"
										onclick={(e) => press(e, `down-${i}`)}
									>
										<Icon name="arrow-down" size={14} />
									</button>{:else}<span class="icon-button sm" aria-hidden="true"></span>{/if}
							</span>
							<input
								class="sm"
								type="text"
								id="{at}label"
								name="{at}label"
								bind:value={f.label}
								maxlength="60"
								placeholder="Name of the field"
								aria-label="Name of the field"
							/>
							{#if f.key}
								<span class="small muted">
									{KINDS[f.kind]}{#if f.hidden}{' '}· no longer used{/if}
								</span>
							{:else}
								<select
									class="sm"
									id="{at}kind"
									name="{at}kind"
									bind:value={f.kind}
									onchange={() => kindChanged(f)}
									aria-label="Kind of {named(f)}"
								>
									{#each Object.entries(KINDS) as [key, name] (key)}<option value={key}>
											{name}
										</option>{/each}
								</select>
							{/if}
							{#if f.kind !== 'file' && f.kind !== 'yes_no'}<label class="check">
									<input type="checkbox" name="{at}required" value="1" bind:checked={f.required} />
									required
								</label>{:else}<span></span>{/if}
							<span class="row nowrap tight">
								<label
									class="fold-toggle icon-button sm"
									for="{at}open"
									title="More about {named(f)}"
								>
									<Icon name="chevron-right" size={16} /><span class="visually-hidden">
										More about {named(f)}
									</span>
								</label>
								{#if !f.key}<button
										class="icon-button sm"
										type="submit"
										name="do"
										value="drop-{i}"
										formnovalidate
										aria-label="Take {named(f)} away"
										onclick={(e) => press(e, `drop-${i}`)}
									>
										<Icon name="trash" size={14} />
									</button>{:else}<span class="icon-button sm" aria-hidden="true"></span>{/if}
							</span>
						</div>
						<div class="fold-body type-field-more">
							{#if f.kind === 'choice'}
								<div class="field span-all">
									<label for="{at}choices">Choices, one per line</label>
									<textarea
										id="{at}choices"
										name="{at}choices"
										rows={lines(f)}
										bind:value={f.choices}></textarea>
								</div>
							{:else if f.kind === 'link' && targets.length}
								<fieldset class="span-all">
									<legend>Leads to</legend>
									<div class="row loose">
										{#each targets as t (t.key)}
											<label class="check">
												<input
													type="checkbox"
													name="{at}to"
													value={t.key}
													checked={f.to.includes(t.key)}
													onchange={(e) => leadsTo(f, t.key, e.currentTarget.checked)}
												/>
												{t.plural}
											</label>
										{/each}
										{#each f.to.filter((key) => !known.has(key)) as key (key)}<input
												type="hidden"
												name="{at}to"
												value={key}
											/>{/each}
									</div>
									<p class="hint">None ticked: to any entry.</p>
								</fieldset>
							{/if}
							<div class="field">
								<label for="{at}shown_to">Who sees it</label>
								<select class="sm" id="{at}shown_to" name="{at}shown_to" bind:value={f.shown_to}>
									{#each Object.entries(SHOWN_TO) as [key, name] (key)}<option value={key}>
											{name}
										</option>{/each}
								</select>
							</div>
							<div class="field">
								<label for="{at}hint">Hint</label>
								<input
									class="sm"
									type="text"
									id="{at}hint"
									name="{at}hint"
									bind:value={f.hint}
									maxlength="300"
									placeholder="Shown under it when it is filled in"
								/>
							</div>
							<div class="row loose span-all">
								{#if f.kind === 'text'}<label class="check">
										<input type="checkbox" name="{at}long" value="1" bind:checked={f.long} /> several
										lines
									</label>{/if}
								{#if f.kind !== 'file'}<label class="check">
										<input
											type="checkbox"
											name="{at}in_lists"
											value="1"
											bind:checked={f.in_lists}
										/> shown in lists
									</label>{/if}
								{#if f.kind === 'web'}<label class="check">
										<input type="checkbox" name="{at}watched" value="1" bind:checked={f.watched} />
										looked at daily for news
									</label>{/if}
								{#if f.kind === 'choice'}<label class="check">
										<input
											type="checkbox"
											name="{at}marks"
											value="board_by"
											bind:checked={
												() => f.marks === 'board_by', (on) => (f.marks = on ? 'board_by' : '')
											}
										/> the board's columns
									</label>{/if}
								{#if f.kind === 'date'}<label class="check">
										On calendars
										<select class="sm w-auto" name="{at}marks" bind:value={f.marks}>
											<option value="">—</option>
											<option value="starts">it begins then</option>
											<option value="ends">it ends then</option>
										</select>
									</label>{/if}
								{#if f.key}<label class="check">
										<input type="checkbox" name="{at}hidden" value="1" bind:checked={f.hidden} />
										no longer used
									</label>{/if}
							</div>
						</div>
					</li>
				{/each}
			</ol>
			<div>
				<button
					class="btn btn-sm"
					type="submit"
					name="do"
					value="add"
					formnovalidate
					onclick={(e) => press(e, 'add')}
				>
					<Icon name="plus" size={14} /> Add a field
				</button>
			</div>
		</div>
	</section>

	<div class="row">
		<button class="btn btn-primary" type="submit" name="do" value="save">Save</button>
		<a class="btn btn-quiet" href={cancel}>Cancel</a>
	</div>
</form>
