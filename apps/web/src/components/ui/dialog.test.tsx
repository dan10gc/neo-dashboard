import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

describe("Dialog", () => {
  it("should render dialog with trigger", async () => {
    await render(
      <Dialog>
        <DialogTrigger>Open Dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog Title</DialogTitle>
            <DialogDescription>Dialog description</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    await expect.element(page.getByText("Open Dialog")).toBeInTheDocument();
  });

  it("should open dialog when trigger is clicked", async () => {
    await render(
      <Dialog>
        <DialogTrigger>Click to open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modal Title</DialogTitle>
            <DialogDescription>This is a modal dialog.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    const trigger = page.getByText("Click to open");
    await userEvent.click(trigger);

    // Dialog content should be visible
    await expect.element(page.getByText("Modal Title")).toBeInTheDocument();
    await expect
      .element(page.getByText("This is a modal dialog."))
      .toBeInTheDocument();
  });
});
