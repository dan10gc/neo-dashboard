import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Popover, PopoverContent, PopoverTrigger } from "./popover";

describe("Popover", () => {
  it("should render popover with trigger", async () => {
    await render(
      <Popover>
        <PopoverTrigger>Open Popover</PopoverTrigger>
        <PopoverContent>Popover content here</PopoverContent>
      </Popover>
    );

    await expect.element(page.getByText("Open Popover")).toBeInTheDocument();
  });

  it("should show popover content when trigger is clicked", async () => {
    await render(
      <Popover>
        <PopoverTrigger>Click me</PopoverTrigger>
        <PopoverContent>This is popover content</PopoverContent>
      </Popover>
    );

    const trigger = page.getByText("Click me");
    await userEvent.click(trigger);

    // Popover content should be visible
    await expect
      .element(page.getByText("This is popover content"))
      .toBeInTheDocument();
  });
});
