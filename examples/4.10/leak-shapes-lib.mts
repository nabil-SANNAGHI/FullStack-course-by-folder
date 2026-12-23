// file: examples/4.10/leak-shapes-lib.mts
// Six leak shapes as one request handler each. Every request makes a Tracked record
// (about 1 KB) and one thing that keeps it or lets it go. Variants: "leaky" keeps
// it, "fixed" carries the fix; a few shapes add a variant that shows a trap.
import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter, getEventListeners } from "node:events";

export class Tracked {
  readonly id: number;
  readonly payload = "x".repeat(1_024);
  constructor(id: number) {
    this.id = id;
  }
}

export type Shape = "cache" | "emitter" | "timer" | "abort" | "context" | "array";
export interface Handler {
  handle(i: number): void;
  listeners(): number | null; // listeners on the shared target, if the shape has one
}

export function makeHandler(shape: Shape, variant: string): Handler {
  const fixed = variant === "fixed";
  const bus = new EventEmitter(); // shared by every request
  const shutdown = new AbortController(); // shared by every request
  const target: EventTarget = variant === "target" ? new EventTarget() : shutdown.signal;
  const cache = new Map<number, Tracked>();
  const recent: Tracked[] = [];
  const als = new AsyncLocalStorage<{ record: Tracked }>();
  const none = { handle: (): void => {}, listeners: (): null => null };

  switch (shape) {
    case "cache": // 1: a Map keyed by id; fixed keeps the newest 10
      return { ...none, handle(i) {
        cache.set(i, new Tracked(i));
        if (fixed && cache.size > 10) {
          for (const key of cache.keys()) { cache.delete(key); break; }
        }
      } };
    case "emitter": // 2: a listener that captures the record, on a shared emitter
      return { listeners: () => getEventListeners(bus, "tick").length, handle(i) {
        const t = new Tracked(i);
        const onTick = (): void => void t.id;
        bus.on("tick", onTick);
        if (fixed) bus.off("tick", onTick); // the request is over: same function
      } };
    case "timer": // 3: an interval that captures the record; "unref" also leaks
      return { ...none, handle(i) {
        const t = new Tracked(i);
        const timer = setInterval(() => void t.id, 60_000);
        if (variant === "unref") timer.unref();
        if (fixed) clearInterval(timer);
      } };
    case "abort": { // 4: an abort listener whose promise only the signal can reject
      return { listeners: () => getEventListeners(target, "abort").length, handle(i) {
        const t = new Tracked(i);
        const { promise, reject } = Promise.withResolvers<never>();
        const onAbort = (): void => reject(new Error(`stopped ${t.id}`));
        target.addEventListener("abort", onAbort);
        Promise.race([Promise.resolve(t.id), promise])
          .finally(() => { if (fixed) target.removeEventListener("abort", onAbort); })
          .catch(() => {});
      } };
    }
    case "context": // 5: the callback never mentions the store, the record is in it
      return { listeners: () => getEventListeners(bus, "tick").length, handle(i) {
        als.run({ record: new Tracked(i) }, () => {
          const fn = (): void => {};
          if (variant === "timer" || variant === "timer-cleared") {
            const timer = setInterval(fn, 60_000);
            if (variant === "timer-cleared") clearInterval(timer);
          } else if (variant === "unbound") {
            bus.on("tick", fn);
          } else {
            const bound = AsyncLocalStorage.bind(fn); // a NEW function
            bus.on("tick", bound);
            if (variant === "badoff") bus.off("tick", fn); // removes nothing
            if (fixed) bus.off("tick", bound);
          }
        });
      } };
    case "array": // 6: a "recent requests" list; fixed is a ring of 10
      return { ...none, handle(i) {
        const t = new Tracked(i);
        if (fixed) recent[i % 10] = t;
        else recent.push(t);
      } };
  }
}
