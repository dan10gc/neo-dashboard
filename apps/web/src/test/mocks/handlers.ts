import type { CloseApproaches } from "@neo-monitor/api-contract";

import { closeApproaches } from "./close-approaches";

/** Every request the mock API answers, with the week it should give */
export const createHandlers = (week: CloseApproaches) => [closeApproaches(week)];
