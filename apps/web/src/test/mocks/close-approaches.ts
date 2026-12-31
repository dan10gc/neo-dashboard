import type { CloseApproaches } from "@neo-monitor/api-contract";
import { http, HttpResponse } from "msw";

const API_PATH = "/api/close-approaches";

/** Answers every request with a week. */
export const closeApproaches = (week: CloseApproaches) =>
  http.get(API_PATH, () => HttpResponse.json(week));

/** Fails every request, as the API does with nothing saved. */
export const failingCloseApproaches = () =>
  http.get(API_PATH, () => new HttpResponse(null, { status: 503 }));

/** Holds every request until `respond` is called. */
export const pendingCloseApproaches = (week: CloseApproaches) => {
  let respond = () => {};
  const responded = new Promise<void>((resolve) => {
    respond = resolve;
  });
  return {
    handler: http.get(API_PATH, async () => {
      await responded;
      return HttpResponse.json(week);
    }),
    respond: () => respond(),
  };
};
