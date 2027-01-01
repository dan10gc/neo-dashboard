import type { ReactNode } from "react";

import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";

import { UnitSwitch } from "./unit-switch";

interface AboutProps {
  /** Such as "Updated 40m ago". `undefined` without a week to show */
  dataAge?: string;
}

/** The units, where the data comes from, and which asteroids it covers */
export function About({ dataAge }: AboutProps) {
  const isMotionReduced = useMediaQuery(REDUCED_MOTION_QUERY);

  return (
    <>
      <Section title="Units">
        <UnitSwitch />
        <p>
          Changes sizes and speeds. Miss distances are always in lunar distances
          (LD). 1 LD is 384,400 km, the Moon's average distance from Earth.
        </p>
      </Section>
      <Section title="Data">
        <p>
          The data comes from NASA's{" "}
          <a
            href="https://ssd.jpl.nasa.gov/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link underline underline-offset-4"
          >
            Jet Propulsion Laboratory
          </a>{" "}
          (JPL). Positions are calculated from each asteroid's measured orbit, not
          observed live.
        </p>
        {dataAge && <p className="text-foreground">{dataAge}</p>}
      </Section>
      <Section title="Which asteroids">
        <p>
          Every known asteroid that passes within 0.2 AU of Earth (about 78 LD)
          over 7 days, starting today in UTC. Farther passes are left out, because
          JPL's list is incomplete beyond that distance.
        </p>
      </Section>
      {isMotionReduced && (
        <Section title="Motion">
          <p>
            Your device asks for reduced motion, so the view doesn't turn by
            itself.
          </p>
        </Section>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-b border-border py-6 text-sm leading-relaxed text-muted-foreground last:border-b-0">
      <h3 className="eyebrow">{title}</h3>
      {children}
    </section>
  );
}
