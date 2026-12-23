// file: examples/4.6/exercises/ex-next/next.mts
// Exercise 1 (Section 4.6.5): a promise of the arguments of the next `name` event.
// It must reject if "error" is emitted first or the signal aborts, and it must leave
// no listener behind (on the emitter or on the signal) in all three cases. Today it
// leaks: find out why and fix it.
import type { EventEmitter } from "node:events";

export function nextEvent(
  emitter: EventEmitter,
  name: string,
  options: { signal?: AbortSignal } = {},
): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    emitter.on(name, (...args: unknown[]) => resolve(args));
    emitter.on("error", reject);
    options.signal?.addEventListener("abort", () => reject(options.signal?.reason));
  });
}
