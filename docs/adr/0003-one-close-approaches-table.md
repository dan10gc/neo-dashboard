# One close approaches table instead of a carousel and a catalog

The dashboard showed the next 5 approaches in a carousel and every object in a separate catalog. The carousel showed one object at a time, and both drew on the same data. We merged them into one table sorted by date. It opens on the next 10 upcoming approaches (3 on mobile, in the same order) and expands in place to show the whole week, including objects that have already passed.

A real week has around 40 objects, not the 5 in the test fixtures and design mocks, which is why the table starts shortened.

## Considered Options

- **Show every row**: rejected because it pushes the charts far down the page.
- **Pagination**: rejected because it hides rows behind clicks, which was the problem with the carousel.
- **Closest PHAs first on mobile, as in the mock**: rejected because it repeats the alert card and makes mobile and desktop answer different questions.

## Consequences

- The hazard filter searches the whole week, not only the visible rows.
- The PHA named in the alert card may not be among the rows shown at first.
