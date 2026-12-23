// file: examples/4.10/solutions/ex-fix/leak-check.mts
// Solution of exercise 5, part two: count what is left on the bus and in the timers.
import { EventEmitter } from "node:events";
import type { Cache } from "./cache.mts";

export type Factory = (bus: EventEmitter, ttlMs: number) => Cache;

const timers = (): number =>
  process.getActiveResourcesInfo().filter((name) => name === "Timeout").length;

export async function leaks(create: Factory): Promise<boolean> {
  const bus = new EventEmitter();
  const before = timers();
  for (let i = 0; i < 50; i++) create(bus, 60_000).close();
  return bus.listenerCount("flush") > 0 || timers() > before;
}
