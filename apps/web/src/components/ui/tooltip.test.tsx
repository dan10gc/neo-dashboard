import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { findAll } from "@/test/locators";


import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

describe("Tooltip", () => {
  it("should render tooltip trigger", async () => {
    await render(
      <Tooltip>
        <TooltipTrigger>Hover me</TooltipTrigger>
        <TooltipContent>Tooltip text</TooltipContent>
      </Tooltip>
    );

    await expect.element(page.getByText("Hover me")).toBeInTheDocument();
  });

  it("should show tooltip on hover", async () => {
    await render(
      <Tooltip>
        <TooltipTrigger>Hover for info</TooltipTrigger>
        <TooltipContent>Additional information</TooltipContent>
      </Tooltip>
    );

    const trigger = page.getByText("Hover for info");
    await userEvent.hover(trigger);

    // Tooltip content should be visible after hover (findAllByText since tooltip has accessibility duplicate)
    const tooltips = await findAll(page.getByText("Additional information"));
    expect(tooltips.length).toBeGreaterThan(0);
  });
});
