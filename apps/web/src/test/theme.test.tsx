import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Expected colours are the ones in docs/design/DECISIONS.md
describe("theme", () => {
  it("draws cards as panels with a border and two corner brackets", async () => {
    await render(<Card>Panel</Card>);
    const panel = page.getByText("Panel");

    await expect.element(panel).toHaveStyle({
      backgroundColor: "rgb(16, 18, 26)",
      borderColor: "rgb(27, 52, 66)",
      borderWidth: "1px",
    });
    const topLeft = getComputedStyle(panel.element(), "::before");
    expect(topLeft.borderTopColor).toBe("rgb(46, 127, 153)");
    expect([topLeft.borderTopWidth, topLeft.borderLeftWidth]).toEqual(["2px", "2px"]);
    const bottomRight = getComputedStyle(panel.element(), "::after");
    expect(bottomRight.borderBottomColor).toBe("rgb(46, 127, 153)");
    expect([bottomRight.borderBottomWidth, bottomRight.borderRightWidth]).toEqual(["2px", "2px"]);

    // The panel is rounded, but the brackets are square and sit 4px outside it
    expect(topLeft.borderRadius).toBe("0px");
    expect(bottomRight.borderRadius).toBe("0px");
    expect([topLeft.top, topLeft.left]).toEqual(["-5px", "-5px"]);
    expect([bottomRight.bottom, bottomRight.right]).toEqual(["-5px", "-5px"]);
  });

  it("doesn't draw outline buttons in white", async () => {
    await render(<Button variant="outline">Enable location</Button>);
    const button = page.getByRole("button");

    await expect.element(button).toHaveStyle({ color: "rgb(242, 244, 248)" });
    expect(getComputedStyle(button.element()).backgroundColor).not.toBe(
      "rgb(255, 255, 255)"
    );
  });

  it("uses Inter for body text and IBM Plex Mono for numbers", async () => {
    await render(
      <p>
        Closest <span className="font-mono">22.3 LD</span>
      </p>
    );

    expect(
      getComputedStyle(page.getByText(/^Closest/).element()).fontFamily
    ).toMatch(/^Inter/);
    expect(
      getComputedStyle(page.getByText("22.3 LD").element()).fontFamily
    ).toMatch(/^"IBM Plex Mono"/);
  });
});
