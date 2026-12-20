import { type ReactNode, Suspense } from "react";

import { ErrorBoundary } from "./error-boundary";
import { SectionError } from "./section-error";

interface LazySectionProps {
  /** Identifies the section in error reports */
  name: string;
  skeleton: ReactNode;
  children: ReactNode;
}

/** Loads part of a page on its own, so a slow or failed chunk doesn't affect the rest. */
export function LazySection({ name, skeleton, children }: LazySectionProps) {
  return (
    <ErrorBoundary section={name} fallback={<SectionError />}>
      <Suspense fallback={skeleton}>{children}</Suspense>
    </ErrorBoundary>
  );
}
