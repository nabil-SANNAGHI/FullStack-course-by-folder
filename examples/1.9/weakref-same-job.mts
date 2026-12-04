// file: examples/1.9/weakref-same-job.mts
import { collect } from "./gc-helper.mts";

// new WeakRef(target) holds target weakly; deref() returns it, or undefined once the
// collector has freed it.
function makeProbe(): WeakRef<number[]> {
  return new WeakRef(new Array(100_000).fill(7)); // no other reference to the array
}

const probe = makeProbe();
const gc = globalThis.gc;
if (typeof gc !== "function") throw new Error("run with node --expose-gc");
gc(); // a full collection in the same job that created the WeakRef
console.log("alive in the same job after gc():", probe.deref() !== undefined);

await collect(); // waits one macrotask, then collects
console.log("alive in the next task after gc():", probe.deref() !== undefined);
