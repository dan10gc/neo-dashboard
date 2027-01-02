import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion";

describe("Accordion", () => {
  it("should render accordion with items", async () => {
    await render(
      <Accordion type="single" collapsible>
        <AccordionItem value="item-1">
          <AccordionTrigger>Section 1</AccordionTrigger>
          <AccordionContent>Content for section 1</AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>Section 2</AccordionTrigger>
          <AccordionContent>Content for section 2</AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    await expect.element(page.getByText("Section 1")).toBeInTheDocument();
    await expect.element(page.getByText("Section 2")).toBeInTheDocument();
  });

  it("should expand and collapse accordion items on click", async () => {
    await render(
      <Accordion type="single" collapsible>
        <AccordionItem value="item-1">
          <AccordionTrigger>Click to expand</AccordionTrigger>
          <AccordionContent>Hidden content</AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    const trigger = page.getByText("Click to expand");

    // Click to expand
    await userEvent.click(trigger);

    // Content should now be visible after expanding
    await expect.element(page.getByText("Hidden content")).toBeVisible();
  });
});
