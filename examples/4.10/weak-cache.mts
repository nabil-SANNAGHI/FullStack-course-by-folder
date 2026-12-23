// file: examples/4.10/weak-cache.mts
// A Map of WeakRefs plus a FinalizationRegistry that deletes the map entry. Nothing
// else holds the 2,000 Tracked records. When each reading is taken is a sample: a
// collection may free the targets, and the callback runs whenever the host decides.
// Usage: env -u NODE_OPTIONS node --expose-gc examples/4.10/weak-cache.mts
import { setImmediate as nextTask, setTimeout as sleep } from "node:timers/promises";

class Tracked {
  readonly id: number;
  readonly payload = "x".repeat(1_024);
  constructor(id: number) {
    this.id = id;
  }
}

const gc = globalThis.gc;
if (typeof gc !== "function") throw new Error("run with node --expose-gc");

const cache = new Map<number, WeakRef<Tracked>>();
let finalized = 0;
const registry = new FinalizationRegistry<number>((id) => {
  finalized++;
  cache.delete(id);
});
for (let id = 0; id < 2_000; id++) {
  const record = new Tracked(id);
  cache.set(id, new WeakRef(record));
  registry.register(record, id);
}

const alive = (): number =>
  [...cache.values()].filter((ref) => ref.deref() !== undefined).length;
const row = (when: string): void =>
  console.log(
    `${when.padEnd(22)} alive ${alive()}  map ${cache.size}  finalized ${finalized}`,
  );

gc(); // same job as the WeakRefs: their targets are kept until the job ends
row("same job, after gc()");
await nextTask();
gc();
row("next task, after gc()");
await sleep(50);
row("50 ms later");
