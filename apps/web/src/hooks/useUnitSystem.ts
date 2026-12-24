import { createContext, useContext } from "react";

import type { UnitSystem } from "@/lib/units";

interface UnitSystemContextValue {
  unitSystem: UnitSystem;
  setUnitSystem: (system: UnitSystem) => void;
}

export const UnitSystemContext = createContext<UnitSystemContextValue>({
  unitSystem: "metric",
  setUnitSystem: () => {},
});

/** The units the whole app shows sizes and speeds in */
export const useUnitSystem = () => useContext(UnitSystemContext);
