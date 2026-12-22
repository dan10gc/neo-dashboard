import { http, HttpResponse } from "msw";

import { mockNeoResponse } from "@/test/fixtures/neoResponse";

import { NASA_FEED_URL } from "./neo-feed";

export const handlers = [
  http.get(NASA_FEED_URL, () => {
    return HttpResponse.json(mockNeoResponse);
  }),
];
