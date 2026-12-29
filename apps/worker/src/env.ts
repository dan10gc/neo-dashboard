export interface Env {
  ASSETS: Fetcher;
  SAVED_WEEK: KVNamespace;
  /** "saved" is the example response in the repo, not the week in SAVED_WEEK */
  DATA_SOURCE: "jpl" | "saved";
}

/** Only the deployed Worker may. Anything else answers with the example week */
export const usesJpl = (env: Env) => env.DATA_SOURCE === "jpl";
