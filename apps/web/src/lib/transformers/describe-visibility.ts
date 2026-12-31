import type { Pass } from "@neo-monitor/api-contract";

const EQUIPMENT = [
  { below: 6, text: "Visible without equipment under a dark sky" },
  { below: 10, text: "Binoculars" },
  { below: 14, text: "An 8-inch or larger telescope" },
  { below: 15, text: "A 12-inch or larger telescope" },
];
/** The faintest that can be observed at all, with a camera */
const FAINTEST_MAGNITUDE = 16;

/** Roughly what it takes to see an object at its brightest of the week */
export const describeVisibility = (magnitude: Pass["brightestMagnitude"]) => {
  if (magnitude === null) return "Brightness unknown";
  if (magnitude > FAINTEST_MAGNITUDE) {
    return "Too faint for most backyard telescopes";
  }
  return (
    EQUIPMENT.find(({ below }) => magnitude < below)?.text ??
    "Large telescope with a camera"
  );
};
