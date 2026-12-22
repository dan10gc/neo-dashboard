import { Satellite } from "lucide-react";
import { NavLink, useLocation } from "react-router";

import { cn } from "@/lib/utils";

// The current page's link sits on the bar's bottom border
const itemClass =
  "-mb-px flex items-center border-b-2 border-transparent aria-[current=page]:border-link";

const pageLinkClass = cn(
  itemClass,
  "px-3 font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground"
);

/** The bar at the top of every page. On mobile, the title is the dashboard link. */
export const SiteNav = () => {
  // On desktop the dashboard has its own title, and the alert levels page has
  // one at every size, so this is only a heading where nothing else is
  const Title = useLocation().pathname === "/" ? "h1" : "p";

  return (
    <nav aria-label="Main" className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-7xl items-stretch justify-between px-6 lg:h-12 lg:justify-start">
        <NavLink to="/" end className={cn(itemClass, "gap-3 lg:hidden")}>
          <Satellite aria-hidden className="size-6 shrink-0 text-bracket" />
          <div>
            <Title className="font-mono text-base leading-5 font-bold uppercase tracking-widest">
              NEO Monitor
            </Title>
            <p className="font-mono text-[10px] leading-4 uppercase tracking-wide text-muted-foreground">
              Real-time asteroid tracking
            </p>
          </div>
        </NavLink>
        <NavLink to="/" end className={cn(pageLinkClass, "hidden lg:flex")}>
          Dashboard
        </NavLink>
        <NavLink
          to="/close-approach-info"
          className={cn(pageLinkClass, "-mr-3 shrink-0 lg:mr-0")}
        >
          Alert levels
        </NavLink>
        <p className="eyebrow ml-auto hidden self-center lg:block">
          Open data · NASA JPL
        </p>
      </div>
    </nav>
  );
};
