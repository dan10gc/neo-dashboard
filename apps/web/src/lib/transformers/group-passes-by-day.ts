import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";

import { LUNAR_DISTANCE_AU } from "./calculate-close-approach-alert";

/** One row of the "All passes" list */
export interface ListedPass {
  designation: string;
  name: string;
  isPha: boolean;
  /** When the object is closest to Earth (UTC) */
  closestAt: string;
  missDistanceAu: number;
  lunarDistances: number;
  /** The smallest miss distance of all objects, PHA or not */
  isClosestThisWeek: boolean;
}

export interface PassDay {
  /** The UTC day, such as "2026-12-26" */
  date: string;
  passes: ListedPass[];
}

/** Groups the week's passes by UTC day. The API sends them in order of time. */
export const groupPassesByDay = ({
  passes,
}: Pick<CloseApproaches, "passes">): PassDay[] => {
  const closest = passes.reduce<Pass | undefined>(
    (a, b) => (a && a.missDistanceAu.best <= b.missDistanceAu.best ? a : b),
    undefined
  );
  const days = new Map<string, ListedPass[]>();

  for (const pass of passes) {
    const date = pass.closestAt.slice(0, 10);
    const day = days.get(date) ?? [];
    day.push({
      designation: pass.designation,
      name: pass.fullName,
      isPha: pass.isPha,
      closestAt: pass.closestAt,
      missDistanceAu: pass.missDistanceAu.best,
      lunarDistances: pass.missDistanceAu.best / LUNAR_DISTANCE_AU,
      isClosestThisWeek: pass === closest,
    });
    days.set(date, day);
  }

  return Array.from(days, ([date, dayPasses]) => ({ date, passes: dayPasses }));
};
