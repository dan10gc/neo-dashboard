import { Suspense, lazy } from "react";

import { ErrorBoundary } from "@/components/error-boundary";
import { SectionError } from "@/components/section-error";

import type { SceneProps } from "./scene";

const Scene = lazy(() => import("./scene").then((m) => ({ default: m.Scene })));

/**
 * The 3D scene, in the space of its nearest positioned parent. It loads after
 * the page, and a failure only takes its own place.
 */
export const SceneArea = (props: SceneProps) => (
  <div className="absolute inset-0">
    <ErrorBoundary
      section="scene"
      fallback={
        <Centered>
          <SectionError message="The 3D view couldn't load" />
        </Centered>
      }
    >
      <Suspense
        fallback={
          <Centered>
            <p className="text-muted-foreground">Loading the 3D view…</p>
          </Centered>
        }
      >
        <Scene {...props} />
      </Suspense>
    </ErrorBoundary>
  </div>
);

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="flex size-full items-center justify-center p-6">
    {children}
  </div>
);
