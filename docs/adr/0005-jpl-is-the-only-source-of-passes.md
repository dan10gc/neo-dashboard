# JPL is the only source of passes, out to 0.2 AU

The command center gets its passes from JPL's close-approach list, and the PHA flag from the same list requested with `pha=true`. It doesn't use NASA's NeoWs feed, which leaves out many passes: in three weeks checked, it had none of the 133 passes by asteroids whose JPL ID starts with `54`. In the week of Dec 26, 2026 it missed the closest object (2026 YP) and one of the two PHAs (2026 VX3), so in some weeks the alert level could be too low.

The list stops at 0.2 AU (about 78 LD), PHAs included, because JPL's own list is incomplete beyond that distance. Alert levels are unaffected: anything beyond 0.1 AU is already level 1.

JPL's best estimate decides whether a pass is in the list, which day it falls on and the alert level. Uncertainty is shown next to a pass but never changes the level.

Positions of the asteroids, the Moon and the Sun come from JPL Horizons, the same service that JPL's distances agree with to within 2 km. We don't calculate them from orbits ourselves, and a pass without positions from JPL has no path. We never estimate one another way.

## Considered Options

- **NeoWs, or NeoWs joined with JPL**: rejected because it adds no field JPL lacks, and only some passes beyond 0.2 AU.
- **NeoWs as a backup when JPL is down**: rejected because the closest object and the counts would change with whichever source answered. The last saved week stays instead.
- **Passes out to 0.5 AU**: rejected because recently found asteroids are missing beyond 0.2 AU, so the list would look complete when it isn't.
- **Paths from orbital elements, with only the Sun's gravity**: rejected because they were off by up to 2.4 million km, and by 577,000 km for the closest object of the week of Dec 26, 2026.
- **Our own full gravity calculation**: it came within 10 km, but was rejected because we would have to maintain it and it is no more accurate than Horizons.

## Consequences

- We rely on one provider. An hourly job saves the week, so a JPL outage makes the data older instead of taking it away.
- JPL's times are TDB, about 69 seconds ahead of UTC. They are converted before the UTC day is chosen.
- An asteroid JPL hasn't flagged, or can't classify, counts as **Other**.
- Until the command center replaces it, the dashboard still uses NeoWs, so the two can disagree.

Evidence: [data coverage](https://github.com/dan10gc/neo-dashboard/issues/145), [matching](https://github.com/dan10gc/neo-dashboard/issues/152), [positions](https://github.com/dan10gc/neo-dashboard/issues/151), and the decisions on [passes](https://github.com/dan10gc/neo-dashboard/issues/154) and [paths](https://github.com/dan10gc/neo-dashboard/issues/153).
