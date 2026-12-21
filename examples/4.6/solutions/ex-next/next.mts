// file: examples/4.6/solutions/ex-next/next.mts
// Exercise 1 (Section 4.6.5): events.once already does all three jobs.
import { once } from "node:events";
import type { EventEmitter } from "node:events";

export function nextEvent(
  emitter: EventEmitter,
  name: string,
  options: { signal?: AbortSignal } = {},
): Promise<unknown[]> {
  return once(emitter, name, options.signal ? { signal: options.signal } : {});
}
