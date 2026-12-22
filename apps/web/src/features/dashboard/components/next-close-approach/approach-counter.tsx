import { useEffect, useState } from "react";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

interface ApproachCounterProps {
  epochDate: number;
}

const formatCountdown = (remaining: number) => {
  const days = Math.floor(remaining / DAY);
  const hours = Math.floor((remaining % DAY) / HOUR);
  const minutes = Math.floor((remaining % HOUR) / MINUTE);
  const seconds = Math.floor((remaining % MINUTE) / SECOND);
  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
};

/** Give it a `key` per approach: the clock stops once the approach has passed. */
export const ApproachCounter = ({ epochDate }: ApproachCounterProps) => {
  const [now, setNow] = useState(() => Date.now());
  const isPast = epochDate <= now;

  useEffect(() => {
    if (isPast) {
      return;
    }

    const interval = setInterval(() => setNow(Date.now()), SECOND);

    return () => clearInterval(interval);
  }, [isPast]);

  return (
    <div
      className={`bg-background/50 p-4 rounded-sm border ${
        isPast ? "border-border" : "border-input"
      }`}
    >
      <div className="eyebrow mb-2 text-center">
        {isPast ? "Time Since Approach" : "Time Until Closest Approach"}
      </div>
      {isPast ? (
        <div className="text-center text-lg text-subtle font-mono">
          Approach Occurred
        </div>
      ) : (
        <div className="text-center text-2xl font-bold text-foreground font-mono">
          {formatCountdown(epochDate - now)}
        </div>
      )}
    </div>
  );
};
