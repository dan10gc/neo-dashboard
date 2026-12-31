import { formatUtcDate } from "@/lib/dates";
import type { CurvePoint, DayDistance } from "@/lib/transformers";
import { cn } from "@/lib/utils";

interface WeekCurveProps {
  curve: CurvePoint[];
  days: DayDistance[];
  isPha: boolean;
  /** Dashes the line, as the asteroid could be some way off it */
  isUncertain: boolean;
}

const percent = (fraction: number) => `${(fraction * 100).toFixed(2)}%`;

/**
 * An asteroid's distance from Earth through the week, next to the Moon's. Hidden
 * from screen readers, so always show the distances as text beside it.
 */
export function WeekCurve({ curve, days, isPha, isUncertain }: WeekCurveProps) {
  const lastMinute = curve.at(-1)!.minute;
  // From 0, or a small change would look like a close approach. The Moon always
  // fits, with a little room above the highest point
  const top = 1.08 * Math.max(1, ...curve.map((point) => point.lunarDistances));
  const across = (minute: number) => minute / lastMinute;
  const down = (lunarDistances: number) => 1 - lunarDistances / top;

  const closest = curve.find((point) => point.isClosest)!;
  const closestDay = Math.min(
    Math.floor(across(closest.minute) * days.length),
    days.length - 1
  );

  return (
    <div aria-hidden data-testid="week-curve" className="mb-3 font-mono">
      <div className="relative h-28 border-b border-bracket">
        <div
          className="absolute inset-y-0 bg-foreground/8"
          style={{
            left: percent(closestDay / days.length),
            width: percent(1 / days.length),
          }}
        />
        <div
          className="absolute inset-x-0 border-t border-dashed border-subtle"
          style={{ top: percent(down(1)) }}
        >
          {/* Away from the closest point, where the line can be this low */}
          <span
            className={cn(
              "absolute bottom-0.5 text-[11px] leading-none text-subtle",
              across(closest.minute) < 0.5 ? "right-0" : "left-0"
            )}
          >
            Moon, 1 LD
          </span>
        </div>
        {/* Stretched to fit, so only the line is drawn in it */}
        <svg
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <polyline
            points={curve
              .map(
                ({ minute, lunarDistances }) =>
                  `${across(minute).toFixed(4)},${down(lunarDistances).toFixed(4)}`
              )
              .join(" ")}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth={2}
            strokeDasharray={isUncertain ? "5 4" : undefined}
            className={isPha ? "stroke-pha" : "stroke-other-foreground"}
          />
        </svg>
        <span
          className="absolute size-3 -translate-1/2 rounded-full border-2 border-foreground bg-card"
          style={{
            left: percent(across(closest.minute)),
            top: percent(down(closest.lunarDistances)),
          }}
        />
      </div>
      <div className="flex text-center text-[11px] leading-tight text-subtle">
        {days.map(({ date }, index) => (
          <span
            key={date}
            className={cn(
              "flex-1 py-1",
              index === closestDay &&
                "bg-foreground/8 font-semibold text-foreground"
            )}
          >
            {formatUtcDate(date, { weekday: "short" })}
            <span className="block">{formatUtcDate(date, { day: "numeric" })}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
