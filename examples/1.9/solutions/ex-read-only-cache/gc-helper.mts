// file: examples/1.9/solutions/ex-read-only-cache/gc-helper.mts
// collect(): run a full garbage collection, for demos and tests only.
// A copy of examples/1.9/gc-helper.mts, so the test can force a collection.
// `node --expose-gc` passes V8 an option that adds a global gc() function running a
// full collection. Node.js gives V8 options no stability guarantee: never in
// production code.
export async function collect(): Promise<void> {
  // A WeakRef keeps its target alive until the current job ends (Section 1.9.4),
  // so first wait for one macrotask (a new task, Section 1.6.2).
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  const gc = globalThis.gc; // typed by @types/node as a function or undefined
  if (typeof gc !== "function") throw new Error("run with node --expose-gc");
  gc(); // after the check, TypeScript knows gc is a function (Section 1.10.4)
}
