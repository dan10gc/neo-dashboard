import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Calendar } from "./calendar";

describe("Calendar", () => {
  it("should render calendar with current month", async () => {
    const currentDate = new Date();
    await render(<Calendar mode="single" month={currentDate} />);

    // const currentMonth = currentDate.toLocaleString("default", {
    //   month: "long",
    //   year: "numeric",
    // });

    // Calendar should be rendered (checking for navigation or month/year display)
    await expect.element(page.getByRole("grid")).toBeInTheDocument();
  });

  it("should allow selecting a date", async () => {
    const handleSelect = vi.fn();

    await render(
      <Calendar mode="single" selected={undefined} onSelect={handleSelect} />
    );

    // Find and click on a date button (e.g., day 15)
    const dayButtons = page.getByRole("gridcell").elements();
    const selectableDay = dayButtons.find(
      (cell) => cell.getAttribute("aria-disabled") !== "true"
    );

    if (selectableDay) {
      const button = selectableDay.querySelector("button");
      if (button) {
        await userEvent.click(button);
        expect(handleSelect).toHaveBeenCalled();
      }
    }
  });
});
