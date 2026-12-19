/**
 * Equipment types for observing asteroids
 */
export type EquipmentType = "naked-eye" | "binoculars" | "telescope-8" | "telescope-12";

export interface EquipmentRequirement {
  type: EquipmentType;
  label: string;
  shortLabel: string;
}

/**
 * Determine required equipment based on apparent magnitude
 *
 * Magnitude scale (lower = brighter):
 * - Naked eye limit: ~6 mag (dark skies)
 * - Binoculars: ~10 mag
 * - 8" telescope: ~14 mag
 * - 12"+ telescope: 14+ mag
 */
export function getRequiredEquipment(magnitude: number): EquipmentRequirement {
  if (magnitude < 6) {
    return {
      type: "naked-eye",
      label: "NAKED EYE (EXCEPTIONAL!)",
      shortLabel: "NAKED EYE",
    };
  } else if (magnitude < 10) {
    return {
      type: "binoculars",
      label: "BINOCULARS",
      shortLabel: "BINOCULARS",
    };
  } else if (magnitude < 14) {
    return {
      type: "telescope-8",
      label: "TELESCOPE (8\"+)",
      shortLabel: "TELESCOPE",
    };
  } else {
    return {
      type: "telescope-12",
      label: "LARGE TELESCOPE (12\"+)",
      shortLabel: "LARGE SCOPE",
    };
  }
}

/**
 * Count asteroids by equipment type
 */
export function countByEquipment(magnitudes: number[]): {
  telescopeCount: number;
  binocularsCount: number;
  nakedEyeCount: number;
} {
  let telescopeCount = 0;
  let binocularsCount = 0;
  let nakedEyeCount = 0;

  for (const mag of magnitudes) {
    const equipment = getRequiredEquipment(mag);

    if (equipment.type === "naked-eye") {
      nakedEyeCount++;
    } else if (equipment.type === "binoculars") {
      binocularsCount++;
    } else {
      telescopeCount++;
    }
  }

  return {
    telescopeCount,
    binocularsCount,
    nakedEyeCount,
  };
}
