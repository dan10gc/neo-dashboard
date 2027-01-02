import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("should render skeleton component", async () => {
    await render(<Skeleton data-testid="skeleton" />);

    const skeleton = page.getByTestId("skeleton");
    await expect.element(skeleton).toBeInTheDocument();
    await expect.element(skeleton).toHaveAttribute("data-slot", "skeleton");
  });

  it("should apply custom className", async () => {
    await render(<Skeleton className="h-10 w-full" data-testid="skeleton" />);

    const skeleton = page.getByTestId("skeleton");
    await expect.element(skeleton).toHaveClass("h-10", "w-full");
  });
});
