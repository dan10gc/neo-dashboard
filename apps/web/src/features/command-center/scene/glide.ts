import { clamp } from "./camera";

const DURATION_MS = 600;

/** Numbers on their way from one set of values to another */
export interface Glide {
  from: number[];
  to: number[];
  /** As `performance.now()`. `-Infinity` has already arrived */
  start: number;
}

/** Where they are at a time. They start fast and slow down */
export const glideAt = ({ from, to, start }: Glide, now: number) => {
  const progress = clamp((now - start) / DURATION_MS, 0, 1);
  if (progress === 1) return { values: to, isDone: true };

  const eased = 1 - (1 - progress) ** 3;
  return {
    values: from.map((value, i) => value + (to[i] - value) * eased),
    isDone: false,
  };
};
