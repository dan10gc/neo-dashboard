# NEO Monitor

NEO Monitor shows the asteroids passing near Earth over the coming week, using NASA's NeoWs feed. It describes how close objects pass. It does not predict impacts.

## Language

**PHA (potentially hazardous asteroid)**:
An asteroid NASA flags as potentially hazardous because of its size (roughly 140 m or larger) and an orbit that comes within 0.05 AU of Earth's orbit. It is a lasting category of the object, not a risk rating and not a statement about this week's pass.
Write "potentially hazardous" in full where there is room, and "PHA" where there isn't.
_Avoid_: Hazardous (on its own), dangerous asteroid, threat

**Other**:
Any tracked object that is not a **PHA**. It means only that NASA has not set the flag, not that the object is safe.
_Avoid_: Safe, non-hazardous

**Miss distance**:
How far an object is from Earth at its closest point during one pass. It is not the orbit-to-orbit distance used to decide whether an object is a **PHA**, even though 0.05 AU appears in both.

**Alert level**:
NEO Monitor's own 1–5 summary of the week, set only by the smallest **miss distance** of any **PHA**. A week with no **PHA** is level 1.
_Avoid_: Threat level, threat score, condition level, risk level

| Level | Name | Closest PHA |
| --- | --- | --- |
| 1 | Routine | Beyond 0.1 AU, or no PHA this week |
| 2 | Tracked | Within 0.1 AU |
| 3 | Close | Within 0.05 AU |
| 4 | Very close | Within 0.01 AU |
| 5 | Inside the Moon's orbit | Within 1 **LD** |

**Torino scale**:
The 0–10 scale astronomers use to rate an object's impact risk. NEO Monitor does not show it, and an **alert level** is not a version of it.

**LD (lunar distance)**:
The Moon's average distance from Earth, about 384,400 km or 0.00257 AU. Used as a unit for **miss distance**.

**Tracking window**:
The 7 UTC calendar days NEO Monitor covers, starting with today's UTC date. "This week" in the interface means the tracking window, not a calendar week.
_Avoid_: Date range

**Tracked**:
Every object with a pass inside the **tracking window**, including passes that have already happened. Also the name of **alert level** 2, which is unrelated.

**Upcoming**:
A **tracked** object whose pass has not happened yet.

**Calculated position**:
Where JPL calculates an object to be at a given time, from its known orbit. Every position NEO Monitor shows is one, including the Moon's. None is a live measurement.
_Avoid_: Live position, real-time position, tracking (for positions)

**Uncertain path**:
A path JPL can't place precisely: its 3-sigma position uncertainty is over 1 **LD**, or over 10% of the **miss distance**, at some point in the **tracking window**, or JPL gives no uncertainty. It describes how well the orbit is known, not a risk.
_Avoid_: Inaccurate, unknown orbit
