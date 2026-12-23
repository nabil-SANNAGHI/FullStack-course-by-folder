// file: examples/4.6/cost.mts
// Time per call of an async function with three awaits, inside one process.
// Run it with one mode: none, run, get, hook or impl.
import { AsyncLocalStorage, createHook } from "node:async_hooks";
import { performance } from "node:perf_hooks";

const als = new AsyncLocalStorage<{ readonly requestId: string }>();
const store = { requestId: "req-1" };
const calls = 200_000;
const warmUp = 60_000;

async function work(): Promise<void> {
  await null;
  await null;
  await null;
}
async function workAndRead(): Promise<void> {
  als.getStore();
  await work();
}

const mode = process.argv[2] ?? "none";
const call: Record<string, () => Promise<void>> = {
  none: work,
  run: () => als.run(store, work),
  get: () => als.run(store, workAndRead),
  hook: work,
};

if (mode === "impl") {
  als.run(store, () => {
    const hit = new Error().stack?.match(/node:internal\/async_local_storage\/\w+/);
    console.log("implementation:", hit?.[0] ?? "no match");
  });
} else {
  const fn = call[mode];
  if (fn === undefined) throw new Error(`unknown mode ${mode}`);
  if (mode === "hook") createHook({ init() {} }).enable();
  for (let i = 0; i < warmUp; i++) await fn();
  const start = performance.now();
  for (let i = 0; i < calls; i++) await fn();
  const nanoseconds = ((performance.now() - start) * 1e6) / calls;
  console.log(mode.padEnd(5), Math.round(nanoseconds), "ns per call");
}
