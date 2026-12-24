import { animated, useSpring, useTrail } from "@react-spring/web";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { LazySection } from "@/components/lazy-section";
import { SkyWatchSkeleton } from "@/features/sky-watch/components/sky-watch-skeleton";
import { useSkyWatchEnabled } from "@/features/sky-watch/hooks/useSkyWatchEnabled";
import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";
import {
  type ActiveEvents,
  useSpecialEventsSSE,
} from "@/hooks/useSpecialEventsSSE";
import { trackEvent } from "@/lib/analytics";
import { readStorage, writeStorage } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { SpecialEvent } from "@/types/special-events";

import { AlertCard } from "./components/alert-card/alert-card";
import {
  AlertCardSkeleton,
  ApproachBarChartSkeleton,
  CloseApproachesSkeleton,
  ScatterChartSkeleton,
} from "./components/skeletons";
import { SpecialEventBanner } from "./components/special-event-banner/special-event-banner";
import { UnitSwitch } from "./components/unit-switch";
import {
  ApproachBarChart,
  CloseApproaches,
  SizeVelocityScatter,
  SkyWatchSection,
} from "./lazy-sections";

interface DashboardProps {
  data: TransformedNeoData | undefined;
  isLoading: boolean;
  error: Error | null;
}

export const Dashboard = ({ data, isLoading }: DashboardProps) => {
  // connect to SSE stream for real-time updates
  useSpecialEventsSSE();

  // Sky Watch is behind the "sky-watch" feature flag
  const skyWatchEnabled = useSkyWatchEnabled();

  // Track dashboard view on mount
  useEffect(() => {
    const visited = readStorage("has_visited_dashboard");
    if (visited === null) {
      writeStorage("has_visited_dashboard", "true");
    }

    // Without storage there's no way to tell whether this is the first visit
    trackEvent(
      "dashboard_viewed",
      visited === undefined ? {} : { is_first_visit: visited === null }
    );
  }, []);

  // Events dismissed since the dashboard mounted
  const [dismissedEventIds, setDismissedEventIds] = useState<string[]>([]);

  // Read special events from the React Query cache
  const { data: specialEventsData } = useQuery<
    ActiveEvents,
    Error,
    { topEvent: SpecialEvent | undefined; activeEvents: SpecialEvent[] }
  >({
    queryKey: ["special-events"],
    queryFn: skipToken, // useSpecialEventsSSE fills the cache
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

  // Stagger animation for the sections
  // Skip animation for skeletons (instant), only animate real content
  const trail = useTrail(4, {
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

      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="section-title sm:text-lg">This week near Earth</h2>
        <UnitSwitch />
      </div>

      {/* The alert card, with Sky Watch beside it when that is on */}
      <div
        className={cn(
          "grid gap-6 mb-6",
          skyWatchEnabled && "lg:grid-cols-[1.6fr_1fr]"
        )}
      >
        {/* Each cell is a grid too, so both cards fill the row's height */}
        <animated.div style={trail[0]} className="grid min-w-0">
          {isLoading || skyWatchEnabled === undefined ? (
            <AlertCardSkeleton />
          ) : (
            data?.closeApproachAssessment && (
              <AlertCard assessment={data.closeApproachAssessment} />
            )
          )}
        </animated.div>
        {skyWatchEnabled && (
          <animated.div style={trail[1]} className="grid min-w-0">
            {isLoading ? (
              <SkyWatchSkeleton />
            ) : (
              <LazySection name="sky-watch" skeleton={<SkyWatchSkeleton />}>
                <SkyWatchSection asteroids={data?.asteroidTableData} />
              </LazySection>
            )}
          </animated.div>
        )}
      </div>

      <animated.div style={trail[2]} className="mb-6">
        {isLoading ? (
          <CloseApproachesSkeleton />
        ) : (
          <LazySection
            name="close-approaches"
            skeleton={<CloseApproachesSkeleton />}
          >
            <CloseApproaches approaches={data?.closeApproaches ?? []} />
          </LazySection>
        )}
      </animated.div>

      {/* Each cell is a grid too, so both charts fill the row's height */}
      <div className="grid gap-6 lg:grid-cols-2">
        <animated.div style={trail[3]} className="grid min-w-0 grid-cols-1">
          {isLoading ? (
            <ApproachBarChartSkeleton />
          ) : (
            <LazySection
              name="approach-bar-chart"
              skeleton={<ApproachBarChartSkeleton />}
            >
              <ApproachBarChart data={data?.asteroidCountsByDate ?? []} />
            </LazySection>
          )}
        </animated.div>

        <animated.div style={trail[3]} className="grid min-w-0 grid-cols-1">
          {isLoading ? (
            <ScatterChartSkeleton />
          ) : (
            <LazySection
              name="size-velocity-scatter"
              skeleton={<ScatterChartSkeleton />}
            >
              <SizeVelocityScatter approaches={data?.closeApproaches ?? []} />
            </LazySection>
          )}
        </animated.div>
      </div>
    </>
  );
};
