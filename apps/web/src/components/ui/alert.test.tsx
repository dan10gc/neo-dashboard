import { AlertCircle } from "lucide-react";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Alert, AlertDescription, AlertTitle } from "./alert";

describe("Alert", () => {
  it("should render alert with title and description", async () => {
    await render(
      <Alert>
        <AlertTitle>Alert Title</AlertTitle>
        <AlertDescription>This is an alert description.</AlertDescription>
      </Alert>
    );

    await expect.element(page.getByText("Alert Title")).toBeInTheDocument();
    await expect
      .element(page.getByText("This is an alert description."))
      .toBeInTheDocument();
  });

  it("should apply destructive variant", async () => {
    await render(
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Something went wrong.</AlertDescription>
      </Alert>
    );

    const alert = page.getByRole("alert");
    await expect.element(alert).toBeInTheDocument();
    await expect.element(page.getByText("Error")).toBeInTheDocument();
    await expect
      .element(page.getByText("Something went wrong."))
      .toBeInTheDocument();
  });
});
