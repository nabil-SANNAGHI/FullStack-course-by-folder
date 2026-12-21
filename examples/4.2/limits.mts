// file: examples/4.2/limits.mts (resourceLimits: defaults, echo, and a runaway worker)
import { Worker, type ResourceLimits } from "node:worker_threads";
import { getHeapStatistics } from "node:v8";

const url = new URL("./w-grow.mts", import.meta.url);
const flat = (r: ResourceLimits = {}) =>
  `young ${r.maxYoungGenerationSizeMb} old ${r.maxOldGenerationSizeMb} ` +
  `code ${r.codeRangeSizeMb} stack ${r.stackSizeMb}`;
const mib = (b: number) => Math.round(b / 1048576);

async function show(label: string, options: ConstructorParameters<typeof Worker>[1]) {
  const w = new Worker(url, { workerData: "idle", ...options });
  console.log(label, "at construction:", flat(w.resourceLimits));
  await new Promise((r) => w.once("online", r));
  console.log(label, "once online:   ", flat(w.resourceLimits));
  await w.terminate();
}

await show("defaults", {});
const asked = { maxOldGenerationSizeMb: 48, maxYoungGenerationSizeMb: 8, stackSizeMb: 2 };
await show("asked   ", { resourceLimits: asked });
console.log("main heap_size_limit:", mib(getHeapStatistics().heap_size_limit), "MiB");

const limit = Number(process.argv[2] ?? 32);
const started = performance.now();
const w = new Worker(url, {
  workerData: "grow",
  resourceLimits: { maxOldGenerationSizeMb: limit },
});
let heapMb = 0;
w.on("message", (m: number) => (heapMb = m));
w.on("error", (e: Error & { code?: string }) => {
  console.log("error", e.code);
  console.log("  ", e.message);
});
w.on("exit", (code) => {
  const ms = Math.round(performance.now() - started);
  const heap = `last heapUsed ${heapMb} MB`;
  console.log(`limit ${limit} MB: exit ${code} after ${ms} ms, ${heap}`);
});
