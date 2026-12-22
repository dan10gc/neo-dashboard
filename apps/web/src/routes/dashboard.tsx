import { AlertCircle, AlertTriangle, Satellite } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Header } from "@/features/dashboard/components/header";
import { RefreshErrorNotice } from "@/features/dashboard/components/refresh-error-notice";

import { Dashboard } from "../features/dashboard/dashboard";
import { preloadDashboardSections } from "../features/dashboard/lazy-sections";
import { useNeoDataQuery } from "../hooks/useNeoNasaQuery";

export function DashboardRoute() {
  const { data, dataUpdatedAt, isLoading, isFetching, error, refetch } =
    useNeoDataQuery();

  // Download the chart and table code while the NASA request is in flight
  useEffect(preloadDashboardSections, []);

  // Error state, only when there is no earlier data to show
  if (error && !data) {
    return (
      <div className="min-h-screen bg-background text-foreground p-6 flex items-center justify-center">
        <Card className="border-destructive/50 p-8 max-w-lg">
          <div className="flex items-center gap-3 mb-6">
            <AlertCircle className="h-10 w-10 text-destructive shrink-0" />
            <div>
              <h2 className="font-mono text-xl font-bold text-destructive uppercase tracking-wider">
                Data Fetch Failed
              </h2>
              <p className="font-mono text-xs text-destructive uppercase tracking-wide mt-0.5">
                API Connection Error
              </p>
            </div>
          </div>
          <div className="mb-6 p-4 bg-background/50 border-l-4 border-destructive rounded-sm">
            <p className="text-muted-foreground text-sm leading-relaxed mb-2">
              Unable to retrieve asteroid data from NASA's NEO API. This could
              be due to network issues, API rate limits, or invalid credentials.
            </p>
            <p className="text-xs text-subtle font-mono mt-3">
              Error: {error?.message}
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Button
              variant="destructive"
              onClick={() => refetch()}
            >
              Retry Connection
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // No data state (fetch succeeded but returned null/undefined)
  if (!isLoading && !data) {
    return (
      <div className="min-h-screen bg-background text-foreground p-6 flex items-center justify-center">
        <Card className="p-8 max-w-lg">
          <div className="flex items-center gap-3 mb-6">
            <AlertTriangle className="h-10 w-10 text-bracket shrink-0" />
            <div>
              <h2 className="font-mono text-xl font-bold text-foreground uppercase tracking-wider">
                No Data Available
              </h2>
              <p className="font-mono text-xs text-subtle uppercase tracking-wide mt-0.5">
                Empty Response Received
              </p>
            </div>
          </div>
          <div className="mb-6 p-4 bg-background/50 border-l-4 border-bracket rounded-sm">
            <p className="text-muted-foreground text-sm leading-relaxed">
              The API request completed successfully, but no asteroid data was
              returned. This may indicate no objects are approaching Earth in
              the monitored timeframe, or the API is experiencing issues.
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Button
              variant="outline"
              onClick={() => refetch()}
            >
              <Satellite className="h-4 w-4" />
              Rescan System
            </Button>
          </div>
          <div className="mt-6 pt-4 border-t border-border">
            <div className="eyebrow">
              <span className="text-subtle">●</span> System Status: STANDBY
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        data={data}
        dataUpdatedAt={dataUpdatedAt}
        updateFailed={error !== null}
      />
      {/* Main Dashboard Container */}
      <div className="container mx-auto px-6 py-6 lg:py-8">
        {/* Always rendered so screen readers announce the notice when it appears */}
        <div role="status">
          {error && (
            <RefreshErrorNotice
              dataUpdatedAt={dataUpdatedAt}
              isRetrying={isFetching}
              onRetry={() => refetch()}
            />
          )}
        </div>
        <Dashboard data={data} error={error} isLoading={isLoading} />
      </div>
    </div>
  );
}
