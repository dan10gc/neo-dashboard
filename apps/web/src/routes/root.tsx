import { Suspense } from "react";
import { Outlet } from "react-router";

import { PageLayout } from "../components/layout/page-layout";

export function Root() {
  return (
    // Stays mounted across routes, so a link click keeps the current page until
    // the next one is ready. Only direct visits see the fallback, and only the
    // pages in this layout load late.
    <Suspense
      fallback={
        <PageLayout>
          <div className="min-h-screen" />
        </PageLayout>
      }
    >
      <Outlet />
    </Suspense>
  );
}
