import { Button } from "@/components/ui/button";
import { getJplRecordUrl } from "@/lib/asteroid-link";

interface AsteroidNotInWeekProps {
  /** A link's text, after `parseDesignation` has checked it */
  designation: string;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  onSeePasses: () => void;
}

/** What the details say for a link to an asteroid that the week doesn't have */
export function AsteroidNotInWeek({
  designation,
  earlierDates,
  onSeePasses,
}: AsteroidNotInWeekProps) {
  return (
    <div className="space-y-5 pt-5">
      <h3 className="font-mono text-[22px] leading-tight font-bold text-foreground">
        {designation}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {earlierDates
          ? `${designation} isn't in the passes for ${earlierDates}. Its pass may be on another date, or it may have a new name.`
          : `${designation} isn't in this week's passes. Its pass may have ended, or it may have a new name.`}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button className="h-11" onClick={onSeePasses}>
          {earlierDates
            ? `See the passes for ${earlierDates}`
            : "See this week's passes"}
        </Button>
        <a
          href={getJplRecordUrl(designation)}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 text-sm text-link underline underline-offset-4"
        >
          {designation} at JPL
        </a>
      </div>
    </div>
  );
}
