import { spawn } from "node:child_process";
import { once } from "node:events";
import { request } from "node:http";
import { type AddressInfo, createServer } from "node:net";
import { setTimeout as wait } from "node:timers/promises";

const START_TIMEOUT = 25_000;

async function freePort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, "close");
  return port;
}

/** Runs `cf dev` on its own port. It has no mode, so it uses saved data */
export async function startDevServer() {
  const port = await freePort();
  // Its own process group, so that stopping it also stops what it started
  const server = spawn("npx", ["cf", "dev", "--port", String(port)], {
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CF_SEND_TELEMETRY: "false" },
  });
  let output = "";
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));

  const stop = async () => {
    if (server.exitCode !== null || server.pid === undefined) return;
    const exited = once(server, "exit");
    process.kill(-server.pid, "SIGTERM");
    await exited;
  };

  /** Sends a request as if the Worker were at the URL's domain */
  const send = (
    url: string,
    { headers = {} }: { headers?: Record<string, string> } = {},
  ) =>
    new Promise<Response>((resolve, reject) => {
      const { host, pathname, search } = new URL(url);
      // Not fetch, which can't set Host
      request(
        {
          host: "127.0.0.1",
          port,
          path: pathname + search,
          headers: { ...headers, Host: host },
        },
        (message) => {
          message
            .toArray()
            .then((chunks) => {
              const responseHeaders = new Headers();
              for (const [name, values] of Object.entries(
                message.headersDistinct,
              )) {
                values?.forEach((value) => responseHeaders.append(name, value));
              }
              resolve(
                new Response(Buffer.concat(chunks), {
                  status: message.statusCode,
                  headers: responseHeaders,
                }),
              );
            })
            .catch(reject);
        },
      )
        .on("error", reject)
        .end();
    });

  const deadline = Date.now() + START_TIMEOUT;
  while (Date.now() < deadline && server.exitCode === null) {
    try {
      await send("http://localhost/");
      return { fetch: send, stop };
    } catch {
      await wait(100);
    }
  }
  await stop();
  throw new Error(`cf dev didn't start:\n${output}`);
}
