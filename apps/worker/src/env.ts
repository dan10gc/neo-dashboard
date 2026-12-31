export type Env = Cloudflare.Env;

/** Previews have no SAVED_WEEK, so check `usesJpl` before reading or saving it */
export type JplEnv = Env & { SAVED_WEEK: KVNamespace };

/** Only the deployed Worker may. Anything else answers with the example week */
export const usesJpl = (env: Env): env is JplEnv => env.DATA_SOURCE === "jpl";
