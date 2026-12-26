# Command center data coverage

For [#145](https://github.com/dan10gc/neo-dashboard/issues/145). All responses fetched 2026-12-26, about 17:23 to 17:30 UTC. Window: 2026-12-26 to 2027-01-01.

Labels: **Verified** = seen in a real response saved in [`fixtures/command-center/`](fixtures/command-center/). **Documented** = stated by the source's own page. **Inferred** = our conclusion.

## Answer

**The NeoWs feed can't supply the week's passes. JPL can supply every field except a measured size for most objects.**

- The pass list, time, distance, speed, magnitude H and time uncertainty come from one JPL close-approach (CAD) request.
- The PHA flag comes from a second CAD request with `pha=true`, or from JPL's small-body database (SBDB).
- Positions, current distance and brightness come from JPL Horizons.
- Size is measured for 3 of 72 objects. For the rest, show a range calculated from H, labelled as an estimate.
- NeoWs isn't needed for any field.

## Does NeoWs omit the nearest passes?

Yes. The objects are in NeoWs, but their pass data is not.

**Verified**

- The feed for the week returns 38 objects and none within 0.05 AU. CAD returns 72 within 0.5 AU, 8 of them within 0.05 AU. A one-day feed for Dec 27 also lacks 2026 YP. ([feed](fixtures/command-center/neows-feed-2026-12-26.json), [CAD](fixtures/command-center/jpl-cad-2026-12-26.json))
- Looking up [2026 YP](fixtures/command-center/neows-lookup-2026-YP.json) (`54691096`) and [2026 VX3](fixtures/command-center/neows-lookup-2026-VX3.json) (`54669658`) in NeoWs works, with current orbits (2026 VX3's is dated Dec 25). Both have `"close_approach_data": []`. So does [2020 GK](fixtures/command-center/neows-lookup-2020-GK.json), found in 2020, so this isn't a delay for new discoveries.
- The gap follows JPL's object ID (SPK-ID), in all three weeks tested ([other weeks](fixtures/command-center/neows-vs-cad-other-weeks.trimmed.json)):

| Week | CAD passes, ID starts `54` | Of those in NeoWs | Other CAD passes | Of those in NeoWs |
| --- | --- | --- | --- | --- |
| 2024-06-24 to 06-30 | 63 | 0 | 41 | 41 |
| 2026-12-26 to 01-01 | 40 | 0 | 32 | 31 |
| 2027-02-10 to 02-16 | 30 | 0 | 38 | 38 |
| Total | **133** | **0** | 111 | 110 |

- In these weeks, the newest objects in the feeds were found in February 2020 (2020 CX1, 2020 CM2). SBDB lists 43,529 near-Earth asteroids, and 21,226 (49%) have a `54` ID.
- Some passes NeoWs does have are out of date. It puts 2015 XN on Dec 28 at 0.131 AU; JPL says Dec 26 at 0.118 AU. It lists 2012 UE34 on Dec 27, but JPL has no pass for it within 0.6 AU between October 2026 and June 2027. It lists 2006 FE twice, under old and new IDs.
- `/stats` says `last_updated: 2026-12-26`, so that date doesn't show that pass data is current. ([stats](fixtures/command-center/neows-stats.json))

**Inferred**

- The feed is searched by pass date, so an object with no pass data can't appear.
- NeoWs refreshes its object records but not, or not fully, its pass data. The clean split by ID suggests its import doesn't handle `54` IDs.

**Not known:** the actual cause. NASA's [NeoWs documentation](https://github.com/nasa/api-docs/blob/gh-pages/assets/json/apis.json) says only that the data comes from JPL. We found no matching report in [nasa/api-docs issues](https://github.com/nasa/api-docs/issues).

**This affects the current site.** The live dashboard uses this feed, so its closest pass and counts are incomplete, and its alert level could be too low in some weeks. This week the level is unaffected: the closest PHA, 5693 (1993 EA) at 0.0531 AU, is in both sources.

## Is 2026 VX3 a PHA?

Yes, **verified** in four responses: [SBDB](fixtures/command-center/jpl-sbdb-2026-VX3.json) (`pha: true`), [CAD with `pha=true`](fixtures/command-center/jpl-cad-2026-12-26-pha.json), [SBDB Query](fixtures/command-center/jpl-sbdb-query-2026-12-26.trimmed.json) (`Y`) and the NeoWs lookup. Its orbit comes within 0.034 AU of Earth's and H is 21.53, inside [JPL's limits](https://cneos.jpl.nasa.gov/about/neo_groups.html) of 0.05 AU and 22.0.

This week has two PHAs: 2026 VX3 and 5693 (1993 EA). The NeoWs feed shows only 5693.

## Size when there is no diameter

- CAD gives a diameter for 3 of 72 objects: 393569, 2015 PP291 and 163454. SBDB has no others for this week. Across all near-Earth asteroids, 1,247 of 43,529 have one.
- **Fallback:** calculate a range from H: `diameter in km = 1329 / sqrt(albedo) × 10^(-H/5)`, with albedo 0.25 for the low end and 0.05 for the high end. [JPL's close-approach page](https://cneos.jpl.nasa.gov/ca/) uses the same two albedos.
- **Verified:** this reproduces the NeoWs size range for all 38 feed objects to within 0.1%. NeoWs sizes are therefore estimates too, not extra measurements.
- 2026 YP: 3.5 to 7.8 m. 2026 VX3: 131 to 294 m.
- Use the measured value when there is one. Two of this week's three fall outside the calculated range: 2015 PP291 measures 0.44 km against 0.58 to 1.31 km, and 393569 measures 0.55 km against 0.23 to 0.52 km.
- If H is missing too (9 near-Earth asteroids), say "Size unknown".

## Things to get right

- **CAD times are not UTC.** They are TDB, a time scale about 69 seconds ahead ([CAD docs](https://ssd-api.jpl.nasa.gov/doc/cad.html)). The prototype labels them UTC. Convert before choosing the UTC day or matching positions. The NeoWs pass times we compared are the same values, so they have the same issue.
- **Set `dist-max`.** CAD defaults to 0.05 AU, which returns only 8 passes. This week has 16 within 0.1 AU, 34 within 0.2, 43 within 0.3 and 72 within 0.5. "About 40 objects" depends on the cutoff.
- **Some pass times are very uncertain.** `t_sigma_f` is a 3-sigma value written as `D_HH:MM`, `HH:MM` or `< 00:01`. For 27 of 72 passes it is a day or more, up to 9 days. Within 0.1 AU the worst is 2021 PF7, at 18 hours 19 minutes.
- **CAD has no PHA field.** `pha=true` is a filter. SBDB Query can return a blank flag (135 near-Earth asteroids), which means unknown, not "no".
- **The prototype's brightness estimate is too bright.** It gives 2026 YP magnitude 17.2 at closest. [Horizons](fixtures/command-center/jpl-horizons-observer-2026-YP.json) gives about 19.7.
- **JPL sends no "data updated" date with the pass list.** Our own fetch time has to drive freshness. SBDB gives an orbit date per object.
- **JPL errors are normal.** Single-object SBDB requests often returned 502 and worked on retry. The observability API returned 429, stating a limit of 20 requests per 5 minutes.

## For follow-on tickets

- **Matching (#152):** every ID matched by name across the three feeds fits one rule. NeoWs `3xxxxxx` + 47,000,023 = SBDB ID (107 of 107). NeoWs `2xxxxxx` + 18,000,000 = SBDB ID (13 of 13). `54` IDs are the same in both. Eight feed entries had no name match in SBDB's list; at least one of those is an old duplicate (2006 FE). The rule is observed, not documented.
- **Positions (#151):** Horizons returned a week of positions for 2026 YP and the Moon. 2026 YP's smallest sampled distance, 0.00363 AU, agrees with CAD.
- SBDB Query returned all 43,529 near-Earth asteroids in one 4 MB, 3-second request. It rejects names containing spaces as a filter, so it can't be asked for just this week's objects by name.

## Field table

Bases: CAD, SBDB, SBDB Query and observability are `https://ssd-api.jpl.nasa.gov/` + `cad.api`, `sbdb.api`, `sbdb_query.api`, `sbwobs.api`. Horizons is `https://ssd.jpl.nasa.gov/api/horizons.api`.

| Field | Source | Endpoint and field | Verified? | Fallback |
| --- | --- | --- | --- | --- |
| Name | JPL CAD | `cad.api?fullname=true`: `des`, `fullname` (trim spaces) | Yes | SBDB `object.fullname` |
| Stable object ID | JPL SBDB | `sbdb.api` `object.spkid`, or SBDB Query `spkid` | Yes | `des` |
| Closest time | JPL CAD | `cd`, `jd` (TDB) | Yes | SBDB `ca_data.cd` |
| Time uncertainty | JPL CAD | `t_sigma_f` (3-sigma) | Yes | SBDB `ca_data.sigma_t` (minutes) |
| Miss distance (AU) | JPL CAD | `dist` | Yes | SBDB `ca_data.dist` |
| Distance uncertainty | JPL CAD | `dist_min`, `dist_max` (3-sigma) | Yes | SBDB `ca_data` |
| Miss distance (LD, km, miles) | Calculated | From `dist` | Yes | None needed |
| Speed at closest | JPL CAD | `v_rel` (km/s) | Yes | SBDB `ca_data.v_rel` |
| Absolute magnitude H | JPL CAD | `h` | Yes | SBDB `phys_par` H |
| PHA flag | JPL CAD | Second request with `pha=true` | Yes | SBDB `object.pha`; if blank, "unknown" |
| Measured diameter | JPL CAD | `diameter=true`: `diameter`, `diameter_sigma` (km) | Yes, 3 of 72 | Range from H |
| Estimated size and comparison ("about a school bus") | Calculated | From H, albedo 0.25 and 0.05 | Yes, matches NeoWs | "Size unknown" |
| Position and path | JPL Horizons | `EPHEM_TYPE=VECTORS`, `CENTER='500@399'`: X, Y, Z | Yes, one asteroid; #151 covers the rest | None: list the pass, don't draw a path |
| Distance now, at a chosen time, and weekly chart | JPL Horizons | Length of the position vector | Yes, one asteroid | Show closest distance only |
| Moon position | JPL Horizons | Same, `COMMAND='301'` | Yes | Ring at 1 LD |
| Brightness as seen from Earth | JPL Horizons | `EPHEM_TYPE=OBSERVER`, quantity 9: `APmag` | Yes, one asteroid | Leave it out |
| Sky Watch: what is up, brightness, rise and set | JPL observability | `sbwobs.api` | Yes, one site and night | Say it's unavailable; Sky Watch ticket covers locations |
| Tracked, PHA count, closest, fastest, alert level | Calculated | From the CAD lists | Inputs yes | Last saved list, with its age |
| Link to full record | Built from `des` | `ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=` | Link format only, page not opened | None needed |
| Data freshness | Our API | Our fetch time | Not built yet | None: must be shown |

The prototype's equipment advice ("12-inch telescope") is a rule of our own, not source data.

## Not verified

- Why NeoWs lacks the pass data.
- How often JPL refreshes the CAD list. Its docs don't say.
- Whether NeoWs orbits for older objects like 2015 XN are also stale. The shared demo key ran out.
- Horizons for every object this week (#151), and Sky Watch at other locations.

## Fixtures

Pass lists for the week are complete: `neows-feed-2026-12-26.json`, `jpl-cad-2026-12-26.json`, `jpl-cad-2026-12-26-pha.json`. Files with `.trimmed` have rows, entries or fields removed, with the remaining values unchanged; the "other weeks" file also adds SBDB IDs. API keys were removed from links, and JSON was reformatted.

The CAD request was `cad.api?date-min=2026-12-26&date-max=2027-01-01T23:59:59&dist-max=0.5&fullname=true&diameter=true&sort=date`.
