import { exampleWeek } from "@neo-monitor/api-contract/example-week";
import { setupWorker } from "msw/browser";

import { createHandlers } from "./handlers";

/**
 * Starts the mock API for `npm run dev:mock`. It gives the saved week moved to
 * today, as with its own dates the week would be over.
 */
export const startMockApi = () =>
  setupWorker(...createHandlers(exampleWeek(new Date()))).start();
