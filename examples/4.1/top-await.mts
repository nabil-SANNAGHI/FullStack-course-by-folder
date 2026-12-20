// file: examples/4.1/top-await.mts (top.mts plus one top-level await)
Promise.resolve().then(() => console.log("promise"));
queueMicrotask(() => console.log("microtask"));
process.nextTick(() => console.log("nextTick"));
await 0;
