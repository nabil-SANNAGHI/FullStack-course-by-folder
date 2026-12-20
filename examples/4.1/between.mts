// file: examples/4.1/between.mts (the drain runs after each callback)
const log = (s: string): void => console.log(s);

setTimeout(() => {
  log("timer 1");
  process.nextTick(() => log("tick from timer 1"));
  Promise.resolve().then(() => log("promise from timer 1"));
}, 5);
setTimeout(() => log("timer 2"), 5);

setTimeout(() => {
  setImmediate(() => {
    log("immediate 1");
    process.nextTick(() => log("tick from immediate 1"));
  });
  setImmediate(() => log("immediate 2"));
}, 30);
