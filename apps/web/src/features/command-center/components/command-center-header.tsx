import { Satellite } from "lucide-react";

/** The slim header of the page at `/` */
export const CommandCenterHeader = () => (
  <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 wide:px-6">
    <Satellite aria-hidden className="size-6 shrink-0 text-bracket" />
    <h1 className="font-mono text-base font-bold tracking-widest whitespace-nowrap uppercase">
      NEO Monitor
    </h1>
    <p className="hidden text-sm text-muted-foreground wide:block">
      See what's passing Earth this week
    </p>
    <p className="ml-auto hidden font-mono text-xs text-subtle wide:block">
      Data: NASA/JPL
    </p>
  </header>
);
