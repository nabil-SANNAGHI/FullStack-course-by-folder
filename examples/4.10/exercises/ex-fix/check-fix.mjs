// file: examples/4.10/exercises/ex-fix/check-fix.mjs
// Usage (repository root): node examples/4.10/exercises/ex-fix/check-fix.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-fix).
import { EventEmitter } from "node:events";
import { finish, load, test } from "../harness.mjs";
import {
  leaksBoth, leaksListener, leaksOneListener, leaksOneTimer, leaksTimer,
} from "./refs.mts";

const { createCache } = await load(import.meta.dirname, "cache.mts");
const { leaks } = await load(import.meta.dirname, "leak-check.mts");
const timers = () =>
  process.getActiveResourcesInfo().filter((n) => n === "Timeout").length;

// Part one, measured here and not with your test: what the cache leaves behind.
const bus = new EventEmitter();
const before = timers();
const cache = createCache(bus, 60_000);
cache.set("a", "1");
cache.set("b", "1");
test("the cache works: get returns what set stored", cache.get("a") === "1");
bus.emit("flush");
test("a flush on the bus empties it",
  cache.get("a") === undefined && cache.get("b") === undefined);
cache.set("a", "2");
bus.emit("flush");
test("a second flush empties it again", cache.get("a") === undefined);
cache.set("z", "9");
cache.close();
test("close() empties the cache", cache.get("z") === undefined);
test("close() removes the bus listener", bus.listenerCount("flush") === 0);
test("close() stops the timer", timers() === before);
test("close() twice does not throw", (() => {
  try {
    cache.close();
    return true;
  } catch {
    return false;
  }
})());
test("after close(), a flush no longer reaches the cache", (() => {
  cache.set("b", "2");
  bus.emit("flush");
  return cache.get("b") === "2";
})());

// The sweep: the global setInterval and Date.now are replaced for a moment, so the
// check sees the interval asked for and can call the sweep at chosen times.
const realSetInterval = globalThis.setInterval;
const realNow = Date.now;
const delays = [];
let sweep = () => {};
globalThis.setInterval = (fn, ms, ...rest) => {
  delays.push(ms);
  sweep = fn;
  return realSetInterval(fn, ms, ...rest);
};
const timed = createCache(new EventEmitter(), 123);
globalThis.setInterval = realSetInterval;
Date.now = () => 1_000;
timed.set("e", "1"); // expires at 1,123
Date.now = () => 1_122;
sweep();
const early = timed.get("e");
Date.now = () => 1_123;
sweep();
const atExpiry = timed.get("e");
Date.now = realNow;
timed.close();
test("the sweep runs every ttl: setInterval(sweep, 123)", delays.join() === "123");
test("an entry survives a sweep one ms before it expires", early === "1");
test("an entry whose expiry time has come is swept", atExpiry === undefined);

// After close() the sweep has stopped: an entry past its ttl stays.
const closed = createCache(new EventEmitter(), 30);
closed.close();
closed.set("k", "v");
await new Promise((resolve) => setTimeout(resolve, 120));
test("after close() no sweep runs: an old entry is still there", closed.get("k") === "v");

// Sweeping: ttl 200 ms, sweeps at 200 and 400. "old" is set at 0, "late" at 300.
const sweeper = createCache(new EventEmitter(), 200);
sweeper.set("old", "1");
await new Promise((resolve) => setTimeout(resolve, 300));
sweeper.set("late", "2");
await new Promise((resolve) => setTimeout(resolve, 160));
test("the sweep removes an expired entry and keeps a fresh one",
  sweeper.get("old") === undefined && sweeper.get("late") === "2");
sweeper.close();

// Part two, your test: it must tell the leak from the fix.
test("your test: the original leak is found", (await leaks(leaksBoth)) === true);
test("your test: a leaked listener is found", (await leaks(leaksListener)) === true);
test("your test: a leaked timer is found", (await leaks(leaksTimer)) === true);
test("your test: one leaked timer in 50 caches is found",
  (await leaks(leaksOneTimer)) === true);
test("your test: one leaked listener in 50 caches is found",
  (await leaks(leaksOneListener)) === true);
test("your test: the fixed cache passes", (await leaks(createCache)) === false);
finish("close() stops the timer and the listener; your test sees each leak",
  "fix close() in cache.mts, then make leaks() true for the five refs");
