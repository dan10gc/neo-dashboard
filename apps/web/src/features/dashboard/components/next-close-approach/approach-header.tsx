import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface ApproachHeaderProps {
  currentIndex: number;
  totalApproaches: number;
  isPotentiallyHazardous: boolean;
}

export const ApproachHeader = ({
  currentIndex,
  totalApproaches,
  isPotentiallyHazardous,
}: ApproachHeaderProps) => {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <h3 className="section-title">
          Close Approaches
        </h3>
        <span className="text-xs text-subtle font-mono">
          {currentIndex + 1} / {totalApproaches}
        </span>
      </div>
      {isPotentiallyHazardous && (
        <Badge
          variant="outline"
          className="border-pha/50 bg-pha/10 font-mono text-pha"
        >
          <AlertTriangle className="h-3 w-3" />
          PHA
        </Badge>
      )}
    </div>
  );
};
