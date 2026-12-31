# One list of close approaches

Every pass of the week is in one list, sorted by date, including objects that have already passed. It opens from "All passes" in the header and shows the whole week at once. There is no sorting or filtering.

It started as one table on the dashboard, which merged a carousel of the next 5 approaches and a separate catalog. The carousel showed one object at a time, and both drew on the same data. The table opened on the next 10 upcoming approaches (3 on mobile) and had a "PHA only" filter, because a real week has 30 to 40 objects and the full table pushed the charts down the page. In the command center ([ADR-0006](0006-the-command-center-fills-one-screen.md)) the list opens in its own panel and pushes nothing down, so the short version and the filter are gone.

## Considered Options

- **Pagination**: rejected because it hides rows behind clicks, which was the problem with the carousel.
- **Closest PHAs first**: rejected because it repeats the alert card.
- **Charts above the list**: rejected because they push the list down.
- **The list always open on desktop**: rejected because Sky Watch needs that space.

## Consequences

- The table's code, tests and stories stay, but it isn't on the page.
- Filtering the list is left for a later release.
