import { createScheduledController } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";

import type { CloseApproaches } from "@neo-monitor/api-contract";
import { vi } from "vitest";

import { type Env, usesJpl } from "../src/env.ts";
import worker from "../src/index.ts";

if (!usesJpl(env)) throw new Error("These tests need DATA_SOURCE=jpl");
export const savedWeek = env.SAVED_WEEK;

export const API = "https://neomonitor.app/api/close-approaches";

/** Runs the hourly job at a given time, skipping through its waits */
export async function runJob(at: string, workerEnv: Env = env) {
  vi.setSystemTime(at);
  let settled = false;
  const run = Promise.resolve(
    worker.scheduled(createScheduledController(), workerEnv),
  ).finally(() => {
    settled = true;
  });
  run.catch(() => {});
  while (!settled) await vi.advanceTimersByTimeAsync(100);
  await run;
}

export async function getWeek(): Promise<CloseApproaches> {
  const response = await exports.default.fetch(API);
  if (response.status !== 200) {
    throw new Error(`${response.status}: ${await response.text()}`);
  }
  return response.json();
}

export async function getPass(designation: string) {
  const { passes } = await getWeek();
  const pass = passes.find((p) => p.designation === designation);
  if (!pass) throw new Error(`${designation} is not in the week`);
  return pass;
}

export async function clearSavedWeek() {
  const { keys } = await savedWeek.list();
  await Promise.all(keys.map(({ name }) => savedWeek.delete(name)));
}
