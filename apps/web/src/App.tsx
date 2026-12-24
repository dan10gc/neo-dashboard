import { lazy } from "react";
import { Route, Routes } from "react-router";

import { CanonicalLink } from "./components/canonical-link";
import { ErrorBoundary } from "./components/error-boundary";
import { SectionError } from "./components/section-error";
import { UnitSystemProvider } from "./components/unit-system-provider";
import { DashboardRoute } from "./routes/dashboard";
import { NotFound } from "./routes/not-found";
import { Root } from "./routes/root";

const CloseApproachInfo = lazy(() =>
  import("./routes/close-approach-info").then((m) => ({
    default: m.CloseApproachInfo,
  }))
);

function App() {
  return (
    <UnitSystemProvider>
      <Routes>
        <Route path="/" element={<Root />}>
          <Route
            index
            element={
              <>
                <CanonicalLink path="/" />
                <DashboardRoute />
              </>
            }
          />
          <Route
            path="close-approach-info"
            element={
              <>
                <CanonicalLink path="/close-approach-info" />
                <ErrorBoundary
                  section="close-approach-info"
                  fallback={
                    <div className="min-h-screen p-6">
                      <SectionError />
                    </div>
                  }
                >
                  <CloseApproachInfo />
                </ErrorBoundary>
              </>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </UnitSystemProvider>
  );
}

export default App;
