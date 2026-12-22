# Alert levels describe distance, and level 5 starts at the Moon

The weekly alert level is based only on the closest PHA's miss distance, because the NeoWs feed has no impact probability. The old names (Notable, Noteworthy) didn't say what a level meant, and two levels shared one name. Each name now states a distance: Routine (beyond 0.1 AU), Tracked (within 0.1 AU), Close (within 0.05 AU), Very close (within 0.01 AU) and Inside the Moon's orbit (within 1 LD, about 0.00257 AU).

Level 5 used to start at 0.002 AU, about 0.78 LD, so an object could pass inside the Moon's orbit and still be level 4. We moved the threshold to match the name.

## Considered Options

- **Keep 0.002 AU and call level 5 "Extremely close"**: rejected because it is a judgement rather than a fact, and reads as more alarmist.
- **A separate level 0 for weeks with no PHAs**: we did this and dropped it. Those weeks are level 1 with their own sentence, so the scale is always 1–5.

## Consequences

- The levels are not the Torino scale and must not be described as similar to it.
- The 0.05 AU step is a miss distance. The PHA definition's 0.05 AU is an orbit-to-orbit distance, so the step must not be labelled "NASA threshold".
- PostHog's `alert_level` names change, and weeks with no PHAs report an `alert_score` of 1 instead of 0.
