import * as z from "zod";

/** [minutes since start, x, y, z (km), vx, vy, vz (km/s)] */
const pathPointSchema = z.tuple([
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
]);

const pathSchema = z.object({
  /** Draw them with `positionAt` from `@neo-monitor/orbit-math` */
  points: z.array(pathPointSchema),
  /** 3-sigma. `null` when JPL gives none */
  maxUncertaintyKm: z.number().nonnegative().nullable(),
  isUncertain: z.boolean(),
});

const sizeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("measured"), meters: z.number().nonnegative() }),
  z.object({
    kind: z.literal("estimated"),
    minMeters: z.number().nonnegative(),
    maxMeters: z.number().nonnegative(),
  }),
]);

const passSchema = z.object({
  /** JPL's primary designation, such as "2026 YP" or "5693" */
  designation: z.string().min(1),
  fullName: z.string().min(1),
  isPha: z.boolean(),
  /** UTC */
  closestAt: z.iso.datetime(),
  /** 3-sigma, as JPL writes it: "D_HH:MM", "HH:MM" or "< 00:01" */
  closestAtSigma: z.string().nullable(),
  /** `min` and `max` are 3-sigma */
  missDistanceAu: z.object({
    best: z.number().nonnegative(),
    min: z.number().nonnegative(),
    max: z.number().nonnegative(),
  }),
  speedKmPerSecond: z.number().nonnegative(),
  /** Absolute magnitude */
  h: z.number().nullable(),
  /** The brightest it gets in the week. `null` without a path or H */
  brightestMagnitude: z.number().nullable(),
  /** `null` means the size is unknown */
  size: sizeSchema.nullable(),
  /** `null` means the path is not available */
  path: pathSchema.nullable(),
});

/** The response of `GET /api/close-approaches`: the saved week, as facts. */
export const closeApproachesSchema = z.object({
  /** First UTC day, such as "2026-12-26" */
  start: z.iso.date(),
  /** Last UTC day, inclusive */
  end: z.iso.date(),
  /** When JPL was last checked successfully */
  checkedAt: z.iso.datetime(),
  /** In order of closest time, one per asteroid */
  passes: z.array(passSchema),
  /** The Moon's path */
  moon: z.array(pathPointSchema),
  /** Unit vectors from Earth to the Sun, once a day */
  sun: z.array(
    z.object({
      minute: z.number(),
      direction: z.tuple([z.number(), z.number(), z.number()]),
    }),
  ),
});

export type CloseApproaches = z.infer<typeof closeApproachesSchema>;
export type Pass = z.infer<typeof passSchema>;
export type Size = z.infer<typeof sizeSchema>;
export type Path = z.infer<typeof pathSchema>;
export type PathPoint = z.infer<typeof pathPointSchema>;
