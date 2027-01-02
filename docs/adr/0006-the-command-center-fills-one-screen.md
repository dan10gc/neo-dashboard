# The command center fills one screen

The page at `/` fills the window and doesn't scroll. It has a slim header, the 3D scene, the alert, the timeline and a one-line footer. On desktop (1100px and wider) the full alert card sits on the left. Below that, the alert is one line above the timeline, and it opens the full card in a sheet. Everything else opens on request: a drawer on the right on desktop, and a sheet on phones. Only the drawer and the sheet scroll, inside themselves.

A scrolling page doesn't work with the scene, because a swipe on a phone could mean scroll or turn. The sheet opens at half height for an asteroid's details, so the asteroid stays in view.

This describes the finished first release ([spec](https://github.com/dan10gc/neo-dashboard/issues/175)), which is built in steps.

This replaces [ADR-0004](0004-header-telemetry-panel.md). The telemetry panel is gone, because most of it repeats what is already on the page:

| Was in the panel | Now |
| --- | --- |
| Tracking window, UTC clock | The timeline |
| Upcoming count | The number of tracked passes on "All passes" |
| Feed | "Data: NASA/JPL" in the header on desktop, and About |
| Status | The header. It gives the data's age, "Updated 40m ago", and becomes "Delayed" after 3 hours. It never says LIVE, because the data is a saved copy checked every hour |

The table and both charts left the page too. Their code, tests and stories stay.

## Considered Options

- **A full-width drawer on phones**: rejected because it hides the asteroid you just picked.
- **The full alert card on phones, open or short**: rejected because it takes space from the scene.
- **Telemetry behind a button, or always visible**: rejected because it repeats the page.
- **Links behind ⓘ on phones, with no footer**: rejected so that the footer is on every screen size.

## Consequences

- **Exception for very short windows:** under 320px tall, the page scrolls and the scene keeps a minimum height of 200px, or 232px on desktop, where its view buttons need it. Someone who zooms to 400% can then still reach everything. Windows under 656px wide scroll from under 400px tall, as their alert and footer don't fit on one line. While the page scrolls, the wheel scrolls it over the scene too, and zooms the scene only with Ctrl or a trackpad pinch. A finger on the scene still turns it, so touch scrolls the page from anywhere else.
- **On a phone held sideways** (under 500px tall, 656px to 1099px wide), the alert or the asteroid's own bar shares the footer's 44px line, and the header is 44px. At 844 × 390 the scene gets 187px. An asteroid's sheet opens at full height there, and can still shrink to half.
- On phones, only the alert's level and distance show on first load, not the full card. Small laptop windows get the one line too.
- At true scale on phones, the asteroid's own bar takes the place of the one-line alert, so the path and the timeline both have room. The alert returns with the compressed view.
- The other pages keep their own nav and footer, and scroll as usual.
- The metric/imperial switch moves to About, where it is harder to find.
