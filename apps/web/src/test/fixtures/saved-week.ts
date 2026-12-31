import type { CloseApproaches } from "@neo-monitor/api-contract";
import response from "@neo-monitor/api-contract/saved";

/**
 * The API's response for the week of Dec 26, 2026: 34 passes, 2 of them PHAs.
 * The Worker's tests produce it and check that it is up to date.
 */
export const savedWeek = response as unknown as CloseApproaches;
