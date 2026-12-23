// file: examples/4.10/solutions/ex-fix/cache.mts
// Solution of exercise 5 (Section 4.10.8): close() stops the timer and the listener.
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
  const timer = setInterval(sweep, ttlMs);
  const onFlush = (): void => entries.clear();
  bus.on("flush", onFlush);
  return {
    set: (key, value) => void entries.set(key, { value, expires: Date.now() + ttlMs }),
    get: (key) => entries.get(key)?.value,
    close: () => {
      clearInterval(timer);
      bus.off("flush", onFlush);
      entries.clear();
    },
  };
}
