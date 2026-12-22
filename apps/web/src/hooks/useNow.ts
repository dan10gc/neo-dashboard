import { useEffect, useState } from "react";

const SECOND_MS = 1000;

/** The current time (Unix timestamp in ms), updated every second */
export const useNow = () => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(interval);
  }, []);

  return now;
};
