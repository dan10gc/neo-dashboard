import { useEffect } from "react";
import { Link, useLocation } from "react-router";

import { Button } from "@/components/ui/button";

/** Titles the tab and asks crawlers not to index the page while it's shown. */
function useNotFoundMetadata() {
  useEffect(() => {
    // Unknown URLs return HTTP 200, so the robots tag has to say it.
    // index.html has both tags, so change them instead of adding more.
    const robots = document.querySelector<HTMLMetaElement>(
      'meta[name="robots"]'
    );
    const previousTitle = document.title;
    const previousRobots = robots?.content;

    document.title = "Page not found | NEO Monitor";
    if (robots) robots.content = "noindex";

    return () => {
      document.title = previousTitle;
      if (robots && previousRobots !== undefined) {
        robots.content = previousRobots;
      }
    };
  }, []);
}

/** A lost asteroid: its observed path, then the predicted path to where it should be. */
const LostAsteroid = () => (
  <svg
    aria-hidden="true"
    viewBox="60 20 540 420"
    className="block h-auto w-full"
  >
    <circle
      cx="300"
      cy="270"
      r="125"
      fill="none"
      stroke="var(--input)"
      strokeWidth="1.5"
    />
    <circle cx="300" cy="270" r="9" fill="var(--foreground)" />
    <circle cx="362" cy="378.5" r="7" fill="var(--link)" />
    <g
      transform="rotate(-25 300 270)"
      fill="none"
      stroke="var(--other)"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M490 424.7 A200 178.6 0 0 1 202.1 208.9" />
      <path
        d="M202.1 208.9 A200 178.6 0 0 1 519 133.7"
        strokeDasharray="1 9"
      />
    </g>
    <circle cx="185.5" cy="256" r="6" fill="var(--other-foreground)" />
    <g
      className="orbit-search"
      fill="none"
      stroke="var(--link)"
      strokeWidth="2.5"
    >
      <path d="M448 53 V39 H462 M482 39 H496 V53 M496 73 V87 H482 M462 87 H448 V73" />
    </g>
    <g className="font-mono text-[20px] sm:text-[14px]">
      <text x="318" y="275" fill="var(--subtle)">
        Sun
      </text>
      <text x="376" y="396" fill="var(--subtle)">
        Earth
      </text>
      <text x="170" y="261" fill="var(--muted-foreground)" textAnchor="end">
        Last seen
      </text>
      <text x="472" y="114" fill="var(--foreground)" textAnchor="middle">
        Should be here
      </text>
    </g>
  </svg>
);

export function NotFound() {
  const { pathname } = useLocation();
  useNotFoundMetadata();

  return (
    <div className="grid items-center gap-10 px-6 py-14 lg:grid-cols-[2fr_3fr] lg:gap-12">
      <div className="min-w-0">
        <h1 className="font-mono text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl xl:text-5xl">
          Page not found
        </h1>
        <p className="mt-4.5 max-w-[460px] text-lg leading-relaxed text-pretty text-muted-foreground xl:mt-6">
          There's nothing at{" "}
          <span className="inline-block max-w-full font-mono text-[17px] text-foreground wrap-anywhere">
            {pathname}
          </span>
          . The address may be mistyped, or the page may have moved.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button asChild size="lg">
            <Link to="/">See this week's asteroids</Link>
          </Button>
          <Link
            to="/close-approach-info"
            className="text-sm font-medium text-link underline underline-offset-4"
          >
            How alert levels work
          </Link>
        </div>
      </div>
      <div className="min-w-0">
        <LostAsteroid />
        <p className="mt-4 max-w-[500px] text-sm leading-relaxed text-subtle">
          Asteroids get lost too. Astronomers find them again by searching where
          the orbit says they should be.
        </p>
      </div>
    </div>
  );
}
