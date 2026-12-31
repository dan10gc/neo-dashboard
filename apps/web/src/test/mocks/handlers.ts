import { savedWeek } from "@/test/fixtures/saved-week";

import { closeApproaches } from "./close-approaches";

export const handlers = [closeApproaches(savedWeek)];
