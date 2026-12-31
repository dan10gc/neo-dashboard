import type { Pass } from "@neo-monitor/api-contract";

/** The part of the page's address that names the open asteroid */
export const ASTEROID_PARAM = "asteroid";

/** How a link writes a designation: "2026 YP" becomes "2026-YP" */
export const toAsteroidParam = (designation: string) =>
  designation.replaceAll(" ", "-");

const normalize = (text: string) => toAsteroidParam(text).toUpperCase();

/** The pass that a link names, whatever its letter case */
export const findLinkedPass = (passes: Pass[], param: string) =>
  passes.find(({ designation }) => normalize(designation) === normalize(param));

/**
 * The shapes of JPL's designations: a number ("5693"), a year with two letters
 * ("2026-YP", "2026-AB12") or a survey name ("2040-P-L", "2040-T-1")
 */
const DESIGNATION = /^(?:[1-9]\d{0,6}|\d{4}-(?:[A-Z]{2}\d{0,4}|P-L|T-[1-3]))$/;

/**
 * Reads a link's text as a designation, or gives `null`. Anyone can write a
 * link, so text of any other shape must never be shown or put in an address.
 */
export const parseDesignation = (param: string) => {
  const text = normalize(param);
  return DESIGNATION.test(text) ? text.replace("-", " ") : null;
};

/** JPL's page about an asteroid */
export const getJplRecordUrl = (designation: string) =>
  `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(designation)}`;

/** The link to share. It leaves out whatever else is in the current address */
export const getAsteroidUrl = (designation: string) =>
  `${window.location.origin}/?${new URLSearchParams({ [ASTEROID_PARAM]: toAsteroidParam(designation) })}`;
