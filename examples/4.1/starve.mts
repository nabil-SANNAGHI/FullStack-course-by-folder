// file: examples/4.1/starve.mts (a self-queuing loop against a 10 ms timer)
type Mode = "nextTick" | "microtask" | "immediate";
const mode = process.argv[2] as Mode;
const queue: Record<Mode, (f: () => void) => unknown> = {
  nextTick: (f) => process.nextTick(f),
  microtask: (f) => queueMicrotask(f),
  immediate: (f) => setImmediate(f),
};
const start = Date.now();
setTimeout(() => console.log(`${mode}: 10 ms timer ran after`,
  Date.now() - start, "ms"), 10);

function spin(): void {
  if (Date.now() - start < 300) queue[mode](spin);
  else console.log(`${mode}: loop stopped after`, Date.now() - start, "ms");
}
spin();
