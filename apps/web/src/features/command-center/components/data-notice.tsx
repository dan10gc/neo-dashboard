/**
 * Says that an earlier week is shown. Always rendered, so screen readers announce
 * the text when it appears.
 */
export const DataNotice = ({
  dates,
}: {
  /** Such as "Dec 26 – Jan 1". Without them there is no notice */
  dates: string | undefined;
}) => (
  <div aria-live="polite" className="shrink-0">
    {dates && (
      <p className="border-b border-border bg-secondary px-4 py-2 text-sm text-pretty text-foreground wide:px-6">
        Showing {dates}. We couldn't get newer data, so recently found asteroids
        may be missing.
      </p>
    )}
  </div>
);
