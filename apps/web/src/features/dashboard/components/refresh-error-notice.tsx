import { AlertTriangle } from "lucide-react";
import { useEffect, useReducer } from "react";

import { Button } from "@/components/ui/button";

const REFRESH_INTERVAL = 60 * 1000;

interface RefreshErrorNoticeProps {
  /** When the data on screen was last fetched (Unix timestamp in ms) */
  dataUpdatedAt: number;
  isRetrying: boolean;
  onRetry: () => void;
}

/** Tells the user that a refetch failed and they are seeing earlier data */
export const RefreshErrorNotice = ({
  dataUpdatedAt,
  isRetrying,
  onRetry,
}: RefreshErrorNoticeProps) => {
  // The notice needs a date once the day changes, so keep it up to date
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    const interval = setInterval(refresh, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  // This is when the user's browser fetched the data, so it's in local time,
  // unlike the asteroid dates
  const updatedAt = new Date(dataUpdatedAt);
  const isFromToday = updatedAt.toDateString() === new Date().toDateString();
  const updatedTime = updatedAt.toLocaleString(undefined, {
    ...(!isFromToday && { month: "short", day: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  return (
    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap rounded-md border border-destructive/50 bg-card px-4 py-3">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
        <p className="text-sm text-foreground">
          Couldn't refresh asteroid data. Showing data from {updatedTime}
        </p>
      </div>
      <Button
        variant="outline"
        onClick={onRetry}
        disabled={isRetrying}
        className="font-mono text-xs font-semibold uppercase tracking-wider"
      >
        Retry
      </Button>
    </div>
  );
};
