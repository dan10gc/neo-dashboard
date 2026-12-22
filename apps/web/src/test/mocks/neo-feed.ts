import { http, HttpResponse } from "msw";

import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import type { NearEarthObject, NeoFeedResponse } from "@/types/neo";

export const NASA_FEED_URL = "https://api.nasa.gov/neo/rest/v1/feed";

const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const diameterRange = (max: number) => ({
  estimated_diameter_min: max / Math.sqrt(5),
  estimated_diameter_max: max,
});

const asteroidPassingOn = (date: string, day: number): NearEarthObject => {
  const meters = 100 * (day + 1);
  const [year, month, dayOfMonth] = date.split("-");
  const [asteroid] = mockNeoResponse.near_earth_objects["2024-01-01"];
  return {
    ...asteroid,
    id: date,
    name: `Asteroid ${date}`,
    // A different size each day, as the scatter chart expects distinct points
    estimated_diameter: {
      kilometers: diameterRange(meters / 1000),
      meters: diameterRange(meters),
      miles: diameterRange(meters / 1609.344),
      feet: diameterRange(meters / 0.3048),
    },
    close_approach_data: [
      {
        ...asteroid.close_approach_data[0],
        close_approach_date: date,
        close_approach_date_full: `${year}-${MONTHS[Number(month) - 1]}-${dayOfMonth} 02:00`,
        epoch_date_close_approach: Date.parse(`${date}T02:00:00Z`),
      },
    ],
  };
};

/** Makes every feed request fail. */
export const failingNeoFeed = () =>
  http.get(NASA_FEED_URL, () => new HttpResponse(null, { status: 500 }));

/**
 * Answers feed requests as NASA does: objects grouped by UTC date for the
 * requested days, and an error for more than 7 days. Each day has one asteroid,
 * passing at 02:00 UTC. `requests` lists the windows that were asked for.
 */
export function mockNeoFeed() {
  const requests: { start: string; end: string }[] = [];

  const handler = http.get(NASA_FEED_URL, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const start = params.get("start_date")!;
    const end = params.get("end_date")!;
    requests.push({ start, end });

    const dayCount = (Date.parse(end) - Date.parse(start)) / DAY_MS + 1;
    if (dayCount > 7) return new HttpResponse(null, { status: 400 });

    const days = Array.from({ length: dayCount }, (_, day) =>
      new Date(Date.parse(start) + day * DAY_MS).toISOString().slice(0, 10)
    );
    return HttpResponse.json<NeoFeedResponse>({
      ...mockNeoResponse,
      element_count: dayCount,
      near_earth_objects: Object.fromEntries(
        days.map((date, day) => [date, [asteroidPassingOn(date, day)]])
      ),
    });
  });

  return { handler, requests };
}
