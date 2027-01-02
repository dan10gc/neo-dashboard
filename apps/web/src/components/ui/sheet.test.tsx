import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

describe("Sheet", () => {
  it("should render sheet with trigger", async () => {
    await render(
      <Sheet>
        <SheetTrigger>Open Sheet</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Sheet Title</SheetTitle>
            <SheetDescription>Sheet description</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    );

    await expect.element(page.getByText("Open Sheet")).toBeInTheDocument();
  });

  it("should open sheet when trigger is clicked", async () => {
    await render(
      <Sheet>
        <SheetTrigger>Click to open</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Side Panel</SheetTitle>
            <SheetDescription>This is a side sheet.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    );

    const trigger = page.getByText("Click to open");
    await userEvent.click(trigger);

    // Sheet content should be visible
    await expect.element(page.getByText("Side Panel")).toBeInTheDocument();
    await expect
      .element(page.getByText("This is a side sheet."))
      .toBeInTheDocument();
  });
});
