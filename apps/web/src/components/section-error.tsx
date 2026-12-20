import { AlertTriangle, RotateCw } from "lucide-react";

import { Card } from "./ui/card";

/** Compact fallback for one part of a page. Chunks deleted by a deploy only come back with a reload. */
export function SectionError() {
  return (
    <Card
      role="alert"
      className="bg-zinc-800/50 border-2 border-red-800/50 p-6 rounded-sm font-mono"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
          <p className="text-sm text-zinc-300">This section couldn't load</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 px-4 py-2 text-zinc-100 bg-zinc-700 hover:bg-zinc-600 rounded-sm transition-colors uppercase text-xs tracking-wider font-bold border-2 border-zinc-600"
        >
          <RotateCw className="h-4 w-4" />
          Reload
        </button>
      </div>
    </Card>
  );
}
