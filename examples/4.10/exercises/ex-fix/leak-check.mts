// file: examples/4.10/exercises/ex-fix/leak-check.mts
// Exercise 5, part two: the test that fails on the leak and passes after the fix.
// leaks(create) makes 50 caches on one new EventEmitter, closes each at once, and
// returns true when anything is left behind: a "flush" listener on the bus, or more
// active timers (process.getActiveResourcesInfo(), the "Timeout" entries) than
// before. It must return true for each of the four versions in refs.mts and false for
// your fixed createCache. Today it returns false always.
import type { EventEmitter } from "node:events";
import type { Cache } from "./cache.mts";

export type Factory = (bus: EventEmitter, ttlMs: number) => Cache;

export async function leaks(create: Factory): Promise<boolean> {
  void create;
  return false;
}
