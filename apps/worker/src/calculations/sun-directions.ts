import type { CloseApproaches, PathPoint } from "@neo-monitor/api-contract";

import { DAY_MINUTES } from "./time.ts";

const round = (value: number) => Number(value.toFixed(6));

/** Where the Sun is, once a day. It moves only about 1° in that time */
export const sunDirections = (sun: PathPoint[]): CloseApproaches["sun"] =>
  sun
    .filter(([minute]) => minute % DAY_MINUTES === 0)
    .map(([minute, x, y, z]) => {
      const distance = Math.hypot(x, y, z);
      return {
        minute,
        direction: [
          round(x / distance),
          round(y / distance),
          round(z / distance),
        ],
      };
    });
