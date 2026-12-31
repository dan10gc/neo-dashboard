import { useEffect, useState } from "react";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

const startOfMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

/**
 * The start of the current minute (Unix timestamp in ms). It only re-renders
 * when the minute changes, for components too large to update every second.
 */
export const useCurrentMinute = () => {
  const [minute, setMinute] = useState(startOfMinute);

  useEffect(() => {
    const interval = setInterval(() => setMinute(startOfMinute()), SECOND_MS);
    return () => clearInterval(interval);
  }, []);

  return minute;
};
