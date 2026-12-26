# Matching NeoWs and JPL records

For [#152](https://github.com/dan10gc/neo-dashboard/issues/152). Checked 2026-12-26. Builds on the [data coverage research](https://github.com/dan10gc/neo-dashboard/blob/research/command-center-data-coverage/docs/research/command-center-data-coverage.md) (#145) and its [fixtures](https://github.com/dan10gc/neo-dashboard/tree/research/command-center-data-coverage/docs/research/fixtures/command-center).

Labels: **Tested** = seen in a real response. **Documented** = stated by the source. **Inferred** = our conclusion. New evidence is in [jpl-matching-evidence.trimmed.json](fixtures/command-center/jpl-matching-evidence.trimmed.json) ("evidence file").

## Answer

1. **No NeoWs join is needed if the pass list stops at 0.2 AU (about 78 LD).** Every field comes from JPL.
2. **JPL's pass list (CAD) is not complete beyond 0.2 AU.** Six of the seven objects "missing from JPL" really do pass Earth this week. NeoWs is right about them and CAD leaves them out. The seventh is a NeoWs duplicate.
3. **If a join is ever needed, use JPL's own ID list, not arithmetic.** SBDB returns an object's old IDs in `spkid_alt`, including the `3xxxxxx` IDs NeoWs uses.
4. **Within JPL, join on `des`, the primary designation.** It is the only object ID that CAD returns. It is not permanent, so URLs must redirect when it changes.

## 1. What does only NeoWs add?

Only some passes between 0.2 and 0.5 AU, and not reliably. It adds no field that JPL lacks (#145).

- **Tested:** of NeoWs's 42 entries within 0.2 AU in the three saved weeks, 41 match a CAD pass. The other is a duplicate of 2016 VO1, which is also listed under its new number.
- **Tested:** NeoWs returned no passes for any of the 133 passes by objects whose ID starts with `54` (#145). CAD has no passes beyond 0.2 AU for objects found in 2025 or 2026 (below). So **even both sources together miss recent discoveries beyond 0.2 AU.**

### The 0.2 AU limit in CAD

One request for all passes within 0.5 AU from 2024 to 2026 returned 18,142. **Tested:**

| Object | Passes within 0.2 AU | Passes 0.2 to 0.5 AU | Farthest |
| --- | --- | --- | --- |
| Found in 2022 or 2023, unnumbered | 749 | 1,415 | 0.49988 AU |
| Found in 2024, unnumbered | 2,866 | 728 | 0.49949 AU |
| Found in 2025 or 2026, unnumbered | **5,880** | **0** | **0.19999 AU** |

- The last designations with a pass beyond 0.2 AU start `2024 V`, meaning early November 2024.
- The six objects below were also last updated in November or December 2026, although they were found between 2010 and 2019.
- **Inferred:** since about November 2024, each time JPL computes an orbit it stores passes only out to 0.2 AU. Older orbits keep their wider list until their next update. So the gap grows, and objects being observed right now are the likeliest to drop out.
- **Not documented.** The [CAD docs](https://ssd-api.jpl.nasa.gov/doc/cad.html) don't mention a 0.2 AU limit. The [SBDB docs](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) give a different rule: passes are left out if the 3-sigma uncertainty is over 10 days or 0.1 AU. That second rule applies at any distance, so a very uncertain close pass can be missing too.

**Recommendation:** stop the list at 0.2 AU. That is 34 passes this week, close to the 40 the design assumes. The tradeoff is losing the 38 farther passes in this week's 0.5 AU list, which was incomplete anyway. The `pha=true` list has the same gap beyond 0.2 AU.

## 2. The seven objects missing from JPL's list

**Tested:** Horizons calculates positions from the current orbit and doesn't use the CAD list. Distances are the smallest at 6-hour steps, so they can be slightly above the true minimum.

| NeoWs entry | NeoWs pass (AU) | Horizons closest (AU) | CAD passes 2025 to 2029 within 1 AU | Reason |
| --- | --- | --- | --- | --- |
| 2013 FZ7 | Jan 1 13:52, 0.23093 | Jan 1 12:00, 0.23093 | 0 | Beyond 0.2 AU |
| 2015 XV169 | Jan 1 16:47, 0.45591 | Jan 1 18:00, 0.45104 | 0 | Beyond 0.2 AU |
| 2019 WR6 | Jan 1 17:36, 0.44755 | Jan 1 18:00, 0.44777 | 0 | Beyond 0.2 AU |
| 2010 BB3 | Dec 27 21:55, 0.38656 | Dec 28 00:00, 0.38656 | 0 | Beyond 0.2 AU; also now numbered 744852 |
| 2012 UE34 | Dec 27 16:13, 0.24778 | Dec 27 18:00, 0.24778 | 0 | Beyond 0.2 AU |
| 2019 UT9 | Dec 28 19:49, 0.26322 | Dec 28 18:00, 0.26323 | 0 | Beyond 0.2 AU |
| 2006 FE (`3328554`) | Jan 1 02:03, 0.37227 | Not requested | In CAD as 613397 | NeoWs duplicate |

- **Proven:** the first six passes are real, and CAD has none of them under any ID tried. None of the six is a PHA.
- **Proven:** the uncertainty rule isn't the reason. All six have well-known orbits (condition code 0 or 1).
- **Proven:** 2006 FE is one object. SBDB gives ID `20613397` and lists `3328554` as an old one. NeoWs returns it twice, as `3328554` and `2613397`.
- **Inferred:** the 0.2 AU limit is the cause. It fits every case we have, but JPL doesn't document it.
- **Correction to #145:** it called NeoWs's 2012 UE34 pass out of date because CAD had none. The pass is real.

The two other saved weeks fit the same pattern: 11 more NeoWs entries have no match. Three are duplicates of numbered objects (2002 UK11, 2016 VO1, 2014 LU14). The other eight are all beyond 0.2 AU, the nearest at 0.20999.

### 2015 XN

- **Proven:** JPL is right by its current orbit. CAD says Dec 26 13:24 at 0.11802 AU. Horizons agrees: 0.11802 AU at Dec 26 12:00, and already moving away by Dec 28. NeoWs says Dec 28 00:45 at 0.13121 AU.
- **Proven:** JPL updated this orbit on 2026-12-17, with observations to Dec 16. CAD's time uncertainty is under a minute, so uncertainty doesn't explain a 35-hour gap.
- **Inferred:** NeoWs still has a pass calculated from an older orbit. The smaller difference for 2015 XV169 fits this too. We couldn't check NeoWs's record because its demo key had run out.

## 3. If a join is needed

Rules, in order:

1. Ask SBDB for the NeoWs ID: `sbdb.api?spk=<NeoWs id>&alt-des=1&alt-spk=1`. Use the `spkid` and `des` it returns.
2. Merge NeoWs entries that resolve to the same `spkid`.
3. Match passes by object, then nearest time. Don't require equal times: 2015 XN differs by 35 hours.
4. Where the two disagree, use JPL.

Tested on each kind of object:

| Kind | Example | Result |
| --- | --- | --- |
| Numbered | NeoWs `2099942` | SBDB, CAD and Horizons all return 99942 |
| Named | 99942 Apophis, 622577 Miorita | Match on number or provisional designation; the name isn't needed |
| Provisional | 2013 FZ7, NeoWs `3633050` | SBDB and Horizons return it; current ID `50633073` |
| Newly numbered | 2010 BB3, NeoWs `3486476` | SBDB and Horizons return 744852. NeoWs still shows it unnumbered |
| Newly numbered, `54` ID | 2022 DC5, `54249326` | SBDB and Horizons return 895813, new ID `20895813` |
| Found more than once | 2015 FE344 | SBDB and Horizons return 720716 (2002 GU191), with three old designations' IDs in `spkid_alt` |

### Are the ID offsets safe?

Fine as a quick check, not as the rule.

- `3xxxxxx` + 47,000,023 **works in every case tested**. It also matches the old and new ID pairs that JPL itself lists in `spkid_alt`, such as `3486476` and `50486499`. JPL doesn't document the number.
- **It breaks when an object is numbered.** `3328554` + 47,000,023 gives `50328577`, but the current ID is `20613397`. The sum gives an old ID, not a wrong object.
- `2xxxxxx` + 18,000,000 is the same number under a longer prefix: `2000000 + n` became `20000000 + n`. `2099942` works as an input, but isn't listed in `spkid_alt`.
- `54` IDs are the same in both sources only until the object is numbered.
- **Don't match on text names.** They change on numbering and naming, and miss the duplicates.

## 4. Which JPL identifier to use

| API | Returns | Accepts |
| --- | --- | --- |
| CAD | `des`, `fullname`. **No SPK-ID** | `des` or `spk`, old or new |
| SBDB | `des`, `spkid`, and old ones on request | `des`, `spk`, `sstr`, old or new |
| Horizons | Name, and a record number | `DES=<designation or SPK-ID>;`, old or new |
| Observability (sbwobs) | `Designation` and full name, such as `5693` | Not a lookup by object |

"Old or new" is **tested**: old IDs and designations return the current record in CAD (2006 FE, Apophis), SBDB and Horizons.

- **Nothing here is permanent.** When 2010 BB3 was numbered, `des` went from `2010 BB3` to `744852` and `spkid` from `50486499` to `20744852`.
- **Don't store Horizons's `Rec #`.** It isn't the SPK-ID (2013 FZ7 is `50100754` there, `50633073` in SBDB). The [manual](https://ssd.jpl.nasa.gov/horizons/manual.html) says it is "not necessarily permanent".

**Recommended keys**

- **Object, within one refresh:** `des`. CAD, SBDB and sbwobs all return the same form, and Horizons accepts it.
- **Saved data:** replace the whole weekly snapshot on each refresh instead of merging into the old one. Renamed objects then need no special handling.
- **Pass:** `des` + `jd`. An object can pass more than once in the stored data, although none did within 7 days in 2024 to 2026.
- **Positions:** `des` + `orbit_id`. CAD's `orbit_id` matched Horizons's `JPL#` for 2015 XN (30). When it changes, fetch the path again. If the two differ in one refresh, the pass and the drawn path come from different orbits.
- **Shareable URL:** the designation, such as `/asteroid/2026-YP` or `/asteroid/5693`. If it isn't in the current list, ask SBDB with `des=` and redirect to the `des` it returns. Old links then keep working after numbering, naming or merging. An SPK-ID in the URL would redirect the same way but is harder to read.

**Inferred:** old IDs will keep working. JPL does this today for every case tested, but we found no promise of it.

## Not verified

- JPL's reason or start date for the 0.2 AU limit, or whether it is deliberate.
- How many passes CAD misses beyond 0.2 AU this week. At least six; new discoveries are in neither source.
- Whether anything within 0.2 AU is missing because of the uncertainty rule.
- Why NeoWs keeps duplicates and old passes.
- CAD lookup by a designation that was merged into another object, such as 2015 FE344.

## Requests

One JPL request at a time. Many needed a retry after a 502.

- Identity: `sbdb.api?des=…&alt-des=1&alt-spk=1&ca-data=1&ca-body=Earth`, and `spk=` or `sstr=` for the old-ID tests.
- Passes per object: `cad.api?date-min=2025-01-01&date-max=2029-12-31&dist-max=1&des=…`
- 0.2 AU test: `cad.api?date-min=2024-01-01&date-max=2026-12-31&dist-max=0.5`
- Distances: Horizons `EPHEM_TYPE=VECTORS`, `CENTER='500@399'`, `VEC_TABLE='6'`, 6-hour steps, 2026-10-01 to 2027-06-01.
