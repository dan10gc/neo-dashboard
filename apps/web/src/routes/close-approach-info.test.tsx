import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import { CloseApproachInfo } from "./close-approach-info";

describe("Alert levels page", () => {
  beforeEach(async () => {
    await render(
      <MemoryRouter>
        <CloseApproachInfo />
      </MemoryRouter>
    );
  });

  // Open by default
  const levelsSection = () =>
    page.getByRole("region", { name: /Alert Levels/ });

  it("lists the same five levels as the alert card, from 1 to 5", () => {
    const levels = levelsSection()
      .getByRole("listitem", { name: /^Level/ })
      .elements()
      .map((level) => level.textContent);

    expect(levels).toEqual([
      expect.stringMatching(/^1Routine.*Beyond 0\.1 AU.*or no tracked PHA this week/),
      expect.stringMatching(/^2Tracked.*Within 0\.1 AU/),
      expect.stringMatching(/^3Close.*Within 0\.05 AU/),
      expect.stringMatching(/^4Very close.*Within 0\.01 AU/),
      expect.stringMatching(/^5Inside the Moon's orbit.*Within 1 LD.*0\.00257 AU/),
    ]);
  });

  it("doesn't tie the levels to a NASA threshold or the Torino scale", async () => {
    await expect
      .element(levelsSection())
      .not.toHaveTextContent(/threshold|torino/i);

    const introduction = page
      .getByRole("heading", {
        name: "This is NOT a Collision Warning System",
      })
      .element().parentElement;
    expect(introduction).toHaveTextContent("not a threat assessment");
    expect(introduction).not.toHaveTextContent(/torino/i);
  });
});
