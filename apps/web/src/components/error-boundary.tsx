import { AlertTriangle, RotateCw } from "lucide-react";
import posthog from "posthog-js";
import { Component, type ErrorInfo, type ReactNode } from "react";

import { Button } from "./ui/button";
import { Card } from "./ui/card";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  /** Part of the page this guards, included in the error report */
  section?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    posthog.captureException(error, {
      errorInfo,
      section: this.props.section,
    });
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-background text-foreground p-6 flex items-center justify-center">
          <Card className="border-destructive/50 p-8 max-w-lg">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <AlertTriangle className="h-10 w-10 text-destructive flex-shrink-0" />
              <div>
                <h2 className="font-mono text-xl font-bold text-destructive uppercase tracking-wider">
                  System Error
                </h2>
                <p className="font-mono text-xs text-destructive uppercase tracking-wide mt-0.5">
                  Critical Failure Detected
                </p>
              </div>
            </div>

            {/* Message */}
            <div className="mb-6 p-4 bg-background/50 border-l-4 border-destructive rounded-sm">
              <p className="text-muted-foreground text-sm leading-relaxed">
                A critical error has occurred in the monitoring system. This
                could be due to data corruption, network failure, or API
                unavailability.
              </p>
            </div>

            {/* Error Details */}
            {this.state.error && (
              <details className="mb-6 group">
                <summary className="font-mono cursor-pointer text-muted-foreground hover:text-foreground text-xs uppercase tracking-wider font-bold transition-colors flex items-center gap-2">
                  <span className="inline-block w-2 h-2 bg-destructive rounded-full animate-pulse"></span>
                  Technical Diagnostics
                </summary>
                <div className="mt-3 p-4 bg-background/50 border border-border rounded-sm">
                  <div className="eyebrow mb-2">
                    Error Log:
                  </div>
                  <pre className="text-xs text-destructive font-mono overflow-auto max-h-32">
                    {this.state.error.message}
                  </pre>
                  {this.state.error.stack && (
                    <>
                      <div className="eyebrow mb-2 mt-4">
                        Stack Trace:
                      </div>
                      <pre className="text-xs text-subtle font-mono overflow-auto max-h-32">
                        {this.state.error.stack}
                      </pre>
                    </>
                  )}
                </div>
              </details>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 flex-wrap">
              <Button
                variant="destructive"
                onClick={() => window.location.reload()}
                className="font-mono text-xs font-semibold uppercase tracking-wider"
              >
                <RotateCw className="h-4 w-4" />
                Restart System
              </Button>
              <Button
                variant="outline"
                onClick={() => window.history.back()}
                className="font-mono text-xs font-semibold uppercase tracking-wider"
              >
                Go Back
              </Button>
            </div>

            {/* Status Footer */}
            <div className="mt-6 pt-4 border-t border-border">
              <div className="eyebrow">
                <span className="text-destructive">●</span> System Status: OFFLINE
              </div>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}