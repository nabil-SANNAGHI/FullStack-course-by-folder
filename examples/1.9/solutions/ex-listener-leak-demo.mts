// file: examples/1.9/solutions/ex-listener-leak-demo.mts
// Run with --disable-warning=ExperimentalWarning (queryObjects warns, Section 1.9.3).
import { queryObjects } from "node:v8";
import { orderBus, watchOrder, WatchedOrder } from "./ex-listener-leak.mts";

// queryObjects runs a full garbage collection, then counts live WatchedOrder objects.
const live = (): number => queryObjects(WatchedOrder, { format: "count" });
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

console.log("live before:", live());
const screens = new AbortController(); // one controller for all 100 screens
for (let i = 0; i < 100; i += 1) {
  watchOrder(orderBus, new WatchedOrder(`A-${i}`), screens.signal);
}
console.log("live while watching:", live());
screens.abort(); // the screens close: every listener is removed
await nextTask(); // the count drops only after one macrotask (Section 1.6.2)
console.log("live after abort():", live());
