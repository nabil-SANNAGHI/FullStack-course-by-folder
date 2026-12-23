// file: examples/4.6/exercises/ex-once/check-once.mjs
// Usage (repository root): node examples/4.6/exercises/ex-once/check-once.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-once).
import { pathToFileURL } from "node:url";
import { ServerEvents } from
  "../../../../acme-orders/server/src/events/server-events.mts";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-once` : here;
const { subscribeOnce } = await import(pathToFileURL(`${dir}/once.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const stored = (ref) => ({ ref, requestId: undefined });

// 1. fires once
const a = new ServerEvents();
const seen = [];
const sub = subscribeOnce(a, "order.stored", (o) => seen.push(o.ref));
test("the listener is registered", a.listenerCount("order.stored") === 1);
a.emit("order.stored", stored("A1"));
a.emit("order.stored", stored("A2"));
test(`it ran once, for the first event (${seen})`, seen.join() === "A1");
test("and removed itself", a.listenerCount("order.stored") === 0);
sub[Symbol.dispose]();
sub[Symbol.dispose]();
test("disposing after it fired, twice, is harmless",
  a.listenerCount("order.stored") === 0);

// 2. dropped before the event: a using block
const b = new ServerEvents();
const early = [];
{
  using _sub = subscribeOnce(b, "order.stored", (o) => early.push(o.ref));
  test("inside the block the listener is registered",
    b.listenerCount("order.stored") === 1);
}
test("after the block it is gone", b.listenerCount("order.stored") === 0);
b.emit("order.stored", stored("B1"));
test("so the event reaches nobody", early.length === 0);

// 3. other listeners are untouched
const c = new ServerEvents();
const other = [];
c.subscribe("order.stored", (o) => other.push(o.ref));
const mine = subscribeOnce(c, "order.stored", () => {});
mine[Symbol.dispose]();
c.emit("order.stored", stored("C1"));
test("disposing removes only its own listener", other.join() === "C1");

if (ok) console.log("PASS: once, and gone when dropped");
else {
  console.log("FAIL: dispose must remove the listener (use subscribe and dispose)");
  process.exitCode = 1;
}
