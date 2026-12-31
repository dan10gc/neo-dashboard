import { setupWorker } from "msw/browser";

import { savedWeek } from "@/test/fixtures/saved-week";

import { createHandlers } from "./handlers";

/** The mock API for tests, which set the clock to the saved week */
export const worker = setupWorker(...createHandlers(savedWeek));
