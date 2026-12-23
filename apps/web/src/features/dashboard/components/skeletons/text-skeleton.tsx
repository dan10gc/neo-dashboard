import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Invisible text that wraps at the same widths as the real label */
export function TextSkeleton({
  className,
  children,
}: {
  className?: string;
  children: string;
}) {
  return (
    <Skeleton
      aria-hidden
      className={cn(
        "w-fit text-xs uppercase tracking-wider font-mono text-transparent select-none",
        className
      )}
    >
      {children}
    </Skeleton>
  );
}
