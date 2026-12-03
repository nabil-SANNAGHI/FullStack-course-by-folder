// file: examples/1.9/reachability.mts
import { collect } from "./gc-helper.mts";

interface Order {
  readonly id: string;
  readonly lines: number[];
}

// fill(7) sets every element to 7: a large array makes the order worth freeing.
let order: Order | null = { id: "A-1", lines: new Array(100_000).fill(7) };
// A WeakRef watches an object without keeping it alive (Section 1.9.4 defines it);
// deref() returns the object, or undefined once it has been collected.
const probe = new WeakRef(order);

await collect();
console.log("collected while referenced:", probe.deref() === undefined);

order = null; // the module binding was the only path from a root
await collect();
console.log("collected after dropping:", probe.deref() === undefined);
