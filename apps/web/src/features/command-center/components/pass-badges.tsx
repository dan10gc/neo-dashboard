import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CHIP = "rounded-[3px] font-mono font-semibold tracking-wider uppercase";

/** The shape says the same as the colour: see docs/adr/0002 */
export function KindBadge({ isPha }: { isPha: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        CHIP,
        isPha
          ? "border-pha/50 bg-pha/10 text-pha"
          : "border-other/50 bg-other/10 text-other-foreground"
      )}
    >
      <span aria-hidden>{isPha ? "◆" : "●"}</span> {isPha ? "PHA" : "Other"}
    </Badge>
  );
}

/** The closest pass of the week shown, which can be an earlier one */
export function ClosestBadge({ isThisWeek }: { isThisWeek: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(CHIP, "border-foreground/50 bg-foreground/10")}
    >
      {isThisWeek ? "Closest this week" : "Closest"}
    </Badge>
  );
}
