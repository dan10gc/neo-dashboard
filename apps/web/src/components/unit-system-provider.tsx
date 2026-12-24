import { type ReactNode, useMemo, useState } from "react";

import { UnitSystemContext } from "@/hooks/useUnitSystem";
import { readStorage, writeStorage } from "@/lib/storage";
import type { UnitSystem } from "@/lib/units";

const STORAGE_KEY = "unitSystem";

/** Holds the choice, so it works for the visit even when storage is blocked */
export function UnitSystemProvider({ children }: { children: ReactNode }) {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() =>
    readStorage(STORAGE_KEY) === "imperial" ? "imperial" : "metric"
  );

  const value = useMemo(
    () => ({
      unitSystem,
      setUnitSystem: (system: UnitSystem) => {
        setUnitSystem(system);
        writeStorage(STORAGE_KEY, system);
      },
    }),
    [unitSystem]
  );

  return <UnitSystemContext value={value}>{children}</UnitSystemContext>;
}
