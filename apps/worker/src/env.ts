export interface Env {
  ASSETS: Fetcher;
  SAVED_WEEK: KVNamespace;
  /** Only "jpl" may send requests to JPL. Anything else uses saved data */
  DATA_SOURCE: string;
}
