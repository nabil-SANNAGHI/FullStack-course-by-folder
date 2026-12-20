// file: examples/4.1/ticks.mts (nextTick queue and microtask queue nesting)
const log = (s: string): void => console.log(s);

process.nextTick(() => {
  log("tick A");
  Promise.resolve().then(() => log("promise inside tick A"));
  process.nextTick(() => log("tick inside tick A"));
});
Promise.resolve().then(() => {
  log("promise B");
  process.nextTick(() => log("tick inside promise B"));
  Promise.resolve().then(() => log("promise inside promise B"));
});
queueMicrotask(() => log("microtask C"));
process.nextTick(() => log("tick D"));
log("sync");
