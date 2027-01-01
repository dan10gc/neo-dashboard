import { Info, Satellite } from "lucide-react";
import type { ComponentProps, RefObject } from "react";

import { cn } from "@/lib/utils";

import type { HeaderPanelName, PanelName } from "../hooks/use-panel";

interface CommandCenterHeaderProps {
  /** `undefined` until the week has loaded */
  trackedCount: number | undefined;
  /** Such as "Updated 40m ago". `undefined` without a week to show */
  dataAge: string | undefined;
  openPanel: PanelName | null;
  onTogglePanel: (panel: HeaderPanelName) => void;
  passesButtonRef: RefObject<HTMLButtonElement | null>;
  aboutButtonRef: RefObject<HTMLButtonElement | null>;
}

/** The slim header of the page at `/` */
export const CommandCenterHeader = ({
  trackedCount,
  dataAge,
  openPanel,
  onTogglePanel,
  passesButtonRef,
  aboutButtonRef,
}: CommandCenterHeaderProps) => (
  <header className="flex h-14 shrink-0 items-center gap-3 max-[22.5rem]:gap-1.5 border-b border-border bg-card pr-1 pl-4 sideways:h-11 wide:pr-4 wide:pl-6">
    {/* No room for it on the narrowest phones */}
    <Satellite
      aria-hidden
      className="size-6 shrink-0 text-bracket max-[22.5rem]:hidden"
    />
    {/* On phones the data's age is under the title, and wraps if it has to */}
    <div className="wide:contents">
      <h1 className="font-mono text-base font-bold tracking-widest whitespace-nowrap uppercase max-wide:leading-5">
        NEO Monitor
      </h1>
      {dataAge && (
        <p className="text-xs text-muted-foreground max-wide:leading-tight max-[22.5rem]:text-[11px] wide:whitespace-nowrap wide:order-1 wide:ml-auto wide:font-mono">
          {dataAge}
        </p>
      )}
    </div>
    <p className="hidden text-sm text-muted-foreground wide:block">
      See what's passing Earth this week
    </p>
    <p
      className={cn(
        "order-1 hidden font-mono text-xs text-subtle wide:block",
        dataAge ? "wide:ml-3" : "wide:ml-auto"
      )}
    >
      Data: NASA/JPL
    </p>
    <div className="order-1 flex items-center max-wide:ml-auto">
      {trackedCount !== undefined && (
        <PanelButton
          ref={passesButtonRef}
          aria-expanded={openPanel === "passes"}
          onClick={() => onTogglePanel("passes")}
          className="px-2 text-sm font-medium whitespace-nowrap wide:px-3"
        >
          All passes · {trackedCount}
        </PanelButton>
      )}
      <PanelButton
        ref={aboutButtonRef}
        aria-label="About"
        aria-expanded={openPanel === "about"}
        onClick={() => onTogglePanel("about")}
        className="w-11"
      >
        <Info aria-hidden className="size-5" />
      </PanelButton>
    </div>
  </header>
);

const PanelButton = ({ className, ...props }: ComponentProps<"button">) => (
  <button
    type="button"
    aria-haspopup="dialog"
    className={cn(
      "flex h-11 cursor-pointer items-center justify-center rounded-md text-link outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-expanded:text-foreground",
      className
    )}
    {...props}
  />
);
