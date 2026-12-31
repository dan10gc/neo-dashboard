import { expect, it } from "vitest";

import { describeVisibility } from "./describe-visibility";

it.each([
  { magnitude: 5.99, text: "Visible without equipment under a dark sky" },
  { magnitude: 6, text: "Binoculars" },
  { magnitude: 9.99, text: "Binoculars" },
  { magnitude: 10, text: "An 8-inch or larger telescope" },
  { magnitude: 13.99, text: "An 8-inch or larger telescope" },
  { magnitude: 14, text: "A 12-inch or larger telescope" },
  { magnitude: 14.99, text: "A 12-inch or larger telescope" },
  { magnitude: 15, text: "Large telescope with a camera" },
  { magnitude: 16, text: "Large telescope with a camera" },
  { magnitude: 16.01, text: "Too faint for most backyard telescopes" },
  { magnitude: null, text: "Brightness unknown" },
])("at magnitude $magnitude, it's: $text", ({ magnitude, text }) => {
  expect(describeVisibility(magnitude)).toBe(text);
});
