import { ArrowLeftRight } from 'lucide-react';

interface UnitToggleProps {
  currentUnit: string;
  onToggle: () => void;
  ariaLabel?: string;
}

/**
 * Toggle button for cycling through unit options
 * Displays current unit and arrow icon
 */
export const UnitToggle = ({
  currentUnit,
  onToggle,
  ariaLabel
}: UnitToggleProps) => (
  <button
    onClick={onToggle}
    className="text-xs px-2 py-1 rounded bg-secondary hover:bg-input/50
               text-muted-foreground hover:text-foreground transition-colors
               border border-input font-mono uppercase tracking-wider
               flex items-center gap-1"
    aria-label={ariaLabel || `Toggle unit from ${currentUnit}`}
  >
    {currentUnit}
    <ArrowLeftRight className="h-3 w-3" />
  </button>
);
