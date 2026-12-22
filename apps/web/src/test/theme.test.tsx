import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Expected colours are the ones in docs/design/DECISIONS.md
describe("theme", () => {
  it("draws cards as panels with a border and two corner brackets", () => {
    render(<Card>Panel</Card>);
    const panel = screen.getByText("Panel");

    expect(panel).toHaveStyle({
      backgroundColor: "rgb(16, 18, 26)",
      borderColor: "rgb(27, 52, 66)",
      borderWidth: "1px",
    });
    const topLeft = getComputedStyle(panel, "::before");
    expect(topLeft.borderTopColor).toBe("rgb(46, 127, 153)");
    expect([topLeft.borderTopWidth, topLeft.borderLeftWidth]).toEqual(["2px", "2px"]);
    const bottomRight = getComputedStyle(panel, "::after");
    expect(bottomRight.borderBottomColor).toBe("rgb(46, 127, 153)");
    expect([bottomRight.borderBottomWidth, bottomRight.borderRightWidth]).toEqual(["2px", "2px"]);
  });

  it("doesn't draw outline buttons in white", () => {
    render(<Button variant="outline">Enable location</Button>);
    const button = screen.getByRole("button");

    expect(button).toHaveStyle({ color: "rgb(242, 244, 248)" });
    expect(getComputedStyle(button).backgroundColor).not.toBe("rgb(255, 255, 255)");
  });

  it("uses Inter for body text and IBM Plex Mono for numbers", () => {
    render(
      <p>
        Closest <span className="font-mono">22.3 LD</span>
      </p>
    );

    expect(getComputedStyle(screen.getByText("Closest")).fontFamily).toMatch(/^Inter/);
    expect(getComputedStyle(screen.getByText("22.3 LD")).fontFamily).toMatch(/^"IBM Plex Mono"/);
  });
});
