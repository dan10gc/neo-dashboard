import type { NeoFeedResponse } from "@/types/neo";

import response from "./neoWeekResponse.json";

/**
 * NASA's real feed for Dec 21–27, 2026: 40 objects, 3 of them PHAs. Use it to
 * check layouts. The closest object is not the closest PHA.
 */
export const mockNeoWeekResponse: NeoFeedResponse = response;
