// file: examples/4.10/exercises/ex-fix/refs.mts
// Five given versions of the cache for exercise 5, to run your test against: the
// original leak, two half fixes, and two that leak one thing from the first cache
// made on a bus only. The check expects your test to say "leaks" for each of them.
import type { EventEmitter } from "node:events";
import type { Cache } from "./cache.mts";

interface Stop {
  readonly timer: boolean;
  readonly listener: boolean;
}

function make(bus: EventEmitter, ttlMs: number, stop: Stop) {
  const entries = new Map<string, string>();
  const timer = setInterval(() => entries.clear(), ttlMs);
  const onFlush = (): void => entries.clear();
  bus.on("flush", onFlush);
  const cache: Cache = {
    set: (key, value) => void entries.set(key, value),
    get: (key) => entries.get(key),
    close: () => {
      if (stop.timer) clearInterval(timer);
      if (stop.listener) bus.off("flush", onFlush);
    },
  };
  return cache;
}

const firsts = new WeakSet<EventEmitter>();
function once(bus: EventEmitter, ms: number, what: "timer" | "listener"): Cache {
  const first = !firsts.has(bus);
  firsts.add(bus);
  return make(bus, ms, { timer: !(first && what === "timer"),
    listener: !(first && what === "listener") });
}
export const leaksOneTimer = (bus: EventEmitter, ms: number): Cache =>
  once(bus, ms, "timer");
export const leaksOneListener = (bus: EventEmitter, ms: number): Cache =>
  once(bus, ms, "listener");

export const leaksBoth = (bus: EventEmitter, ms: number): Cache =>
  make(bus, ms, { timer: false, listener: false });
export const leaksListener = (bus: EventEmitter, ms: number): Cache =>
  make(bus, ms, { timer: true, listener: false });
export const leaksTimer = (bus: EventEmitter, ms: number): Cache =>
  make(bus, ms, { timer: false, listener: true });
