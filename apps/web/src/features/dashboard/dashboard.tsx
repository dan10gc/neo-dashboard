import { animated, useSpring, useTrail } from "@react-spring/web";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { LazySection } from "@/components/lazy-section";
import { Card } from "@/components/ui/card";
import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";
import { useSpecialEventsSSE } from "@/hooks/useSpecialEventsSSE";
import { trackEvent } from "@/lib/analytics";
import type { SpecialEvent } from "@/types/special-events";

import { SkyWatchCards } from "../sky-watch/components/sky-watch-cards";
import { SkyWatchSheet } from "../sky-watch/components/sky-watch-sheet";
import { useAsteroidVisibility } from "../sky-watch/hooks/useAsteroidVisibility";
import { useMoonInfo } from "../sky-watch/hooks/useMoonInfo";
import { useObserverLocation } from "../sky-watch/hooks/useObserverLocation";
import { useSkyWatchEnabled } from "../sky-watch/hooks/useSkyWatchEnabled";

import { CloseApproachAssessment } from "./components/close-approach-assessment/close-approach-assessment";
import { Header } from "./components/header";
import { NextCloseApproach } from "./components/next-close-approach/next-close-approach";
import {
  ChartSkeleton,
  CloseApproachAssessmentSkeleton,
  NextApproachSkeleton,
  SurveillanceStatsSkeleton,
  TableSkeleton,
} from "./components/skeletons";
import { SpecialEventBanner } from "./components/special-event-banner/special-event-banner";
import { SurveillanceStats } from "./components/surveillance-stats/surveillance-stats";
import {
  ApproachBarChart,
  AsteroidTable,
  SizeVelocityScatter,
} from "./lazy-sections";

interface DashboardProps {
  data: TransformedNeoData | undefined;
  isLoading: boolean;
  error: Error | null;
}

export const Dashboard = ({ data, isLoading }: DashboardProps) => {
  // connect to SSE stream for real-time updates
  const { status } = useSpecialEventsSSE();

  // Sky Watch state (behind the "sky-watch" feature flag)
  const skyWatchEnabled = useSkyWatchEnabled();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { location, locationState, requestLocation, clearLocation } = useObserverLocation();

  // Current observation date (today)
  const observationDate = new Date();

  // Get moon info
  const moonInfo = useMoonInfo(observationDate, location);

  // Calculate asteroid visibility
  const visibilitySummary = useAsteroidVisibility(
    data?.asteroidTableData,
    location,
    observationDate,
    moonInfo?.phase || "Unknown",
    moonInfo?.condition || "UNKNOWN"
  );

  // Track dashboard view on mount
  useEffect(() => {
    const isFirstVisit = !localStorage.getItem("has_visited_dashboard");
    if (isFirstVisit) {
      localStorage.setItem("has_visited_dashboard", "true");
    }

    trackEvent("dashboard_viewed", {
      is_first_visit: isFirstVisit,
    });
  }, []);

  // Events dismissed since the dashboard mounted
  const [dismissedEventIds, setDismissedEventIds] = useState<string[]>([]);

  // Query special events from React Query cache (populated by SSE)
  const { data: specialEventsData } = useQuery<
    { activeEvents: SpecialEvent[]; total: number },
    Error,
    { topEvent: SpecialEvent | undefined; activeEvents: SpecialEvent[] }
  >({
    queryKey: ["special-events"],
    queryFn: async () => {
      // Fallback: fetch from API if cache is empty
      const apiUrl = import.meta.env.VITE_API_URL;
      const response = await fetch(`${apiUrl}/api/events/active`);
      if (!response.ok) throw new Error("Failed to fetch events");
      return response.json(); // Returns { activeEvents: SpecialEvent[], total: number }
    },
    staleTime: Infinity, // SSE keeps it fresh
    gcTime: 10 * 60 * 1000, // 10 minutes
    select: (data) => {
      const activeEvents = data.activeEvents;
      const topEvent = activeEvents
        .filter((event) => !dismissedEventIds.includes(event.id))
        .sort((a, b) => {
          const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        })[0];
      return { topEvent, activeEvents };
    },
  });

  const topEvent = specialEventsData?.topEvent;

  // Stagger animation for monitor sections (6 sections total: sky watch + existing 5)
  // Skip animation for skeletons (instant), only animate real content
  const trail = useTrail(6, {
    from: { opacity: 0, transform: "translateY(20px)" },
    to: {
      opacity: 1,
      transform: "translateY(0px)",
    },
    immediate: isLoading, // Skip animation when loading (show skeletons instantly)
    config: { tension: 280, friction: 60 },
  });

  // Slide-in animation for special event banner (from top)
  const bannerAnimation = useSpring({
    from: { transform: "translateY(-100%)", opacity: 0 },
    to: {
      transform:
        topEvent && !isLoading
          ? "translateY(0%)"
          : "translateY(-100%)",
      opacity: topEvent && !isLoading ? 1 : 0,
    },
    config: { tension: 220, friction: 30 },
  });

  return (
    <>
      {/* Special Event Banner - Slides in from top when available */}
      {topEvent && !isLoading && (
        <animated.div style={bannerAnimation} className="mb-6">
          {/* The key resets the banner's dismissed and expanded state per event */}
          <SpecialEventBanner
            key={topEvent.id}
            event={topEvent}
            onDismiss={() =>
              setDismissedEventIds((ids) => [...ids, topEvent.id])
            }
          />
        </animated.div>
      )}

      {/* Header with connection status integrated into LIVE badge */}
      <Header
        dateRange={data?.dateRange}
        isConnected={status.isConnected}
        reconnectAttempts={status.reconnectAttempts}
      />

      {/* ACTIVE LAYOUT: Compact Threat + Next Approach + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
        {/* Left Column - Threat & Next Approach */}
        <div className="lg:col-span-2 space-y-6">
          <animated.div style={trail[0]}>
            {isLoading ? (
              <CloseApproachAssessmentSkeleton />
            ) : (
              data?.threatAssessment && (
                <CloseApproachAssessment assessment={data.threatAssessment} />
              )
            )}
          </animated.div>
          <animated.div style={trail[1]}>
            {isLoading ? (
              <NextApproachSkeleton />
            ) : (
              <NextCloseApproach asteroidData={data?.nextApproaches || []} />
            )}
          </animated.div>
        </div>

        {/* Right Column - Sky Watch FIRST, then Surveillance Stats */}
        <div className="lg:col-span-1 space-y-6">
          {/* Sky Watch Card */}
          {skyWatchEnabled && (
            <animated.div style={trail[2]}>
              {!isLoading && (
                <SkyWatchCards
                  location={location}
                  visibilitySummary={visibilitySummary}
                  onLocationRequest={requestLocation}
                  onViewDetails={() => setSheetOpen(true)}
                />
              )}
            </animated.div>
          )}

          {/* Surveillance Stats */}
          <animated.div style={trail[3]}>
            {isLoading ? (
              <SurveillanceStatsSkeleton />
            ) : (
              <SurveillanceStats
                totalAsteroids={data?.totalAsteroids || 0}
                totalHazardous={data?.totalHazardous || 0}
                largestAsteroidKm={data?.largestAsteroid || 0}
                closestApproachAu={data?.closestApproach || 0}
              />
            )}
          </animated.div>
        </div>
      </div>

      {/* Sky Watch Sheet */}
      {skyWatchEnabled && !isLoading && (
        <SkyWatchSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          location={location}
          locationState={locationState}
          visibleAsteroids={visibilitySummary?.visibleAsteroids || []}
          moonPhase={moonInfo?.phase || "Unknown"}
          moonCondition={moonInfo?.condition || "UNKNOWN"}
          onRequestLocation={requestLocation}
          onClearLocation={clearLocation}
        />
      )}

      {/* Chart Sections */}
      <div className="space-y-8 mb-12">
        <animated.div style={trail[4]}>
          {isLoading ? (
            <ChartSkeleton variant="bar" />
          ) : (
            <LazySection
              name="approach-bar-chart"
              skeleton={<ChartSkeleton variant="bar" />}
            >
              <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
                <ApproachBarChart data={data?.asteroidCountsByDate} />
              </Card>
            </LazySection>
          )}
        </animated.div>

        <animated.div style={trail[4]}>
          {isLoading ? (
            <ChartSkeleton variant="scatter" />
          ) : (
            <LazySection
              name="size-velocity-scatter"
              skeleton={<ChartSkeleton variant="scatter" />}
            >
              <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
                <SizeVelocityScatter data={data?.sizeVelocityData} />
              </Card>
            </LazySection>
          )}
        </animated.div>
      </div>

      {/* Table Section */}
      <animated.div style={trail[5]}>
        {isLoading ? (
          <TableSkeleton />
        ) : (
          <LazySection name="asteroid-table" skeleton={<TableSkeleton />}>
            <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
              <AsteroidTable data={data?.asteroidTableData || []} />
            </Card>
          </LazySection>
        )}
      </animated.div>
    </>
  );
};
