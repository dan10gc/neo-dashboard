import type { ReactNode } from "react";

import { useCurrentMinute } from "@/hooks/useNow";
import { formatAge } from "@/lib/data-status";

import { UnitSwitch } from "./unit-switch";

interface AboutProps {
  /** When JPL was last checked. Without data there is no age to show */
  checkedAt?: string;
}

/** The units, where the data comes from, and which asteroids it covers */
export function About({ checkedAt }: AboutProps) {
  const now = useCurrentMinute();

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
        {checkedAt && (
          <p className="text-foreground">
            Updated {formatAge(now - Date.parse(checkedAt))}
          </p>
        )}
      </Section>
      <Section title="Which asteroids">
        <p>
          Every known asteroid that passes within 0.2 AU of Earth (about 78 LD)
          over 7 days, starting today in UTC. Farther passes are left out, because
          JPL's list is incomplete beyond that distance.
        </p>
      </Section>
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
