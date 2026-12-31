# The header shows telemetry in full on desktop and collapsed on mobile

**Replaced by [ADR-0006](0006-the-command-center-fills-one-screen.md).**

The old header used pills that looked like buttons, and one of them held no data. On desktop, the header is now a slim nav bar, a masthead and an always-visible telemetry panel (tracking window, upcoming, feed, status, UTC clock). On mobile, the same panel sits behind a Telemetry button under a one-line status strip, so the alert card and the top of Sky Watch are visible on first load. It starts closed on every visit and isn't remembered, because a remembered open panel would push the alert card down each time.

## Considered Options

- **Readout strip**, and **compact bar with a status strip**, on desktop: rejected in favour of the telemetry panel.
- **Swipeable readouts on mobile**: rejected because the last readouts sit off-screen.
- **Jump links to Sky Watch and the approaches table in the nav, as in the mock**: rejected because items that look the same would either open a page or scroll. The nav lists real pages only: Dashboard and Alert levels.
- **A menu button on mobile, as in the mock**: rejected while there are only two pages. The title links to the dashboard, beside an Alert levels link.

## Consequences

- The LIVE status describes how fresh the NASA data is. It used to describe the special events connection, which the header no longer shows.
