// file: examples/4.10/exercises/ex-fix/cache.mts
// Exercise 5 (Section 4.10.8): a leaky module. A cache sweeps expired entries on a
// timer and empties itself when the shared bus says "flush". close() is meant to
// stop both (no more sweeps) and to empty the cache; today it does nothing. Fix close().
import type { EventEmitter } from "node:events";

export interface Cache {
  set(key: string, value: string): void;
  get(key: string): string | undefined;
  close(): void;
}

export function createCache(bus: EventEmitter, ttlMs: number): Cache {
  const entries = new Map<string, { value: string; expires: number }>();
  const sweep = (): void => {
    for (const [key, entry] of entries) {
      if (entry.expires <= Date.now()) entries.delete(key);
    }
  };
  const timer = setInterval(sweep, ttlMs); // keeps the process alive, and the cache
  const onFlush = (): void => entries.clear();
  bus.on("flush", onFlush); // keeps the cache alive: the bus outlives it
  void timer;
  return {
    set: (key, value) => void entries.set(key, { value, expires: Date.now() + ttlMs }),
    get: (key) => entries.get(key)?.value,
    close: () => {},
  };
}
