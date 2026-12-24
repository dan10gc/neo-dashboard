import { useRef } from "react";

import { type AnalyticsEvents, trackEvent } from "@/lib/analytics";

type ChartType = AnalyticsEvents["chart_interaction"]["chart_type"];

/** Tracks every click on a chart, and only the first hover */
export const useChartTracking = (chartType: ChartType) => {
  const hasTrackedHover = useRef(false);

  return {
    onClick: () => {
      trackEvent("chart_interaction", {
        chart_type: chartType,
        interaction_type: "click",
      });
    },
    onMouseMove: () => {
      if (hasTrackedHover.current) return;
      trackEvent("chart_interaction", {
        chart_type: chartType,
        interaction_type: "hover",
      });
      hasTrackedHover.current = true;
    },
  };
};
