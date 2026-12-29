/** The response of `GET /api/close-approaches`: the saved week, as facts. */
export type CloseApproaches = {
  /** First UTC day, such as "2026-12-26" */
  start: string;
  /** Last UTC day, inclusive */
  end: string;
  /** When JPL was last checked successfully */
  checkedAt: string;
  /** In order of closest time, one per asteroid */
  passes: Pass[];
  /** Empty until paths are added */
  moon: PathPoint[];
  /** Unit vectors from Earth. Empty until paths are added */
  sun: { minute: number; direction: [number, number, number] }[];
};

export type Pass = {
  /** JPL's primary designation, such as "2026 YP" or "5693" */
  designation: string;
  fullName: string;
  isPha: boolean;
  /** UTC */
  closestAt: string;
  /** 3-sigma, as JPL writes it: "D_HH:MM", "HH:MM" or "< 00:01" */
  closestAtSigma: string | null;
  /** `min` and `max` are 3-sigma */
  missDistanceAu: { best: number; min: number; max: number };
  speedKmPerSecond: number;
  /** Absolute magnitude */
  h: number | null;
  brightestMagnitude: number | null;
  /** `null` means the size is unknown */
  size: Size | null;
  /** `null` means the path is not available */
  path: Path | null;
};

export type Size =
  | { kind: "measured"; meters: number }
  | { kind: "estimated"; minMeters: number; maxMeters: number };

export type Path = {
  points: PathPoint[];
  /** 3-sigma. `null` when JPL gives none */
  maxUncertaintyKm: number | null;
  isUncertain: boolean;
};

/** [minutes since start, x, y, z (km), vx, vy, vz (km/s)] */
export type PathPoint = [
  minute: number,
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
];
