import { HelpCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card } from "./ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";

interface StatsCardProps {
  label: string;
  value: string | number;
  isHazard?: boolean;
  tooltip?: string;
  icon?: LucideIcon;
}

/**
 * StatsCard component to display key statistics
 * @param {StatsCardProps} props
 * @returns A styled card component
 */
export const StatsCard = ({
  label,
  value,
  isHazard = false,
  tooltip,
  icon: Icon,
}: StatsCardProps) => {
  return (
    <Card
      className="p-6"
    >
      <div className="flex items-center gap-2 mb-2">
        {Icon && (
          <Icon
            size={18}
            className={isHazard ? "text-pha" : "text-bracket"}
          />
        )}
        <p className="font-mono text-muted-foreground font-bold text-md uppercase tracking-wider">
          {label}
        </p>
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle
                  size={16}
                  className="text-muted-foreground hover:text-foreground cursor-help transition-colors"
                  data-testid="tooltip-icon"
                />
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-bold text-xs">{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      <p
        className={`font-mono text-4xl font-bold ${
          isHazard ? "text-pha" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </Card>
  );
};
