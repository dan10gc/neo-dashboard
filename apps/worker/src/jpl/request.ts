// Until contact@neomonitor.app works, the repo is the contact JPL asks for
const USER_AGENT = "NEOMonitor/1.0 (+https://github.com/dan10gc/neo-dashboard)";

/** The PHA list takes up to 7 seconds, so this is well above that */
const TIMEOUT_MS = 60_000;

const RETRY_DELAYS_MS = [5_000, 20_000];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestOnce<T>(url: URL, parse: (body: unknown) => T) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error("JPL took too long to answer")),
    TIMEOUT_MS,
  );
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`JPL returned status ${response.status}`);
    }
    return parse(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Gets one JPL response. `parse` throws if the response isn't what we expect,
 * which counts as a failure. A failed request is retried twice.
 */
export async function requestJpl<T>(
  url: URL,
  parse: (body: unknown) => T,
): Promise<T> {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await requestOnce(url, parse);
    } catch (error) {
      console.warn(`JPL request failed, trying again in ${delay} ms`, error);
      await wait(delay);
    }
  }
  return requestOnce(url, parse);
}
