import { lazy } from "react";

const loadApproachBarChart = () => import("./components/approach-bar-chart");
const loadSizeVelocityScatter = () =>
  import("./components/size-velocity-scatter");
const loadAsteroidTable = () =>
  import("./components/asteroid-table/asteroid-table");

export const ApproachBarChart = lazy(() =>
  loadApproachBarChart().then((m) => ({ default: m.ApproachBarChart }))
);
export const SizeVelocityScatter = lazy(() =>
  loadSizeVelocityScatter().then((m) => ({ default: m.SizeVelocityScatter }))
);
export const AsteroidTable = lazy(() =>
  loadAsteroidTable().then((m) => ({ default: m.AsteroidTable }))
);
// Not preloaded: most users have the feature flag off and never need it
export const SkyWatchSection = lazy(() =>
  import("@/features/sky-watch/components/sky-watch-section").then((m) => ({
    default: m.SkyWatchSection,
  }))
);

/** Starts the chunk downloads before the sections that need them render. */
export function preloadDashboardSections() {
  for (const load of [
    loadApproachBarChart,
    loadSizeVelocityScatter,
    loadAsteroidTable,
  ]) {
    // If the section can't load when it renders, its error boundary reports it
    load().catch(() => {});
  }
}
