// file: examples/1.9/cheat-sheet.mts
// Chapter 1.9 on one page. Run: node --expose-gc examples/1.9/cheat-sheet.mts
import { LruCache } from "./lru.mts";
import { measure } from "./measure.mts";

// A copy of collect() from gc-helper.mts: wait one macrotask, then a full collection.
async function collect(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  const gc = globalThis.gc;
  if (typeof gc !== "function") throw new Error("run with node --expose-gc");
  gc();
}

interface Order {
  readonly id: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
  readonly lines: number[];
}

function makeOrder(id: string, totalMinor: number): Order {
  return { id, totalMinor, lines: new Array(10_000).fill(7) };
}

// 1. The collector frees what no root (stack, globals, module bindings) reaches.
//    Assigning null frees nothing while another path still reaches the object.
let order: Order | null = makeOrder("A-1", 700);
const kept: Order[] = [order]; // a second path
const probe = new WeakRef(order); // watches without keeping alive
order = null;
await collect();
console.log("collected while an array holds it:", probe.deref() === undefined);
kept.length = 0;
await collect();
console.log("collected when no path is left:", probe.deref() === undefined);

// 2. A leak is reachable but no longer needed. Timers and listeners keep their
//    callbacks and closures alive: clear them, or pass { signal } and abort().
const bus = new EventTarget();
function watch(signal: AbortSignal): WeakRef<Order> {
  const watched = makeOrder("A-2", 700);
  bus.addEventListener("update", () => console.log(watched.id), { signal });
  return new WeakRef(watched);
}
const controller = new AbortController();
const watchProbe = watch(controller.signal);
controller.abort(); // removes the listener, so nothing reaches watched any more
await collect();
console.log("collected after abort():", watchProbe.deref() === undefined);

// 3. Bound every cache. LRU on a Map: get() makes a key the newest; set() on a
//    full cache evicts the first key, the least recently used one.
const prices = new LruCache(2);
prices.set("SKU-1", 1200);
prices.set("SKU-2", 800);
prices.get("SKU-1");
prices.set("SKU-3", 450); // evicts SKU-2
console.log("LRU keys:", prices.keys().join(" "), "evictions:", prices.stats().evictions);

// 4. Key by object with a WeakMap when the entry should die with the object: the
//    key is held weakly. Keys are objects (or non-registered symbols), never strings.
const totals = new WeakMap<Order, number>();
let placed: Order | null = makeOrder("A-3", 700);
totals.set(placed, placed.totalMinor);
const keyProbe = new WeakRef(placed);
placed = null;
await collect();
console.log("WeakMap key collected:", keyProbe.deref() === undefined);

// 5. WeakRef only for values you can rebuild: deref() may return undefined in any
//    later job. A FinalizationRegistry callback may run late or never: never use it
//    for cleanup; close files and handles yourself.
const registry = new FinalizationRegistry<string>(() => undefined);
const handle = { id: "h-1" };
const token = {};
registry.register(handle, handle.id, token);
console.log("unregister:", registry.unregister(token), registry.unregister(token));

// 6. Create objects with one shape: same properties, same order, all initialized,
//    no delete. Another order is another hidden class, and code that sees both
//    shapes can deoptimize (--trace-deopt prints "reason: wrong map").
const first = { id: "A-4", totalMinor: 100 };
const second = { totalMinor: 200, id: "A-5" };
const sameOrder = Object.keys(first).join() === Object.keys(second).join();
console.log("same property order:", sameOrder);

// 7. Measure with warm-up, many samples and the median; print comparisons, never
//    single timings: they vary by machine and run.
const orders: Order[] = [];
for (let i = 0; i < 10_000; i += 1) {
  orders.push({ id: `A-${i}`, totalMinor: i, lines: [] });
}
const byId = new Map<string, Order>(orders.map((row) => [row.id, row]));
const wanted: string[] = [];
for (let i = 0; i < 1_000; i += 1) wanted.push(`A-${i * 10}`);
function withFind(): number {
  let sum = 0;
  for (const id of wanted) sum += orders.find((row) => row.id === id)?.totalMinor ?? 0;
  return sum;
}
function withMap(): number {
  let sum = 0;
  for (const id of wanted) sum += byId.get(id)?.totalMinor ?? 0;
  return sum;
}
const options = { warmup: 5, samples: 9 };
const findMs = measure(withFind, options);
const mapMs = measure(withMap, options);
console.log("same result:", withFind() === withMap());
console.log("Map.get at least 10x faster:", findMs >= 10 * mapMs);
