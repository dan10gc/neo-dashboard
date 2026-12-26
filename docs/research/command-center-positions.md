# Command center positions

For [#151](https://github.com/dan10gc/neo-dashboard/issues/151). All JPL responses fetched 2026-12-26, about 17:30 to 17:40 UTC. Window: 2026-12-26 00:00 to 2027-01-02 00:00 UTC.

Labels: **Tested** = measured from real responses. **Documented** = stated by JPL. **Inferred** = our conclusion.

Distances in LD use 384,400 km. "Screen pixels" use the prototype's distance scale on a 1440 × 900 window: 490 px from Earth to the edge of the scale. "High zoom" is the prototype's maximum zoom of 5 with an object at its nearest to the viewer, about 7 times larger.

## Answer

**Accurate positions are available for all 72 passes. Use JPL Horizons.**

- Horizons returned Earth-centered positions and velocities for 72 of 72 asteroids and the Moon, with no failures or retries. One pass over the 72 asteroids took 29 s of request time.
- Store position and velocity at a few times per object, and draw a cubic Hermite curve between them. With a point every 6 hours, the curve stays within **38 m** of Horizons for the worst object this week. That is far below one pixel at any zoom.
- Don't calculate positions from orbital elements with the simple two-body formula. It is off by up to 2.4 million km (6 LD) this week, and by 577,000 km for the closest object.
- **The remaining problem is the orbits, not the curves.** For 34 of 72 objects, JPL's own 3-sigma position uncertainty is over 1 LD. The line drawn is JPL's best estimate and needs to say so.

## What Horizons returned

**Tested**, with center `500@399` (Earth's center), 10-minute steps, 1,009 rows per object:

| Check | Result |
| --- | --- |
| Success | 72 of 72 asteroids, plus the Moon |
| Closest distance against JPL's close-approach list (CAD) | Within 1.7 km for every object |
| Closest time against CAD, after converting TDB to UTC | Within 0.4 s for every object |
| Orbit number against CAD `orbit_id` | Same for all 72 |
| Time per request | Median 0.40 s, maximum 0.48 s |
| Total request time, one at a time | 28.6 s for 73 requests (77 s elapsed, including waiting for other JPL requests) |
| Response size, 10-minute steps | 283 KB each, 20.7 MB in total |
| Same week, 3-hour steps with uncertainties | 45 KB each, 3.2 MB in total, 23.6 s for 72 requests |

A real 6-hour response with uncertainties is saved for [2026 YP](fixtures/command-center/jpl-horizons-vectors-uncertainty-2026-YP.json).

**Names**

- Send `DES=2026 YP;` for a designation and `5693;` for a number. CAD's `des` value worked for every object, with no special cases this week.
- The semicolon matters. `301` returns the Moon and `301;` returns the asteroid 301 Bavaria. An asteroid number without a semicolon can match a planet or moon first.
- An unknown name returns HTTP 200 with "No matches found" in the text and no `error` field. Check that `$$SOE` is present and that the returned name is right.
- Comets were not tested. None is in this week's list.

**Limits**

- **Documented:** one request at a time, no unnecessary repeat requests, back off on errors, and no calling the API from a web page. ([Fair Use Policy](https://ssd-api.jpl.nasa.gov/doc/index.php))
- **Documented:** automated clients must send a User-Agent with product name, version and contact information (same page). The shared fetch script used for this research didn't.
- **Documented:** up to 10,000 listed output times (`TLIST`). ([Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html))
- We found no published number of requests per minute or day in the API pages or the [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html). About 200 requests in 10 minutes caused no error.
- The largest response tested had 10,081 rows (2.8 MB, under 1 s).

## Horizons or our own calculation?

Every method was compared with Horizons over the whole week. Per-object results are at the end.

| Method | Median worst error | Largest error | Object |
| --- | --- | --- | --- |
| Two-body, from JPL's published elements | 15,600 km | 2,360,000 km | 2022 AV5 |
| Two-body, closest object | | 577,000 km, 36° wrong direction | 2026 YP |
| Two-body, restarted from a Horizons position on Dec 26 | 63 km | 181,000 km | 2026 YP |
| Straight line at the real closest point, direction and speed | 164,000 km | 1,480,000 km | 2020 SS3 |
| Full gravity (n-body), from JPL's published elements | 0.15 km | 9.3 km | 2016 AO9 |

- **Two-body** means the asteroid feels only the Sun. It ignores Earth, which matters most for the closest passes. We gave it the exact position of Earth, so these are its best results. On screen the published-elements version is up to 76 px wrong for 2026 YP.
- The Horizons manual says elements "should be used cautiously" for anything except starting an integration ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html)).
- **N-body works.** Our test used the Sun, the planets, the Moon and Pluto, the main relativity term, and the extra non-gravity force JPL lists for two objects. Elements for every near-Earth asteroid came from one SBDB Query request (7.2 MB, 1.1 s). It took about 12 s of laptop time for 72 objects.
- N-body still needs planet positions from JPL, a numerical integrator we would have to maintain, and separate work for uncertainties. It adds nothing while Horizons is this quick.

**Recommendation:** Horizons as the only source. Keep n-body in mind only if Horizons becomes unavailable to us.

## Drawing the path accurately

**Tested:** largest gap between the drawn curve and Horizons, for the 72 objects.

| Step | Cubic Hermite, worst | At high zoom | Straight segments, worst | At high zoom |
| --- | --- | --- | --- | --- |
| 1 hour | 0.03 m | under 0.001 px | 19 km | 0.002 px |
| 3 hours | 2.4 m | under 0.001 px | 171 km | 0.02 px |
| 6 hours | 38 m (0.0000001 LD) | under 0.001 px | 683 km | 0.07 px |
| 12 hours | 0.6 km | 0.001 px | 2,725 km | 0.26 px |
| 24 hours | 9.4 km (0.00002 LD) | 0.008 px | 10,864 km (0.03 LD) | 1.06 px |

The worst object is always 2026 YP. The Moon at 6 hours is within 19 m. For the 8 objects within 0.05 AU and the Moon we also checked against 1-minute output, with the same results.

**This week is easy. A very close pass is not.** Two real encounters were tested at 1-minute detail:

| Encounter | Turn over the week | 6-hour step | 1-hour step | 10-minute step | Points needed for 1 km |
| --- | --- | --- | --- | --- | --- |
| 2020 VT4, 6,753 km from Earth's center | 59° | 15,600 km (29 px at high zoom) | 2,000 km (4 px) | 16 km | 60, as close as 3 minutes apart |
| Apophis in April 2029, 38,011 km | 27° | 2,550 km (5 px) | 10 km | 0.01 km | 49, as close as 28 minutes apart |

So a fixed step is not safe. **Recommended method** (the step sizes in 1 are inferred from the two encounters above):

1. Request 1-hour rows by default. For a pass inside 1 LD, request 5-minute rows, or 1-minute rows below about 20,000 km.
2. On our server, keep as few rows as needed for the Hermite curve to stay within 1 km of all the rows received, with no gap over 24 hours. This week that keeps 8 to 14 rows per object.
3. In the browser, interpolate in kilometers first, then apply the distance scale, then draw. Interpolating already-compressed points would be wrong.
4. Draw at least one line point per hour, and more near Earth for very close passes. At hourly points the drawn line is within 0.02 px at high zoom this week.

At true scale, zoomed in until the Moon's distance is 1,000 px, a 1 km error is 0.003 px.

## Do the paths really curve?

Yes, all of them, by different amounts (**tested**):

- The direction of travel turns by 0.3° to 26° over the week, median 3.8°. A path bows away from a straight line by a median of 0.8% of its length, and by up to 5.7% (2021 KM). It is over 1% for 31 of 72.
- **2026 YP bends clearly:** 12° in the week, bowing 37,700 km (0.1 LD). Nearly all of that is Earth's gravity: 0.47 of the 0.49 km/s change in its velocity.
- For almost all the others, Earth hardly matters. Their curve comes from the Sun pulling differently on the asteroid and on Earth. Don't write that "Earth's gravity bends the path" for every object.
- Many will look nearly straight at true scale, for example 2026 XO9 (0.3°). That is their real shape.

**The compressed scale adds a false curve.** This needs a design decision:

- The prototype's log scale pulls distant points toward Earth. A perfectly straight line drawn on it wraps around Earth as if captured by gravity.
- 2026 XO9 bows 48 px on that scale. A perfectly straight path between the same end points also bows 48 px. The real bend is 5,000 km, invisible here.
- For 2026 YP, 17 px of bow is drawn and a straight path would give 12 px.
- Positions stay honest: direction from Earth is exact and distance can be read from the rings. The **shape** is not.
- Options: (a) keep the log scale, say the scale bends paths, and offer a true-scale view when an asteroid is selected; (b) use true scale everywhere, where the farthest object is 195 LD away and the Moon would sit about 2.5 px from Earth; (c) keep the log scale only. **We recommend (a)**: it is the only one that shows both the whole week and the real curves.

## Frame, rings and time

- **Frame:** request `REF_PLANE=ECLIPTIC` with the default ICRF system. X and Y lie in the plane of Earth's orbit and Z points north of it. ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html))
- **Rings:** put the rings in that X–Y plane, so an object above the rings really is north of Earth's orbit. For a scene where Y is up, use `(x, z, -y)`. This keeps left and right correct.
- **Directions vary widely.** At closest, 20 of 72 objects are more than 30° above or below the plane, from 69° south to 88° north. The prototype keeps them within about 20°.
- **The Moon** is not on a flat ring: this week it is 5.0° south to 1.7° north of the plane and 0.93 to 1.03 LD away. Draw its real position and path, and treat the 1 LD ring as an average distance.
- **Earth** should tilt 23.4°. Its north pole points along `(0, 0.398, 0.917)` in this frame. The prototype draws it upright with an arbitrary rotation. Correct rotation needs the standard sidereal time formula.
- **Time:** set `TIME_TYPE=UT` and Horizons returns rows in UTC. We confirmed a 69.18 s difference from the default (TDB). Ignoring it moves objects by up to 2,900 km. CAD times are always TDB, so subtract 69.18 s from those.
- JPL holds the last known leap second constant for future dates, so read the offset again if a new one is announced.
- With `TIME_TYPE=UT` the response also contains about one stray `Calling TDBMUT…` debug line per row. Read only what is between `$$SOE` and `$$EOE`, and skip lines that start with `Calling`.
- **Light time:** leave it out (`VEC_CORR=NONE`, the default). That gives where the object is at that moment, and it is what matches CAD. Light takes 2 to 4 s from 2026 YP, a shift of 57 to 123 km, and at most 250 s this week, a shift of about 8,000 km. Use light-time corrected values only for where to point a telescope, which Horizons' observer tables already do.

## Uncertain orbits

**What Horizons gives:** adding a letter to `VEC_TABLE` (for example `2a`) returns uncertainty along the path, across it, and perpendicular to both. All 72 objects have it.

**These are 1-sigma values, and CAD's are 3-sigma.** The response says so, and we confirmed it: 3 × the Horizons radial value matches CAD's distance range within 4% for 71 of 72 objects. The exception is 2016 AO9, whose range is as large as its distance.

**Tested** (3-sigma, all three directions combined, largest in the week):

| Size | Objects, of 72 |
| --- | --- |
| Over 0.1 LD | 46 |
| Over 1 LD | 34 |
| Over 10 LD | 21 |
| Along-path part moves the marker over 5 px on the prototype at normal zoom | 31 |

- All 27 objects whose pass time is uncertain by a day or more are uncertain by 5 to 96 LD. **Time uncertainty alone misses 7 more** that exceed 1 LD, including 2021 PF7 (9 LD, only 15 LD away). Use position uncertainty as the test.
- Within 0.2 AU, 7 of 34 exceed 1 LD: 2020 AM, 2023 CS3, 2021 PF7, 2022 AP1, 2021 AM6, 2020 AF2 and 2026 YU1.
- 2026 YP is well known: 2,600 to 5,600 km, under 1 px.
- The uncertainty is often mostly toward or away from Earth, not along the path. A longer dashed line would therefore misstate it.
- **Documented:** the ranges assume random errors and can be too optimistic, especially far from the last observations or after close encounters. ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html))

**Options for showing it**

1. **Every object the same, with the range in the drawer.** Simplest, but a line that could be 40 LD off looks as certain as one good to 14 km.
2. **Two styles.** Solid line and marker when 3-sigma is under 1 LD. Otherwise a fainter or dashed line, a hollow marker, and "Path uncertain: could be up to N LD from here". Cheap and honest. **Recommended first.**
3. **A tube or ellipsoid** sized from the three values. Shows the real extent, but the largest would cover much of the scene, so show it only for the selected object. Our three values lack their correlations, so the shape is approximate. Good later addition.
4. **Leave out uncertain objects.** Hides about half of this week's passes. Not recommended.

A swarm of possible paths would be the most faithful, but needs JPL's covariance data (available from [SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) with `cov`) and our own n-body calculation. Not tested.

## Refetching and data size

- **Documented:** JPL's small-body database updates hourly with new objects and orbits. ([manual](https://ssd.jpl.nasa.gov/horizons/manual.html))
- **Tested:** of this week's 72 orbits, 1 was recalculated in the last day, 4 in the last 3 days and 15 in the last 7. All 15 include observations from 2026. The other extreme: 49 have not changed in over a year.
- **Recommendation (inferred):** check CAD every few hours. Refetch an object from Horizons when its `orbit_id` changes. Refetch everything once a day, when the window moves. That is about 73 requests and 30 s a day, plus a few extra.
- Show the orbit date and our fetch time. New positions replace old ones for recently found objects, and they can move by about as much as the uncertainty above.
- **Size to the browser (tested):** all 72 paths and the Moon, thinned to 1 km, with uncertainties: **57 KB of JSON, 26 KB gzipped**. A fixed 6-hour grid without uncertainties is 122 KB, 56 KB gzipped. The [compact fixture](fixtures/command-center/jpl-horizons-vectors-week-2026-12-26.compact.json) is this real data.

## Not verified

- Comets, objects with more than one name, and objects JPL has no uncertainty for.
- How far a new orbit actually moves an object. JPL serves only the current orbit.
- Horizons' behavior under daily use, or from Cloudflare.
- Frame rate and appearance in a real 3D scene. Pixel figures are calculated.
- Why n-body from the older starting points in Horizons' headers differs by up to 55 km. We left out JPL's 16 perturbing asteroids, which may explain it.
- Closest-point figures assume JPL's best-estimate orbit. For uncertain objects, matching CAD shows consistency, not truth.

## Method

- Curves were tested by keeping every Nth 10-minute row, interpolating, and comparing with all 1,009 rows. Cubic Hermite uses each row's velocity.
- "Straight line" is the prototype's method given the real closest point and velocity.
- Two-body and n-body used the constants on JPL's [astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html) page and planet positions from Horizons.
- Horizons request: `https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND='DES=2026 YP;'&EPHEM_TYPE='VECTORS'&CENTER='500@399'&REF_PLANE='ECLIPTIC'&TIME_TYPE='UT'&OUT_UNITS='KM-S'&VEC_TABLE='2a'&CSV_FORMAT='YES'&START_TIME='2026-12-26 00:00'&STOP_TIME='2027-01-02 00:00'&STEP_SIZE='1h'` (URL-encode the values).

## Fixtures

All in [`fixtures/command-center/`](fixtures/command-center/). Values come from Horizons.

- `jpl-horizons-vectors-week-2026-12-26.compact.json`: 72 objects and the Moon, thinned and rounded to 1 km and 1 mm/s. Uncertainties are multiplied to 3-sigma and interpolated from 3-hour rows.
- `jpl-horizons-vectors-2020-VT4.compact.json`: a very close pass, for testing strong curves. Thinned from 1-minute rows.
- `jpl-horizons-vectors-uncertainty-2026-YP.json`: one complete response, unchanged.

The CAD list used is `jpl-cad-2026-12-26.json` on the [data coverage branch](https://github.com/dan10gc/neo-dashboard/tree/research/command-center-data-coverage/docs/research/fixtures/command-center).

## Results per object

Sorted by closest distance. Errors are the largest in the week, against Horizons. "3σ" is all three directions combined. "Time 3σ" is from CAD (days, then hours:minutes).

| Object | Closest (LD) | Closest (UTC) | Distance vs CAD (km) | 6 h Hermite (m) | Straight line (km) | Turn (°) | Two-body, published (km) | Two-body, restarted Dec 26 (km) | N-body (km) | Position 3σ (km) | Time 3σ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026 YP | 1.41 | 12-27 10:04 | +0.0 | 38 | 111,813 | 11.9 | 576,880 | 180,693 | 0.15 | 5,558 | 00:08 |
| 2026 XO9 | 7.51 | 12-30 05:38 | -0.0 | 1.2 | 10,636 | 0.3 | 10,121 | 5,598 | 0.02 | 57,414 | 00:05 |
| 2026 YD | 13.60 | 12-27 13:56 | -0.0 | 0.4 | 30,327 | 0.7 | 8,951 | 2,512 | 0.00 | 59,859 | 00:11 |
| 2026 XD5 | 14.93 | 12-28 08:18 | +0.0 | 0.2 | 26,669 | 0.7 | 9,084 | 2,158 | 0.01 | 80,032 | 00:01 |
| 2021 PF7 | 15.46 | 12-26 19:17 | -0.1 | 0.2 | 48,949 | 1.2 | 31,444 | 1,935 | 0.23 | 3,460,408 | 18:19 |
| 2024 XH2 | 16.13 | 12-28 06:46 | -0.0 | 0.3 | 29,842 | 1.1 | 25,467 | 1,821 | 0.64 | 529 | < 00:01 |
| 2026 YE1 | 18.67 | 12-26 04:48 | -0.0 | 0.3 | 90,690 | 3.5 | 50,674 | 1,400 | 0.15 | 37,170 | 00:05 |
| 2026 YS1 | 19.13 | 12-29 08:34 | -0.0 | 0.2 | 18,924 | 0.4 | 3,172 | 1,242 | 0.00 | 100,061 | 00:08 |
| 2026 WE1 | 20.45 | 12-30 07:59 | -0.0 | 0.3 | 27,771 | 1.9 | 25,525 | 1,149 | 0.53 | 4,748 | < 00:01 |
| 5693 | 20.65 | 12-30 10:19 | +0.2 | 0.8 | 29,228 | 0.7 | 8,562 | 912 | 0.29 | 14 | < 00:01 |
| 2026 YQ1 | 21.78 | 12-31 14:01 | -0.0 | 0.1 | 66,259 | 1.5 | 24,810 | 974 | 0.16 | 70,978 | 00:01 |
| 2026 XK3 | 28.25 | 12-27 04:27 | +0.0 | 0.3 | 97,424 | 7.7 | 45,126 | 636 | 0.17 | 15,498 | 00:06 |
| 2023 XC8 | 29.80 | 12-30 23:42 | +0.0 | 0.3 | 73,011 | 4.7 | 24,638 | 555 | 0.53 | 52 | < 00:01 |
| 2026 YJ | 30.13 | 12-27 09:16 | -0.0 | 0.7 | 55,943 | 1.0 | 1,898 | 524 | 0.01 | 234,377 | 00:01 |
| 2026 XM9 | 31.02 | 12-29 18:28 | -0.0 | 0.6 | 26,973 | 1.0 | 1,847 | 479 | 0.11 | 195,073 | 00:01 |
| 2024 AV2 | 31.83 | 12-31 14:24 | +0.0 | 0.4 | 63,832 | 2.8 | 42,936 | 467 | 0.05 | 110 | < 00:01 |
| 2022 YR2 | 38.92 | 12-28 00:52 | -0.0 | 0.4 | 97,052 | 1.5 | 7,502 | 322 | 0.05 | 356 | < 00:01 |
| 2026 YR1 | 40.33 | 12-26 01:16 | -0.0 | 0.3 | 180,714 | 3.0 | 1,176 | 299 | 0.00 | 267,554 | 01:08 |
| 2022 AP1 | 40.47 | 12-31 13:45 | -0.0 | 0.6 | 114,386 | 0.5 | 16,531 | 286 | 0.11 | 3,161,186 | 03:42 |
| 2026 MF2 | 41.79 | 12-26 20:16 | +0.0 | 0.4 | 223,610 | 16.3 | 140,896 | 278 | 0.06 | 111,939 | 01:34 |
| 2008 BX2 | 43.18 | 01-01 14:32 | -0.1 | 0.5 | 138,563 | 1.5 | 23,938 | 252 | 0.02 | 2,880 | < 00:01 |
| 2020 AF2 | 44.81 | 12-27 23:35 | -0.2 | 0.3 | 66,660 | 2.9 | 48,353 | 260 | 0.12 | 1,680,293 | 08:39 |
| 2015 XN | 45.93 | 12-26 13:23 | -0.1 | 0.3 | 168,051 | 4.4 | 26,594 | 250 | 0.15 | 77 | < 00:01 |
| 2026 YU1 | 46.28 | 12-27 09:01 | +0.0 | 0.3 | 100,880 | 1.8 | 762 | 211 | 0.00 | 440,618 | 00:36 |
| 2026 XZ6 | 46.57 | 12-28 11:48 | -0.0 | 0.1 | 62,449 | 3.2 | 19,103 | 243 | 0.10 | 127,023 | 00:06 |
| 2026 VX3 | 60.38 | 12-26 16:26 | +0.0 | 0.3 | 153,215 | 2.7 | 16,839 | 124 | 0.13 | 3,382 | < 00:01 |
| 2021 AM6 | 60.57 | 12-31 00:03 | -0.1 | 0.4 | 106,906 | 2.7 | 12,612 | 142 | 0.04 | 1,744,216 | 04:53 |
| 393569 | 65.30 | 12-27 15:51 | +0.1 | 0.6 | 138,363 | 3.8 | 20,456 | 111 | 0.29 | 131 | < 00:01 |
| 2020 AM | 66.15 | 12-28 11:35 | +0.2 | 0.2 | 116,455 | 16.8 | 19,662 | 113 | 0.20 | 17,120,773 | 3d 22:06 |
| 2018 YC2 | 66.30 | 12-28 05:04 | -0.2 | 2.4 | 98,404 | 0.7 | 79,026 | 113 | 0.46 | 449 | < 00:01 |
| 2004 XO29 | 73.95 | 01-01 04:15 | +0.2 | 0.8 | 173,032 | 1.5 | 14,950 | 79 | 0.36 | 377 | < 00:01 |
| 2001 YO2 | 74.51 | 12-27 14:17 | +0.0 | 0.6 | 160,930 | 0.5 | 16,525 | 101 | 0.24 | 739 | < 00:01 |
| 2009 DT10 | 75.65 | 12-26 20:59 | +0.1 | 1.3 | 439,388 | 8.1 | 3,112 | 74 | 0.91 | 924 | 00:01 |
| 2023 CS3 | 76.88 | 12-30 16:51 | -0.2 | 0.2 | 106,175 | 3.0 | 15,581 | 71 | 0.43 | 8,572,566 | 3d 21:03 |
| 2023 XJ13 | 84.76 | 12-28 05:02 | +0.0 | 0.4 | 159,285 | 2.5 | 599,505 | 51 | 7.42 | 9,860,526 | 1d 07:59 |
| 2018 YV | 91.69 | 12-26 15:25 | -1.6 | 0.3 | 276,501 | 2.3 | 11,245 | 73 | 3.29 | 227 | < 00:01 |
| 2016 AO9 | 93.18 | 12-31 01:47 | -0.2 | 0.6 | 139,525 | 2.0 | 280,831 | 65 | 9.33 | 36,997,193 | 6d 13:09 |
| 2019 AX11 | 97.09 | 12-27 15:47 | +0.0 | 0.5 | 177,150 | 2.9 | 1,116,224 | 61 | 2.72 | 18,150,235 | 2d 06:22 |
| 2013 UG1 | 110.00 | 12-26 22:29 | +0.0 | 0.7 | 318,166 | 2.8 | 10,326 | 33 | 0.16 | 395 | < 00:01 |
| 2023 KQ | 111.34 | 12-30 11:22 | +0.0 | 1.3 | 411,800 | 16.0 | 9,658 | 36 | 0.03 | 1,849,216 | 1d 12:02 |
| 2016 QZ1 | 112.36 | 12-26 21:59 | +0.1 | 1.8 | 720,614 | 13.6 | 13,460 | 29 | 0.24 | 11,125,233 | 8d 08:38 |
| 2004 EU22 | 114.38 | 12-29 23:49 | -0.2 | 0.2 | 107,839 | 5.6 | 15,584 | 26 | 0.46 | 118 | < 00:01 |
| 2016 AG65 | 114.42 | 12-30 14:24 | -1.6 | 0.1 | 168,126 | 19.0 | 13,148 | 53 | 1.41 | 6,536,705 | 7d 15:03 |
| 2021 UV3 | 117.27 | 12-29 02:05 | +0.2 | 0.3 | 102,072 | 4.8 | 7,531 | 46 | 0.30 | 16,534,395 | 8d 07:16 |
| 2015 NG13 | 123.38 | 12-31 21:46 | -0.0 | 1.5 | 920,834 | 23.6 | 22,071 | 32 | 0.04 | 7,769,461 | 5d 04:13 |
| 2007 YN56 | 123.42 | 01-01 06:19 | -0.1 | 0.5 | 304,980 | 3.4 | 6,837 | 39 | 0.03 | 9,908,206 | 2d 10:35 |
| 2015 UG51 | 126.81 | 12-27 00:50 | +0.0 | 0.2 | 353,222 | 12.0 | 30,266 | 40 | 0.22 | 4,829,908 | 4d 12:32 |
| 2021 XA1 | 131.16 | 12-27 08:33 | -0.0 | 0.5 | 339,938 | 3.4 | 1,701,866 | 13 | 0.11 | 8,624,403 | 1d 21:42 |
| 163454 | 132.83 | 01-01 17:09 | -0.0 | 0.5 | 528,832 | 3.6 | 14,155 | 30 | 0.11 | 444 | < 00:01 |
| 2022 BB5 | 137.11 | 12-30 00:34 | -0.0 | 0.2 | 148,525 | 9.6 | 12,484 | 40 | 0.21 | 2,936,240 | 2d 12:51 |
| 2020 GK | 138.03 | 01-01 08:37 | -0.1 | 0.2 | 327,167 | 5.1 | 13,524 | 17 | 0.33 | 5,154,285 | 1d 21:22 |
| 2017 DB | 139.70 | 12-31 08:51 | -0.3 | 0.2 | 288,090 | 12.3 | 11,685 | 39 | 0.42 | 3,283,725 | 3d 07:57 |
| 2017 EH1 | 141.91 | 01-01 09:53 | -0.0 | 3.2 | 1,089,897 | 12.7 | 11,950 | 24 | 0.01 | 303 | < 00:01 |
| 2020 NS | 144.42 | 12-28 22:28 | +0.0 | 0.2 | 166,899 | 4.4 | 60,249 | 36 | 0.12 | 2,373 | 00:01 |
| 613397 | 144.88 | 01-01 02:01 | -0.1 | 2.9 | 1,026,803 | 16.3 | 13,627 | 25 | 0.90 | 727 | < 00:01 |
| 2015 PP291 | 145.22 | 12-28 14:52 | +1.3 | 4.6 | 456,673 | 6.4 | 22,761 | 24 | 3.73 | 5,079 | 00:04 |
| 2019 AJ8 | 145.30 | 01-01 15:28 | +0.0 | 0.2 | 387,688 | 4.6 | 16,346 | 36 | 0.16 | 6,850,684 | 1d 11:50 |
| 2023 MB4 | 147.65 | 12-28 00:42 | +0.0 | 0.2 | 266,207 | 11.2 | 11,481 | 36 | 0.10 | 3,036,043 | 1d 21:05 |
| 2021 BV1 | 153.95 | 01-01 06:54 | -0.0 | 0.7 | 403,577 | 2.7 | 13,005 | 16 | 0.26 | 21,303,445 | 5d 03:23 |
| 2021 KM | 156.63 | 12-28 02:20 | +0.0 | 3.8 | 982,969 | 25.9 | 25,407 | 22 | 0.06 | 3,022,999 | 1d 10:45 |
| 2021 XM3 | 158.32 | 12-30 13:32 | +0.1 | 0.2 | 189,689 | 5.3 | 12,440 | 28 | 0.14 | 8,747,174 | 2d 16:00 |
| 2017 TH2 | 161.18 | 12-29 06:09 | +0.0 | 0.3 | 157,543 | 14.0 | 39,578 | 23 | 0.10 | 8,907,096 | 7d 04:12 |
| 2021 TH1 | 162.06 | 12-27 21:06 | -0.0 | 0.2 | 302,471 | 12.9 | 15,814 | 29 | 0.21 | 3,825,292 | 2d 20:52 |
| 2020 SS3 | 172.64 | 12-31 22:52 | +0.0 | 4.1 | 1,476,531 | 24.9 | 9,816 | 19 | 0.10 | 13,697,634 | 7d 02:08 |
| 2008 FS6 | 176.24 | 12-28 22:12 | -0.1 | 0.2 | 199,020 | 16.2 | 10,925 | 30 | 0.47 | 940 | < 00:01 |
| 2014 UN114 | 178.24 | 12-31 10:27 | +0.3 | 0.2 | 342,054 | 5.6 | 24,995 | 23 | 0.09 | 243,767 | 01:31 |
| 2015 YT | 178.45 | 12-26 04:42 | -0.1 | 0.4 | 523,970 | 4.6 | 15,827 | 22 | 0.10 | 2,850,416 | 18:15 |
| 2022 KA | 181.11 | 01-01 05:15 | -0.1 | 0.5 | 455,932 | 4.5 | 9,526 | 21 | 0.11 | 2,953,073 | 18:26 |
| 2019 KG2 | 185.75 | 12-29 11:36 | -0.1 | 0.4 | 149,245 | 4.6 | 7,654 | 20 | 0.03 | 53,292 | 00:20 |
| 2021 FP2 | 187.18 | 12-30 03:34 | -0.0 | 0.2 | 214,721 | 12.2 | 9,502 | 27 | 0.12 | 5,213,464 | 3d 09:17 |
| 2009 SW171 | 190.76 | 12-28 01:22 | -0.2 | 0.2 | 306,188 | 14.0 | 14,976 | 22 | 0.73 | 14,436,703 | 9d 09:26 |
| 2022 AV5 | 191.13 | 12-27 01:51 | +0.0 | 0.4 | 462,103 | 3.7 | 2,359,796 | 28 | 1.72 | 18,564,640 | 4d 06:32 |
