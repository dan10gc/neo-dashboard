// Until contact@neomonitor.app works, the repo is the contact JPL asks for
const USER_AGENT = "NEOMonitor/1.0 (+https://github.com/dan10gc/neo-dashboard)";

/** The PHA list takes up to 7 seconds, so this is well above that */
const TIMEOUT_MS = 60_000;

const RETRY_DELAYS_MS = [5_000, 20_000];

/** Rejects as soon as `signal` is aborted */
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

async function requestOnce<T>(
  url: URL,
  parse: (body: unknown) => T,
  signal: AbortSignal,
) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error("JPL took too long to answer")),
    TIMEOUT_MS,
  );
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.any([controller.signal, signal]),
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
 * which counts as a failure. A failed request is retried twice. Aborting
 * `signal` ends the request or the wait in progress, and nothing more is sent.
 */
export async function requestJpl<T>(
  url: URL,
  parse: (body: unknown) => T,
  signal: AbortSignal,
): Promise<T> {
  signal.throwIfAborted();
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await requestOnce(url, parse, signal);
    } catch (error) {
      signal.throwIfAborted();
      console.warn(`JPL request failed, trying again in ${delay} ms`, error);
      await wait(delay, signal);
    }
  }
  return requestOnce(url, parse, signal);
}
