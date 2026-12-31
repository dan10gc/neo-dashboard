import { AlertTriangle, RotateCw } from "lucide-react";

import { Button } from "./ui/button";
import { Card } from "./ui/card";

interface SectionErrorProps {
  message?: string;
}

/** Compact fallback for one part of a page. Chunks deleted by a deploy only come back with a reload. */
export function SectionError({
  message = "This section couldn't load",
}: SectionErrorProps) {
  return (
    <Card
      role="alert"
      className="border-destructive/50 p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
        >
          <RotateCw className="h-4 w-4" />
          Reload
        </Button>
      </div>
    </Card>
  );
}
