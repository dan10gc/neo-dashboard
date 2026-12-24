import { useId } from "react";

import { useUnitSystem } from "@/hooks/useUnitSystem";
import { trackEvent } from "@/lib/analytics";
import type { UnitSystem } from "@/lib/units";

const OPTIONS: { system: UnitSystem; label: string; shortLabel: string }[] = [
  { system: "metric", label: "Metric", shortLabel: "m" },
  { system: "imperial", label: "Imperial", shortLabel: "ft" },
];

/** Changes sizes and speeds on the whole page */
export const UnitSwitch = () => {
  const name = useId();
  const { unitSystem, setUnitSystem } = useUnitSystem();

  const change = (system: UnitSystem) => {
    trackEvent("unit_changed", { old_value: unitSystem, new_value: system });
    setUnitSystem(system);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Units"
      className="flex h-8 shrink-0 rounded-md border border-input bg-input/30 text-sm font-medium"
    >
      {OPTIONS.map(({ system, label, shortLabel }) => (
        <label
          key={system}
          className="relative flex cursor-pointer items-center px-3 text-muted-foreground first:rounded-l-md last:rounded-r-md hover:text-foreground has-checked:bg-primary/15 has-checked:text-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name={name}
            value={system}
            checked={unitSystem === system}
            onChange={() => change(system)}
            className="sr-only"
          />
          {/* The full names don't fit beside the heading on mobile */}
          <span aria-hidden className="sm:hidden">
            {shortLabel}
          </span>
          <span className="max-sm:sr-only">{label}</span>
        </label>
      ))}
    </div>
  );
};
