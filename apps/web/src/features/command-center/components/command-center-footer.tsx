import { Link } from "react-router";

import { trackEvent } from "@/lib/analytics";

// As tall as the footer, so the links are big enough to tap
const linkClass =
  "flex h-full items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";

/** One line under the page at `/`. The other pages have a larger footer. */
export const CommandCenterFooter = () => (
  // The line is a shadow, as a border would make the links shorter. `relative`
  // keeps it above the page, but sideways the alert is over its left end.
  // The links must fit in the room that beside-footer.ts leaves
  <footer className="relative flex h-11 shrink-0 items-center justify-center gap-5 bg-card text-[13px] text-subtle shadow-[0_-1px_0_var(--border)] sideways:static sideways:justify-end sideways:pr-4 wide:h-8 wide:gap-7">
    <p className="flex h-full items-center gap-1">
      Built by
      <a
        href="https://danielgc.design"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        Daniel Gonzalez
      </a>
    </p>
    <a
      href="https://github.com/dan10gc/neo-dashboard"
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      GitHub
    </a>
    <Link
      to="/close-approach-info"
      onClick={() =>
        trackEvent("understanding_alerts_clicked", {
          source: "footer",
          from_page: "dashboard",
        })
      }
      className={linkClass}
    >
      Alert levels
    </Link>
  </footer>
);
