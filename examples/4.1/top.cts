// file: examples/4.1/top.cts (the same file run as CommonJS)
Promise.resolve().then(() => console.log("promise"));
queueMicrotask(() => console.log("microtask"));
process.nextTick(() => console.log("nextTick"));
