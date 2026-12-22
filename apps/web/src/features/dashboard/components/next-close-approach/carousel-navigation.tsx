import { ChevronLeft, ChevronRight } from "lucide-react";

interface CarouselNavigationProps {
  currentIndex: number;
  totalApproaches: number;
  onNext: () => void;
  onPrevious: () => void;
  onGoToIndex: (index: number) => void;
}
export const CarouselNavigation = ({
  currentIndex,
  totalApproaches,
  onNext,
  onPrevious,
  onGoToIndex,
}: CarouselNavigationProps) => {
  return (
    <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
      {/* Carousel Indicators - Bottom Left */}
      <div className="flex gap-2">
        {Array.from({ length: totalApproaches }, (_, index) => (
          <button
            key={index}
            onClick={() => onGoToIndex(index)}
            className={`h-1.5 rounded-full transition-all ${
              index === currentIndex
                ? "w-8 bg-bracket"
                : "w-1.5 bg-input hover:bg-bracket"
            }`}
            aria-label={`Go to approach ${index + 1}`}
          />
        ))}
      </div>

      {/* Arrow Navigation - Bottom Right */}
      <div className="flex items-center gap-2">
        <button
          onClick={onPrevious}
          className="p-1 hover:bg-accent rounded transition-colors"
          aria-label="Previous approach"
        >
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <button
          onClick={onNext}
          className="p-1 hover:bg-accent rounded transition-colors"
          aria-label="Next approach"
        >
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};
