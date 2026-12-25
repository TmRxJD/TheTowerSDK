<script lang="ts">
	import { href } from '$lib/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let query = $state('');
	let weapons = $derived(
		data.weapons.filter((weapon) =>
			[weapon.name, weapon.plusStat, ...weapon.stats.map((stat) => stat.name)].some((name) =>
				name.toLowerCase().includes(query.trim().toLowerCase())
			)
		)
	);
</script>

<a id="costs" class="scroll-mt-20 text-sm" href={href('/docs/charts/')}>← Charts</a>
<h1 class="mt-3 text-3xl font-semibold">Ultimate Weapons · {data.title}</h1>
<p class="mt-2 text-muted">
	Stone costs for upgrades only. Weapon unlocks, UW+ unlocks and labs are excluded.
</p>

<div class="summary mt-5">
	<div><span>Base</span><strong>{data.total.base}</strong></div>
	<div><span>UW+</span><strong>{data.total.plus}</strong></div>
	<div><span>All weapons</span><strong class="text-gold">{data.total.combined}</strong></div>
</div>

<div class="my-4 flex flex-wrap items-center justify-between gap-2">
	<label class="text-sm" for="weapon">Filter by weapon or stat</label>
	<input
		type="search"
		id="weapon"
		bind:value={query}
		placeholder="The Dome, Cooldown…"
		class="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm sm:w-64"
	/>
</div>
<div class="frame">
	<table aria-label="Ultimate Weapon upgrade costs in stones">
		<thead>
			<tr>
				<th scope="col">Weapon</th>
				<th scope="colgroup" colspan="3">Base upgrades</th>
				<th scope="col">Base total</th>
				<th scope="col">UW+</th>
				<th scope="col">Combined</th>
			</tr>
		</thead>
		<tbody>
			{#each weapons as weapon (weapon.name)}
				<tr>
					<th scope="row">{weapon.name}</th>
					{#each weapon.stats as stat (stat.name)}
						<td><span>{stat.name}</span>{stat.cost}</td>
					{/each}
					<td class="subtotal"><span>Base total</span>{weapon.base}</td>
					<td><span>{weapon.plusStat}<b> · UW+</b></span>{weapon.plus}</td>
					<td class="combined"><span>Combined</span>{weapon.combined}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
{#if !weapons.length}
	<p role="status" class="py-4">
		No matching weapon or stat. <button
			type="button"
			class="underline"
			onclick={() => (query = '')}
		>
			Clear filter
		</button>
	</p>
{/if}
<p class="mt-5 text-sm text-muted">
	SDK lookup <code>resolveCanonicalToolDataset('uw-max-costs', [])</code>
</p>

<style>
	.summary {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: var(--color-panel);
		border: 1px solid var(--color-line);
		border-radius: 0.65rem;
		padding: 0.9rem 0;
	}
	.summary div {
		padding: 0 0.4rem;
		text-align: center;
	}
	.summary div + div {
		border-left: 1px solid var(--color-line);
	}
	.summary strong {
		font-variant-numeric: tabular-nums;
		font-size: clamp(1rem, 2vw, 1.5rem);
	}
	span {
		display: block;
		font-size: 0.77rem;
		color: #b3c2d2;
		font-weight: 400;
	}
	.frame {
		container-type: inline-size;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
		background: #0f1823ed;
		font-size: 0.88rem;
	}
	th,
	td {
		padding: 0.55rem 0.45rem;
		text-align: right;
		border-block: 1px solid var(--color-line);
	}
	th:first-child {
		text-align: left;
	}
	thead th {
		color: #c1dfff;
		background: #16293e;
		font-size: 0.8rem;
	}
	th[colspan] {
		text-align: center;
	}
	tbody tr:nth-child(even) {
		background: #ffffff06;
	}
	tbody tr:hover {
		background: #3d9bfd12;
	}
	.subtotal {
		color: #b5d9ff;
	}
	.combined {
		color: var(--color-gold);
		font-weight: 600;
	}
	.subtotal span,
	.combined span,
	b {
		display: none;
	}
	@container (max-width: 795px) {
		table,
		tbody {
			display: block;
			background: none;
		}
		thead {
			position: absolute;
			clip-path: inset(50%);
			height: 1px;
			width: 1px;
			overflow: hidden;
		}
		tbody tr {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			margin-bottom: 0.8rem;
			border: 1px solid var(--color-line);
			border-radius: 0.5rem;
			overflow: hidden;
			background: var(--color-panel);
		}
		tbody tr:nth-child(even) {
			background: var(--color-panel);
		}
		th,
		td {
			border-bottom: 0;
			padding: 0.45rem 0.25rem;
		}
		th {
			grid-column: 1/-1;
			background: #16293e;
			padding-left: 0.65rem;
			border: 0;
		}
		td {
			display: flex;
			flex-direction: column;
			justify-content: space-between;
			text-align: center;
		}
		span {
			font-size: 0.71rem;
			overflow-wrap: anywhere;
		}
		.subtotal span,
		.combined span {
			display: block;
		}
		b {
			display: inline;
			font-weight: 400;
		}
	}
</style>
