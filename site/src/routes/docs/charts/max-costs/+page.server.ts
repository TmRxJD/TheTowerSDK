import { findChartByPathId, resolveCanonicalToolDataset } from 'thetowersdk/charts';

// Render the same canonical table as SDK consumers. Never infer upgrades from the unlock ladders.
export function load() {
	const entry = findChartByPathId('ultimate-weapons:stone-costs:max-costs');
	const chart = entry && resolveCanonicalToolDataset(entry.rendererKey, []);
	if (!chart) throw new Error('Missing Ultimate Weapon Max Costs dataset');

	const total = chart.rows.find((row) => row.id === 'total');
	if (!total) throw new Error('Missing Max Costs totals');

	function cost(value: unknown) {
		if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
			throw new Error('Invalid stone cost');
		return value.toLocaleString('en-US');
	}

	function totals(row: Record<string, unknown>) {
		return { base: cost(row.base), plus: cost(row.plus), combined: cost(row.total) };
	}

	return {
		title: entry.title,
		total: totals(total),
		weapons: chart.rows
			.filter((row) => row !== total)
			.map((row) => ({
				name: String(row.weapon),
				stats: [1, 2, 3].map((slot) => ({
					name: String(row[`stat${slot}`]),
					cost: cost(row[`cost${slot}`])
				})),
				plusStat: String(row.plusStat),
				...totals(row)
			}))
	};
}
