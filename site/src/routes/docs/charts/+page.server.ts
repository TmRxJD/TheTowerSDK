import { SHARED_CHART_REGISTRY, listChartRendererKeys } from 'thetowersdk/charts';
import { sdkStats } from '$lib/sdk-stats';

/** Build-time only — keeps `thetowersdk/data` out of the docs client bundle. */
export function load() {
	return {
		chartableSeries: sdkStats.chartableSeries,
		renderers: listChartRendererKeys().length,
		charts: SHARED_CHART_REGISTRY.map(({ pathId, title, rendererKey }) => ({
			pathId,
			title,
			rendererKey
		}))
	};
}
