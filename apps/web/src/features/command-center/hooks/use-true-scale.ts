import type { Pass } from "@neo-monitor/api-contract";
import { useEffect, useState } from "react";

import type { OpenPanel } from "./use-panel";

interface TrueScaleOptions {
  panel: OpenPanel | null;
  /** The open asteroid's */
  pass: Pass | undefined;
  hasWeek: boolean;
  isWide: boolean;
  /** Called when new data has taken the path away */
  onLostPath: () => void;
}

/** Whether the open asteroid is at true scale, and whether only its bar shows */
export const useTrueScale = ({
  panel,
  pass,
  hasWeek,
  isWide,
  onLostPath,
}: TrueScaleOptions) => {
  const isAsked = panel?.isTrueScale === true;
  const isTrueScale = isAsked && pass?.path != null;

  // On phones it opens as a bar each time
  const [isMinimized, setIsMinimized] = useState(true);
  if (!isTrueScale && !isMinimized) setIsMinimized(true);

  const hasLostPath = isAsked && hasWeek && !isTrueScale;
  useEffect(() => {
    if (hasLostPath) onLostPath();
  });

  return {
    isTrueScale,
    /** On phones, in place of the sheet */
    isBar: isTrueScale && !isWide && isMinimized,
    setIsMinimized,
  };
};
