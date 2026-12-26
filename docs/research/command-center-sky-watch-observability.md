# Sky Watch: can JPL list visible asteroids for any location?

Research for [#146](https://github.com/dan10gc/neo-dashboard/issues/146), part of the [command center map](https://github.com/dan10gc/neo-dashboard/issues/144). Checked 26 December 2026 against API version 1.0.

## Answer

**Yes for almost any location, but don't call it once per visitor.** JPL's small-body observability API ("sbwobs") accepts any latitude and longitude and returns the near-Earth asteroids above the horizon after dark that night.

Four things shape how we can use it:

1. **It allows 20 requests per 5 minutes, one at a time.** About 1 in 6 of our requests also failed with a 502. A visitor should never wait on a live call.
2. **It mostly lists other asteroids, not this week's passes.** Of the 72 passes in JPL's list for the week, one (5693) is within reach of a typical amateur telescope.
3. **Two behaviours differ from the docs.** The date picks a night by a rule the docs don't describe, and the default minimum elevation is 0°, not 30°.
4. **It needs full astronomical darkness.** London in June gets an empty list and "Never gets dark".

**Recommendation:** fetch asteroid data on a schedule for no particular visitor, and work out each visitor's sky in the browser. Their location then never leaves the device, which is what the Sky Watch card promises today. See [Options](#options).

"Verified" below means seen in a real response. "Inferred" means reasoned from those responses.

## Giving a location

`GET https://ssd-api.jpl.nasa.gov/sbwobs.api` takes one of three forms ([docs][sbwobs]):

| Form | Parameters | Status |
| --- | --- | --- |
| Coordinates | `lat`, `lon` (east is positive), optional `alt` in **km**, default 0 | Verified |
| Observatory code | `mpc-code`, for example `673` for Table Mountain | Verified |
| Parallax constants | `lon`, `dxy`, `dz` | Documented, not tested |

The centre of the Earth is not accepted: `mpc-code=500` returns a 400, "Topocentric location required" (verified).

Send `optical=true` explicitly. The docs call it the default, but without it our responses left out `obs_night`, the block with sunset, darkness and Moon times (verified).

## Which night you get

The docs say `obs-time` can be any time when the Sun is down, and that the night runs from the sunset before it to the sunrise after it ([docs][sbwobs]). That is not what happens. Denver at 12:00 UTC on 26 December was still dark, but the API returned the following night.

What we saw (verified, all times UTC):

| Place | `obs-time` | Middle of the night returned |
| --- | --- | --- |
| Denver (105° W) | 26 Dec 00:00 and 11:59 | 26 Dec 06:58 |
| Denver | 26 Dec 12:00, 12:01 and 19:00; 27 Dec 00:00 | 27 Dec 06:59 |
| Sydney (151° E) | 26 Dec 00:00, 06:00 and 11:59 | **25 Dec** 13:53 |
| Sydney | 26 Dec 12:00; 27 Dec 00:00 | 26 Dec 13:54 |
| Tokyo (140° E) | 26 Dec 00:00 | **25 Dec** 14:39 |
| Tokyo | 26 Dec 12:00 | 26 Dec 14:40 |
| Santiago (71° W) | 27 Dec 04:00 | 27 Dec 04:42 |
| London (0°) | 27 Dec 00:00 | 26 Dec 23:59 |
| Auckland (175° E) | 27 Dec 00:00 | 26 Dec 12:19 |
| Kiritimati (157° W, clock UTC+14) | 27 Dec 00:00 | 27 Dec 10:28 |

**The rule that fits every row (inferred):** the API rounds `obs-time` to the nearest 00:00 UTC, then uses the night around local solar midnight for that date. The switch is always at 12:00 UTC, wherever you are.

So sending today's UTC date is wrong in Sydney and Tokyo: it returns last night.

**What to send:** the UTC calendar date of `now + longitude / 15 hours + 12 hours`, with no time. This gives tonight from solar noon, and keeps the current night until the next solar noon. It uses longitude, not the clock's time zone, so places like Kiritimati also work. The formula is inferred from the table, so test it against these rows.

Then check that `sun_set` and `sun_rise` in the response bracket the night you wanted. Show times in the visitor's time zone, with the date.

Future dates work: 2 January and June 2027 both returned results (verified).

## Filters

| Filter | Parameter | Notes |
| --- | --- | --- |
| Near-Earth asteroids | `sb-group=neo`, `sb-kind=a` | `sb-group=pha` is also [documented][filter] |
| Brightness | `vmag-max=16` | Lower is brighter. We always sent `mag-required=true` with it |
| Height above horizon | `elev-min` | **Always send it.** See below |
| Distance now | `dist-max` in AU | Verified with 0.5 |
| Minimum time visible | `time-min` in minutes | Documented, not tested |
| Number of results | `maxoutput` with `output-sort` | A 400 if `output-sort` is missing |

The [documented filter fields][filter] have no designation or name, so we can't ask for only this week's asteroids. We would have to filter the results ourselves.

**The default elevation is 0°, not the documented 30°** (verified). For Denver, leaving `elev-min` out gave the same results as `elev-min=0`. Asteroid 5693 "rose" at 09:20 UTC in both, and [JPL Horizons][horizons] put it at 0.7° above the horizon at that minute. With `elev-min=30` it rose at 12:24 and was visible for 17 minutes instead of 3 hours 20.

An object 1° up is not realistically observable, so we need to choose a limit.

## What comes back

One row per asteroid: designation, full name, rise, transit and set times, maximum time observable, right ascension, declination, magnitude, distance from the Sun and from the observer, angle from the Sun and from the Moon, and galactic latitude.

Things to handle (from the [docs][sbwobs] unless marked):

- Rise, transit and set are `hh:mm` UTC **with no date**. We have to work out the date.
- "Rise" and "set" mean crossing `elev-min`, not the horizon.
- A `*` means the event happens when it isn't dark. `...` means it stays up all night.
- Every value is a string, including counts and magnitudes (verified).
- Position is one snapshot. For 5693 it matched Horizons within about 10 minutes of the middle of the night (verified for one object).
- There is no direction or altitude, so "look south, 45° up" is not available (verified).

`obs_night` gives sunset, sunrise, three kinds of twilight, the dark window, and Moon rise, set and transit with a phase value.

## Nothing visible, and nights that never get dark

All of these return HTTP 200 (verified):

| Case | Example | Response |
| --- | --- | --- |
| Nothing matches | Denver, magnitude 6 | `data: []`, `total_objects: "0"`, normal `obs_night` |
| Sun never sets | 78° S, December | `data: []`, `total_objects: ""`, times are `"Never gets dark"` |
| Twilight all night | **London and Stockholm, 21 June** | Same as above |
| Sun never rises | Tromsø and Svalbard, December | Results, with `sun_set: "never"` and a normal dark window |
| Moon doesn't rise or set | Svalbard | `moon_rise: "next/previous night"` |

The London case matters most. The Sun sets there in June, but `sun_set` still says "Never gets dark" and the list is empty. Bright objects can be seen in deep twilight, so the empty list is stricter than reality (inferred). Parse times defensively, and give "it doesn't get fully dark" its own message, separate from "nothing visible".

## Errors

| Status | Cause | Checked |
| --- | --- | --- |
| 400 | Missing or invalid location or date, unknown parameter, `maxoutput` without a sort | Verified |
| 429 | Over the rate limit | Verified, **not in the docs** |
| 502 | Unknown, and a retry worked within three attempts | Verified, not in the docs. 12 of 72 requests that weren't rate-limited |
| 500, 503 | Database down, overload or maintenance | Documented only |

In 400 responses `code` is sometimes a number and sometimes a string, so use the HTTP status.

## Limits and terms

- **"20 requests per 5 minutes"** for `/sbwobs.api`, quoted from the 429 body. That is at most 5,760 a day.
- [JPL's fair use policy][policy] also requires one request at a time, caching where practical, and backing off on errors.
- Automated apps must send a `User-Agent` with product name, version and **contact information**. We need an address to use.
- The APIs can't be embedded in a website, so calls must come from our server.
- There is no guarantee of availability.

## Speed and size

From 40 successful responses we logged:

- Typical time was about 1 second. Two were much slower: 14 and **40 seconds**. Allow for that in timeouts.
- Magnitude 16 or brighter: about 5 rows, 2 KB.
- Magnitude 18 or brighter: about 50 rows, 9 KB.
- No brightness limit: 34,512 rows, **5.3 MB**. Always set a limit.

## How many of this week's passes it covers

Denver, night of 26 December, matched by designation against JPL's 72 passes within 0.5 AU from 26 December to 1 January:

| Brightness | All near-Earth asteroids | This week's passes | This week's, at least 30° up |
| --- | --- | --- | --- |
| 16 or brighter | 5 | 1 | 1 |
| 18 or brighter | 49 | 1 | 1 |
| 20 or brighter | 344 | 9 | 7 |
| 22 or brighter | 1,641 | 24 | 19 |
| Any | 34,512 | 62 | 51 |

Sydney was similar: 1 of 72 at magnitude 18, and 57 at any brightness. Against NeoWs's shorter list (37 different objects), Denver covered 32 at any brightness, and again 1 at magnitude 18.

That one is **5693 (1993 EA)**. It brightens from magnitude 15.1 on 26 December to 12.6 by the night of 1 January, which moves it from the app's 12-inch telescope group to its 8-inch group. On two later nights we sampled (29 and 30 December) and on 1 January, no other pass was brighter than 19.7.

So "observable tonight" and "passing this week" are nearly separate lists. The other bright objects, such as 1980 Tezcatlipoca and 1627 Ivar, aren't in this week's passes, so selecting them can't open an asteroid in the scene.

## Rounding a location

Denver, 49 asteroids at magnitude 18:

| Location sent | Same asteroids? | Largest change in any time |
| --- | --- | --- |
| Exact city coordinates, with altitude | Yes | 1 minute |
| 0.1° (baseline) | - | - |
| Nearest whole degree of latitude | Yes | 4 minutes |
| 5° of longitude away | Yes | 24 minutes |

**If we do send a location, round to whole degrees.** That is a cell up to about 111 km across. Rounding moves longitude by at most 0.5°, or 2 minutes of sky rotation (inferred). Expect larger changes near the poles, and for objects that only just clear the limit.

Round in the browser, before the request, so the exact position never reaches our server or its logs. A cache key would be rounded latitude, longitude and night.

Even so, there are 64,800 whole-degree cells. The limit allows 5,760 requests a day, so this only works while visitors share few cells.

## Options

| Option | JPL requests | Location | Tradeoff |
| --- | --- | --- | --- |
| **A. Shared list, sky worked out in the browser (recommended)** | A few a day | Stays in the browser | We write and test the rise and set calculation |
| B. Rounded location through our API, cached per cell and night | One per new cell per night | Rounded position leaves the browser | First visitor in a cell can wait up to 40 seconds or fail. Bursts hit the limit |
| C. One fixed observatory for everyone, as in the prototype | One a day | Not used | Wrong for most visitors |

**How A could work (inferred, needs a prototype).** Get a candidate list from sbwobs once a day at a point on the equator, and add each candidate's position over the night. The browser turns position, latitude, longitude and time into altitude and direction. The app already includes `astronomy-engine`, which does this step.

Evidence for the equator idea: one request at 0°, 0° returned 52 asteroids at magnitude 18. It held every magnitude 16 result for London, Tromsø, Santiago, Auckland and Kiritimati, and 48 of 49 magnitude 18 results for Denver. For Sydney it missed 4 of 43 (Sydney's night was about 10 hours earlier). Adding a mid-latitude point in each hemisphere should close most of the gap.

One position per day is not enough for fast objects: 5693 moved 5.5° between the Sydney and Denver nights, 17 hours apart, against a median of 0.6°. They need positions through the night from Horizons.

Option A also gives direction and altitude, and can use a gentler twilight limit in northern summers. sbwobs gives neither.

## What the app still has to work out

| Need | From sbwobs? |
| --- | --- |
| Which night to ask for, and dates for `hh:mm` times | No |
| Equipment needed | No, only magnitude. The app has `equipment-matcher.ts` |
| Moon rise, set and angle to each asteroid | Yes |
| Moon phase name and "conditions" | No. The phase value looks like the lit fraction (inferred), with no waxing or waning. The app has `suncalc` |
| Altitude and direction at a given time | No |
| Best time to look | Partly: transit time and the dark window |
| Weather, light pollution, local obstructions | No |
| Potentially hazardous label | Not in the rows. A second request with `sb-group=pha`, or our own data, would supply it |

## Not verified

- Whether the rate limit is per IP address, per app or something else. This matters on Cloudflare, where outgoing addresses may be shared. Several research scripts were using JPL from one address when we hit it.
- What causes the 502s, and how often they happen outside this one session.
- What headers come with a 429, such as `Retry-After`. Our script kept only bodies.
- Whether the rounding results hold at high latitudes or for objects closer than 5693 (0.06 AU).
- Option A end to end.

## Questions this raises

1. Should Sky Watch show everything observable tonight, only this week's passes, or both with this week's marked?
2. What brightness and elevation limits count as "observable"? A starting point is magnitude 16 and 20° or higher.
3. If a location is ever sent to our API, the card's "Your location stays in this browser" has to change. Is that acceptable?
4. What contact address goes in the `User-Agent`?

## Samples

In [`fixtures/command-center/`](fixtures/command-center/). Bodies are complete and only reformatted.

- `sbwobs-denver-2026-12-26-night.json` and `sbwobs-sydney-2026-12-26-night.json`: `obs-time=2026-12-27`, magnitude 16
- `sbwobs-empty.json`: nothing matches
- `sbwobs-london-june-never-dark.json`: no astronomical darkness
- `sbwobs-tromso-sun-never-rises.json`: polar night
- `sbwobs-errors.json`: seven 400s and the 429, each with its query

[sbwobs]: https://ssd-api.jpl.nasa.gov/doc/sbwobs.html
[filter]: https://ssd-api.jpl.nasa.gov/doc/sbdb_filter.html
[policy]: https://ssd-api.jpl.nasa.gov/
[horizons]: https://ssd.jpl.nasa.gov/api/horizons.api
