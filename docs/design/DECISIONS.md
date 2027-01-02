# NEO Monitor redesign: design decisions

Status: agreed in design review, Dec 2026. The command center changed the layout: see
[the last section](#updates-for-the-command-center-dec-2026), which wins over everything above it.
Design files live next to this doc (see "Design references").

## Goal

Give the dashboard an OSINT / "ops room" look (inspired by pizzameter.live's colours and surface
treatment) while cleaning up the current UI. This is a restyle plus a layout cleanup.
It is **not** a feature copy of Pizza Meter: no terminal feed, news ticker or DEFCON-style hero.
At most two cards sit over the scene, the alert and Sky Watch. Everything else opens on request.

## Design references

| File | Board | Use it for |
| --- | --- | --- |
| `12-desktop.png` | 12 · Combined desktop | The old dashboard on desktop. Only for the look of cards, the table and charts. |
| `13-mobile.png` | 13 · Combined mobile | The old dashboard on mobile. Only for the look of cards, the table and charts. |
| `15-mobile-header.png` | 15 · Header options on mobile | The old mobile header, which is gone |
| `10-foundations.png` | 10 · OSINT foundations & cleanup list | Tokens, type, layout merges, cleanup order |

If a PNG and this doc disagree, this doc wins. Sample data in the mocks comes from the MSW fixtures,
with dates moved to Dec 19 – 25, 2026.

## Glossary

- **PHA (potentially hazardous asteroid):** NASA's `is_potentially_hazardous_asteroid` flag. An
  orbit category (roughly 140 m or larger, and an orbit that comes within 0.05 AU of Earth's). It is
  a permanent property of the object, **not** a risk rating.
- **Alert level:** our own weekly summary, computed in `calculate-close-approach-alert.ts` from the
  closest PHA miss distance this week. Values 1–5.
- **Torino scale:** NASA Sentry's impact-risk scale. Not in the NeoWs feed, so we don't show it.
- **LD (lunar distance):** about 384,400 km. Shown next to AU for miss distances.

These are three different things and must never be drawn as one combined scale.

## 1. Theme and tokens

- Turn on dark mode properly: add `class="dark"` to `<html>` in `index.html`. Today shadcn `ui/`
  components render light-mode tokens (this is why the outline "Enable location" button is white).
- Define tokens under `.dark` in `index.css` and map them through `@theme`. Components use token
  classes (`bg-card`, `border-border`, `text-muted-foreground`, …), not raw `zinc-*` classes.

| Token | Value | Job |
| --- | --- | --- |
| `--background` | `#0A0B0F` | Page |
| `--card` | `#10121A` | Panels |
| `--border` | `#1B3442` | Panel edge (teal-navy) |
| `--bracket` | `#2E7F99` | Panel corner brackets, icons |
| `--foreground` | `#F2F4F8` | Titles, values |
| `--muted-foreground` | `#B7BDCB` | Body text |
| `--subtle` | `#8C93A6` | Labels, axis ticks |
| `--pha` | `#F5A623` | Potentially hazardous asteroids only (table + charts) |
| `--other` | `#5E8A96` (text: `#8FB3BD`) | Every non-PHA asteroid |
| `--level-1` … `--level-5` | `#8FB3BD` `#4FC3DC` `#F5A623` `#FF9A4D` `#FF7A6B` | Alert card tint by level |
| `--primary` | `#1EF2A0` | Primary button |
| `--link` | `#4FC3DC` | Links |
| `--destructive` | `#FF5A5A` | App errors only. Never on data. |

Rules:
- **No red on data.** Feedback was that red PHAs read as alarmist.
- **No "safe" green on data.** Green is only for the primary button.
- Colour is never the only cue: PHAs are ◆ diamonds / "◆ PHA" chips, others are ● circles / "● Other".
- Text contrast at least 4.5:1, including small labels.

## 2. Surfaces

- `<Card>` owns the panel style: `bg-card`, 1px `border-border`, `rounded-md`, plus two corner
  brackets (top-left and bottom-right, 12px, 2px, `--bracket`) via `::before` / `::after`.
- Delete the copy-pasted `bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm` card styling.
- One frame per section. No bordered boxes inside cards (stat tiles, chart frames, callouts).
- Status chips: square-ish (3px radius), 1px outline, faint tinted fill, uppercase mono label.

## 3. Typography

- **Section titles:** IBM Plex Mono, uppercase, wide letter-spacing (~0.12em).
- **Numbers, designations, units:** IBM Plex Mono with `tabular-nums`.
- **Body text and sentences:** Inter, sentence case.
- **Labels/eyebrows:** small Plex Mono uppercase, `--subtle`.
- Remove `font-mono` from `PageLayout` and the blanket `uppercase tracking-wider font-bold`.
- Fonts: Google Fonts, `IBM Plex Mono` (400–700) and `Inter` (400–600).

## 4. Header

The current header has the right content but read as buttons ("Upcoming approaches" had no data).
Keep the title and tagline; turn the pills into telemetry readouts.

**Desktop: option B (masthead + telemetry panel)**
- Slim nav bar on top: Dashboard · Sky watch · Catalog · Alert levels (active item underlined in
  `--link`), "Open data · NASA JPL" on the right.
- Masthead: satellite icon + "NEAR-EARTH OBJECTS MONITOR" (h1) + tagline
  "Real-time asteroid tracking · powered by NASA NeoWs".
- Right side: a corner-bracket panel titled `// Telemetry` with rows:
  Tracking window, Upcoming (`5 · 3 PHA`), Feed (`NASA NEOWS`), Status (`● LIVE · 2m ago`), UTC clock.

**Mobile: M1 (collapsed telemetry)**
- Compact bar: icon + "NEO MONITOR" (h1) + "Real-time asteroid tracking", menu button.
- One-line status strip: `● LIVE · DEC 19–25 · 5 UPCOMING` + a `Telemetry ▾` button
  (`aria-expanded`) that expands the same telemetry panel as desktop.
- Goal: the alert card and the top of Sky Watch are visible on first load (390 × 844).

## 5. Alert card: option A (big number + tint)

- Hero level number (large, Plex Mono, level colour), with the level name, a 1–5 meter and a
  "How alert levels work →" link.
- One sentence naming the trigger: "Closest potentially hazardous pass this week: (2019 OK), 158 m,
  7.7 lunar distances on Wed, Dec 23."
- 4-stat row: Tracked, Hazardous, Closest (LD), Fastest (km/s).
- The whole card (number, border, faint background) takes the colour of the current level
  (`--level-N`). Levels 1–2 are cool so a normal week looks calm.
- No carousel in this card. The approaches table directly below lists everything.
- Option B colours do **not** apply to this card.

## 6. Alert level logic (`calculate-close-approach-alert.ts`)

- Rename levels so each step describes distance:
  1 Routine (> 0.1 AU) · 2 Tracked (0.05–0.1 AU) · 3 Close (< 0.05 AU) · 4 Very close (< 0.01 AU) ·
  5 Inside the Moon's orbit (< 0.002 AU).
- Remove the "like Torino Scale" comment.
- `conditionLevel` runs 1 = critical … 5 = minimal, the opposite direction of the 1–5 score shown in
  the UI. Flip it or remove it.
- Note: the 0.05 AU threshold here is a miss distance; the PHA rule's 0.05 AU is an orbit-to-orbit
  distance. Same number, different meaning. Don't label the bucket "NASA threshold".

## 7. Hazard colours in data: option B (amber PHA)

Applies to the **approaches table, approaches-per-day chart and size-vs-speed chart only.**
- PHA: `--pha` amber. Chip "◆ PHA", bar segment, ◆ diamond markers.
- Other: `--other` teal-grey. Chip "● Other", bar segment, ● circle markers.
- The closest PHA distance in the table is highlighted in amber.

## 8. Layout: what merged or was removed

| Current block | Becomes | Why |
| --- | --- | --- |
| Header: title, subtitle + 3 pills | Nav bar + masthead + telemetry (section 4) | Pills looked like buttons |
| Close approach alert (NOTABLE, giant 3, 3/5, explanation) | Alert card option A | Same fact said four ways |
| Quick surveillance stats sidebar + "All systems nominal" | Merged into the alert card's 4-stat row | Sidebar ~2× taller than the left column; filler |
| Close approaches carousel + "Time since approach" box | Merged into the close approaches table; countdown under each date | Carousel hid 4 of 5 objects |
| Asteroid catalog card | Same close approaches table, with "Hazardous only" filter + units toggle | Two views of the same rows |
| Observatory visibility scanner | Sky Watch card, one primary "Use my location" button | Two competing buttons, jargon title |
| Approaches over time: avg tile + peak callout + inner frame | "Approaches per day": avg and peak as one line in the card header | Box in box |
| Size vs. velocity: Largest + Fastest tiles + inner frame | "Size vs. speed" chart only | Fastest is in alert stats; Largest is in the table |

Net: 7 cards become 5 (alert, Sky Watch, approaches table, approaches per day, size vs. speed).

Mobile: the approaches table becomes a stacked list (top 3 + "All 5 →").

## 9. Units, dates and numbers

- One pipeline through `useUnitPreferences` for distance, size and speed; one `formatDate`.
- Miss distance shown in LD (AU available); velocity in km/s everywhere (today the table uses km/h).
- Same object shows the same units everywhere (today: 70.7 km vs 70,710 m).
- Numeric table columns right-aligned with `tabular-nums`; units in headers or a consistent suffix.

## 10. Charts

- Approaches per day: `allowDecimals={false}` on the count axis, `maxBarSize`, stacked PHA/other
  bars, dashed `ReferenceLine` for the daily average.
- Size vs. speed: explicit log ticks (10 m · 100 m · 1 km · 10 km · 100 km), padded domain so points
  aren't clipped, Y-axis label outside the plot, ◆ for PHA.

## Out of scope / rejected

- Copying Pizza Meter features (terminal feed, news ticker, DEFCON hero, glowing verdict text).
- Red for PHAs (rejected as alarmist). Violet PHAs (option A) and colour-by-distance (option C) were
  considered; amber (option B) was chosen.
- Alert card carousel (option B) and split level panel (option C). Option A chosen.
- Header option A (readout strip) and C (compact bar + status strip) on desktop; M2 (swipeable
  readouts) on mobile.
- Showing Torino ratings (needs NASA Sentry data; revisit as its own feature).

## Suggested ticket slices (vertical, in order)

1. Dark theme + tokens + `<Card>` panel style, proven on one card. Unblocks everything else.
2. Header: desktop B + mobile M1 with the Telemetry toggle.
3. Alert card option A + level rename in `calculate-close-approach-alert.ts`.
4. Merge carousel + catalog into the approaches table, with option B colours.
5. Approaches per day + size vs. speed with option B colours and the chart fixes.
6. Units/dates pipeline (LD next to AU, single `formatDate`).

## Updates from the spec review (Dec 21, 2026)

Where this section and anything above disagree, this section wins. Terms are defined in `GLOSSARY.md`, and the reasons for the bigger decisions are in `docs/adr/`.

The mocks use the 5 fixture objects. A real week has about 40 (40 objects and 3 PHAs for Dec 21–27, 2026), so check every layout with that many.

**Naming (sections 5, 7, 8)**
- "PHA" is the only short name, and "Potentially hazardous" is used where there is room. Never "Hazardous" alone.
- The filter is "PHA only", an on/off button. The "Safe" filter state is removed. The PHA chip's tooltip must work by keyboard and touch.

**Header (section 4)**
- The nav has only Dashboard and Alert levels. No Sky watch or Catalog items.
- Mobile has no menu button. The icon and "NEO MONITOR" link to the dashboard, beside an "Alert levels" link.
- Status describes the NASA data only: green "● LIVE · 2m ago" when the last update worked and is under an hour old, otherwise grey "● DELAYED · 3h ago". Data refreshes every 30 minutes while the page is visible.
- "Upcoming" and its PHA count include only passes that haven't happened yet.
- Mobile Telemetry starts closed on every visit and isn't remembered. It is a real button (Enter or Space, `aria-expanded`), focus stays on it, the closed panel is fully hidden, the clock is never announced, and reduced motion is respected. On desktop the panel is always visible.

**Alert card and levels (sections 5, 6)**
- Level 5 starts at 1 LD (about 0.00257 AU), not 0.002 AU.
- With no PHAs, the card is level 1 Routine with its own sentence, naming the closest object. Level 0 is removed.
- The stats are Tracked, PHAs, Closest object and Fastest object. The last two count every object, not only PHAs.
- No border pulse at any level. The level colours stay as listed in section 1.
- Remove `conditionLevel`. It isn't inverted as section 6 says: it copies the 1–5 score, and only tests and a story use it.
- When Sky Watch is off, which is the default, the card is full width on desktop. Treat this as a main layout. Hold the loading placeholder until the flag is known, for up to about a second.
- The levels text on the alert levels page changes to match. Its asteroid size section is left alone (#110).

**Close approaches table (section 8)**
- Shows the next 10 upcoming passes (3 on mobile, in the same order), with a "Show all" button that expands in place. Passed objects appear only then. The filter searches every row.

**Sky Watch (section 8)**
- Restyle only: title, one sentence and one "Use my location" button, with a short message in the card if location is denied or fails. The equipment picker, "or enter a city" and the moon/dark row in the mock are not built.
- Remove the two "enter manually" buttons, which do nothing today (#89 adds manual entry).

**Units and dates (section 9)**
- Asteroid dates, the tracking window and daily grouping use UTC, with a small "UTC" label in telemetry and on the table's date column. Sky Watch uses local time.
- One remembered metric/imperial switch changes size (m/km or ft/mi) and speed (km/s or mi/s) across the page. This replaces "km/s everywhere". Miss distance is always LD, with AU as the smaller second value, on phones too.

**Charts (section 10)**
- Size vs. speed also appears on mobile: last, about 280px tall, tap for details, no name label. Fix #103 for both charts.

**Other screens**
- Loading, error, "no data", refresh notice, special event banner and footer get the new theme with no layout changes.

**After the redesign**
- Revisit the level colours: level 3 matches the PHA amber, levels 3 and 4 look alike, and level 5 is close to red.

**Ticket slices (replaces the list above)**
1. Theme, fonts and panel style, on every screen.
2. Header, desktop and mobile, with live status and UTC dates. Fixes #101 and #102. Needs 1.
3. Alert card, level changes and levels text. Removes the stats sidebar. Needs 1.
4. Sky Watch card. Needs 1.
5. Close approaches table. Replaces the carousel and catalog. Needs 1 and 2.
6. Approaches per day chart, with the #103 fix. Needs 1 and 2.
7. Size vs. speed chart, with the same fix. Needs 1.
8. Metric/imperial switch. Needs 3, 5 and 7. Until then, users see metric sizes and LD.

## Updates for the command center (Dec 2026)

Where this section and anything above disagree, this section wins. The full layout is in the [spec](https://github.com/dan10gc/neo-dashboard/issues/175), and the reasons are in `docs/adr/0006-the-command-center-fills-one-screen.md`. The mocks `12-desktop.png`, `13-mobile.png` and `15-mobile-header.png` no longer show the page at `/`.

**Goal**
- At most two cards sit over the scene, the alert and Sky Watch. Everything else opens on request.
- The mobile goal is that the alert level is visible on first load.

**Layout (replaces sections 4 and 8)**
- The page fills one screen and doesn't scroll. The desktop layout starts at 1100px, the `wide` breakpoint.
- Desktop: slim header, full alert card on the left, 32px footer line. The right side is empty until something opens.
- Under 1100px: slim header, a one-line alert that opens the full card in a sheet, 44px footer line.
- On a phone held sideways, the alert and the footer share one 44px line, and sheets open at full height. In very short windows the page scrolls. The sizes are in ADR-0006.
- The masthead, telemetry panel, table and charts are off the page. The table and charts keep their code, and sections 7 and 10 still apply to them.
- The alert levels and "Page not found" pages keep the nav bar and the larger footer. The nav says "This week" and "Alert levels".

**Header (replaces section 4)**
- Desktop: "NEO Monitor", "See what's passing Earth this week", the data's age, "Data: NASA/JPL".
- Phones: the data's age takes the place of the tagline.
- The status is plain text, "Updated 40m ago", and "Delayed · updated 4h ago" from 3 hours. It has no green dot, and the page never says LIVE or real-time.
- On phones the status is a second line under the title.
- A notice strip under the header says when an earlier week is shown, with its dates. It is neutral, as amber means PHA and red is for app errors. The alert and the list then give those dates instead of "this week".

**Scene (extends sections 1 and 7)**
- PHAs are amber ◆ and others teal-grey ●, with their paths in the same colors. Red and green stay out, as in ADR-0002.
- Everything else is neutral: the Moon, the Sun and the land on Earth are `--foreground`, the Moon's ring is `--muted-foreground`, the other rings are `--bracket`, their labels are `--subtle`, and the ocean is `--border`.
- The closest asteroid has white corner brackets, and the selected one a white circle, a thicker path and a label. Their labels are white, and those of other PHAs amber.
- Uncertain paths and their markers are fainter. Passes over 40 LD are smaller and dimmer, and have a path only when selected. This never applies to PHAs or the closest.
- A selected asteroid is turned to the near side, a little beside Earth so its distance can be seen. The scene doesn't zoom by itself, except to and from true scale. It centers itself beside any open drawer, and above an asteroid's sheet.
- **True scale** shows one asteroid with Earth, the Moon and the Moon's ring. Everything fits beside an open panel at first, and zooming in brings the asteroid to the middle. The path straightens on the way in and bends on the way back. Earth and the Moon start small, and grow with the zoom once they would be under twice their real size. Earth has a label, and the Moon's ring has one once it's clear of Earth. An uncertain path also has its note in the scene.
- "See true scale" is the first button in the details, and becomes "Back to compressed view". On phones the sheet shrinks to a bar in the alert bar's place, with "Details" and "Compressed view". From there the details open at half height (full height on a phone held sideways), and "Minimize" or a pull down shrinks them again.
- The Sun marker is at the edge of the scene. It shows a direction, not a distance.
- The rotation button has a rotation icon, outlined while the scene turns. Play and Pause icons belong to the timeline.
- The view buttons are in a column at the scene's left edge on desktop, where no drawer covers them. On phones they open from "View", at the bottom right beside the rotation button. The scene fits in the space that the controls and the scale note leave. On a phone held sideways that is between the note and the buttons, so it can use the full height, a little right of the middle.
- Turn and tilt buttons move the near side of the scene the way they point, as a drag does. The scene turns once around in 3 minutes.

**Timeline**
- It spans the full width between the scene and the footer. Under 1100px it has two rows, so the track gets the full width, and the alert bar is above it.
- The clock says "Now" only while it follows the real clock. Under 1100px, "Now" is on its own line, without the dot. The end of the week is the last day's 24:00.
- Each pass has a mark at its closest time: a faint teal-grey tick, a taller amber one for PHAs, a white outline for the closest, and a white circle for the selected one. The closest and the selected keep their own color inside, as in ADR-0002. A small triangle marks Now. They are behind the handle and can't be tapped.
- The button has an icon and a word, and keeps its width between "Play", "Pause" and "Replay".
- An asteroid's details have the distance at the time shown, on its own line under speed and size, labelled with that time. It changes as often as the clock.
- "Go to closest approach" is beside "Share". It stops Play, moves the time there at once and turns the scene to the asteroid. On phones, a full-height sheet shrinks to half, so the scene is in view. An asteroid with no path has neither this button nor "See true scale".

**Alert card (section 5)**
- The visual design is unchanged. Its size follows its own width, not the window's, because it is 348px wide on desktop.
- Sizes are "551 m" when measured, "estimated 1.2–2.6 km" when not, or "size unknown".
- 1 LD is 384,400 km everywhere.
