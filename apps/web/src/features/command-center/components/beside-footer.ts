/**
 * For the bar above the timeline, when a phone is held sideways: it moves to the
 * left end of the footer's line. Only its place changes, so it keeps its state when
 * the phone turns. The footer's links take the 21.5rem at the right.
 *
 * It's placed in the page, so sideways `main` can't be positioned, and neither can the
 * footer, which would cover it.
 */
export const BESIDE_FOOTER =
  "sideways:absolute sideways:bottom-0 sideways:left-0 sideways:h-11 sideways:min-h-0 sideways:w-[calc(100%-21.5rem)]";
