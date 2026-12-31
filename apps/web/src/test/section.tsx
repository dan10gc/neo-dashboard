import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

import { UnitSystemContext } from "@/hooks/useUnitSystem";
import type { UnitSystem } from "@/lib/units";
import { cn } from "@/lib/utils";

export interface SectionOptions {
  /** Half the page on desktop, as the charts were designed for */
  isHalfWidth?: boolean;
  unitSystem?: UnitSystem;
}

/**
 * Renders the table or a chart in a page column up to 1280px wide. They aren't
 * on the page for now, so this is the width they were designed for.
 */
export const renderSection = (
  section: ReactElement,
  { isHalfWidth = false, unitSystem = "metric" }: SectionOptions = {}
) =>
  render(section, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <UnitSystemContext value={{ unitSystem, setUnitSystem: () => {} }}>
        <div className="mx-auto max-w-7xl px-6">
          <div className={cn("grid grid-cols-1", isHalfWidth && "gap-6 lg:grid-cols-2")}>
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </UnitSystemContext>
    ),
  });
