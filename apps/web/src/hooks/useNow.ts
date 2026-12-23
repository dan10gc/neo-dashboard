import { useEffect, useState } from "react";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

/** The current time (Unix timestamp in ms), updated every second */
export const useNow = () => useClock(Date.now);

/**
 * The start of the current minute (Unix timestamp in ms). It only re-renders
 * when the minute changes, for components too large to update every second.
 */
export const useCurrentMinute = () => useClock(startOfMinute);

const startOfMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

/** `read` must be the same function on every render */
const useClock = (read: () => number) => {
  const [now, setNow] = useState(read);

  useEffect(() => {
    const interval = setInterval(() => setNow(read()), SECOND_MS);
    return () => clearInterval(interval);
  }, [read]);

  return now;
};
