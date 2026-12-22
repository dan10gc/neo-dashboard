import { Satellite } from "lucide-react"

import { DATE_WITH_YEAR, formatUtcDate } from "@/lib/dates";

interface HeaderProps {
  trackingWindow?: {
    startDate: string;
    endDate: string;
  };
  isConnected?: boolean;
  reconnectAttempts?: number;
}

export const Header = ({ trackingWindow, isConnected = true, reconnectAttempts = 0 }: HeaderProps) => {
    return (
        <header className="text-left mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-bracket flex-shrink-0" />
          <h1 className="font-mono text-foreground text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight">
            Near-Earth Objects Monitor
          </h1>
        </div>
        <p className="font-mono text-muted-foreground text-sm uppercase tracking-wider">
          Real-time asteroid tracking powered by NASA API
        </p>
        <div className="mt-4 flex gap-3 flex-wrap">
          <div className="font-mono inline-block bg-card px-4 py-2 rounded-sm border border-border text-muted-foreground uppercase text-xs tracking-wider font-bold">
            TRACKING:{" "}
            {trackingWindow && (
              <>
                {formatUtcDate(trackingWindow.startDate, DATE_WITH_YEAR)} -{" "}
                {formatUtcDate(trackingWindow.endDate, DATE_WITH_YEAR)}
              </>
            )}
            {!trackingWindow && <span className="animate-pulse">...</span>}
          </div>
          <div className="font-mono inline-block bg-card px-4 py-2 rounded-sm border border-border text-muted-foreground uppercase text-xs tracking-wider font-bold">
            UPCOMING APPROACHES
          </div>
          <div className={`font-mono inline-block bg-card px-4 py-2 rounded-sm border ${
            isConnected
              ? 'border-live/50 text-live'
              : 'border-border text-subtle'
          } uppercase text-xs tracking-wider font-bold transition-colors duration-300`}>
            <span className={isConnected ? 'animate-pulse' : ''}>●</span> {isConnected ? 'LIVE' : 'OFFLINE'}
            {!isConnected && reconnectAttempts > 0 && (
              <span className="ml-1 text-[10px]">({reconnectAttempts})</span>
            )}
          </div>
        </div>
      </header>
    )
}