import { Suspense } from "react";
import { Outlet } from "react-router";

import { PageLayout } from "../components/layout/page-layout";

export function Root() {
  return (
    <PageLayout>
      {/* Stays mounted across routes, so a link click keeps the current page
          until the next one is ready. Only direct visits see the fallback. */}
      <Suspense fallback={<div className="min-h-screen" />}>
        <Outlet />
      </Suspense>
    </PageLayout>
  );
}
