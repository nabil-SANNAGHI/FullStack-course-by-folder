// file: acme-orders/server/test/fixtures/leaky-handlers.mts
// Six request handlers that leak a QuoteRecord each, and the same six with the fix
// (Section 4.10.12; the shapes of Section 4.10.8). A test fixture: no route of the order
// server calls it. The state is shared by every request, as a real server's would be;
// reset() clears all of it, so a test (and its cleanup) starts from nothing.
import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter, getEventListeners, setMaxListeners } from "node:events";
import { requireContext, withContext } from "../../src/context/request-context.mts";

export class QuoteRecord {
  readonly id: number;
  readonly requestId: string;
  readonly note: string; // a fake secret: no snapshot summary may print it
  readonly lines: readonly number[] = Array.from({ length: 64 }, (_, i) => i);
  constructor(id: number, requestId: string) {
    this.id = id;
    this.requestId = requestId;
    this.note = `tok_fake1_quote${id}`;
  }
}

export const SHAPES = ["cache", "emitter", "timer", "abort", "context", "array"] as const;
export type Shape = (typeof SHAPES)[number];
export type Variant = "leaky" | "fixed";
export const BOUND = 10; // what a fixed cache or ring may keep

const bus = new EventEmitter(); // the shared emitter
const cache = new Map<number, QuoteRecord>(); // the shared cache
const recent: QuoteRecord[] = []; // the shared "recent requests" list
const timers = new Set<ReturnType<typeof setInterval>>();
const store = new AsyncLocalStorage<{ readonly record: QuoteRecord }>();
let stop = new AbortController(); // the shared shutdown signal
setMaxListeners(0, bus); // a leak, not a warning, is what is measured

// Returns the request id its record carries, taken from the real context. Each case
// makes its own record: a record shared by the cases would be captured by every closure
// that any case creates, and then even a callback that never names it would keep it
// alive (the context shape relies on the store alone).
export function handle(shape: Shape, variant: Variant, i: number): string {
  const fixed = variant === "fixed";
  return withContext({ requestId: `req-${i}`, tenantId: "acme" }, () => {
    const { requestId } = requireContext();
    let stamp = "";
    const make = (): QuoteRecord => {
      const record = new QuoteRecord(i, requestId);
      stamp = record.requestId;
      return record;
    };
    switch (shape) {
      case "cache": // a Map that only grows; fixed keeps the newest BOUND
        cache.set(i, make());
        if (fixed && cache.size > BOUND) cache.delete(cache.keys().next().value ?? -1);
        break;
      case "emitter": { // a listener that closes over the record; fixed removes it
        const record = make();
        const onTick = (): void => void record.id;
        bus.on("tick", onTick);
        if (fixed) bus.off("tick", onTick);
        break;
      }
      case "timer": { // an interval that closes over the record; fixed clears it
        const record = make();
        const timer = setInterval(() => void record.id, 60_000);
        if (fixed) clearInterval(timer);
        else timers.add(timer);
        break;
      }
      case "abort": { // a listener that only the signal's abort would settle
        const record = make();
        const { promise, reject } = Promise.withResolvers<never>();
        const onAbort = (): void => reject(new Error(`stopped ${record.id}`));
        stop.signal.addEventListener("abort", onAbort);
        Promise.race([Promise.resolve(record.id), promise])
          .finally(() => {
            if (fixed) stop.signal.removeEventListener("abort", onAbort);
          })
          .catch(() => {});
        break;
      }
      case "context": // the callback never names the record: the context holds it
        store.run({ record: make() }, () => {
          const bound = AsyncLocalStorage.bind((): void => {}); // a new function
          bus.on("tick", bound);
          if (fixed) bus.off("tick", bound);
        });
        break;
      case "array": // a list of recent requests; fixed is a ring of BOUND
        if (fixed) recent[i % BOUND] = make();
        else recent.push(make());
        break;
    }
    return stamp;
  });
}

// The ids a cache or a ring holds, in order; null for a shape that has neither.
export function keptIds(shape: Shape): number[] | null {
  if (shape === "cache") return [...cache.keys()].sort((a, b) => a - b);
  if (shape === "array") return recent.map((r) => r.id).sort((a, b) => a - b);
  return null;
}

// The listeners the shape left on its shared target, or null if it has none.
export function listenerCount(shape: Shape): number | null {
  if (shape === "emitter" || shape === "context") {
    return getEventListeners(bus, "tick").length;
  }
  return shape === "abort" ? getEventListeners(stop.signal, "abort").length : null;
}

export function reset(): void {
  cache.clear();
  recent.length = 0;
  bus.removeAllListeners();
  for (const timer of timers) clearInterval(timer); // or the process would not end
  timers.clear();
  stop = new AbortController();
}
